"use client";

import {
    Download,
    Headphones,
    Loader2,
    Pause,
    Play,
    Square,
    X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";
import {
    BrowserTtsPlayer,
    LOCAL_TTS_VOICE_PRESETS,
    type LocalTtsState,
    markdownToSpeechText,
    pickDefaultTtsVoicePreset,
} from "@/lib/transcription/browser-tts";
import { cn } from "@/lib/utils";

interface LocalTtsBarProps {
    summary: string;
    keyPoints?: string[] | null;
    actionItems?: string[] | null;
    languageHint?: string | null;
    filenameHint?: string;
    className?: string;
}

const SPEED_OPTIONS = [0.9, 1.0, 1.15, 1.3] as const;

/**
 * Local Audio Overview control backed by `runonweb/tts` (Supertonic 2 / Kokoro 82M)
 * running in a dedicated Web Worker with sentence-level streaming playback and WAV export.
 */
export function LocalTtsBar({
    summary,
    keyPoints,
    actionItems,
    languageHint,
    filenameHint = "audio-overview",
    className,
}: LocalTtsBarProps) {
    const { t } = useI18n();
    const [open, setOpen] = useState(false);
    const defaultPreset = pickDefaultTtsVoicePreset(languageHint);
    const [presetId, setPresetId] = useState(defaultPreset.id);
    const [speed, setSpeed] = useState<number>(1.0);
    const [ttsState, setTtsState] = useState<LocalTtsState>({
        status: "idle",
        chunksReady: 0,
        canDownloadWav: false,
    });

    const playerRef = useRef<BrowserTtsPlayer | null>(null);

    useEffect(() => {
        setPresetId(pickDefaultTtsVoicePreset(languageHint).id);
    }, [languageHint]);

    useEffect(() => {
        return () => {
            playerRef.current?.dispose();
            playerRef.current = null;
        };
    }, []);

    const ensurePlayer = () => {
        if (!playerRef.current) {
            playerRef.current = new BrowserTtsPlayer({
                onStateChange: (next) => setTtsState(next),
                onError: (msg) => toast.error(msg),
            });
        }
        return playerRef.current;
    };

    const selectedPreset =
        LOCAL_TTS_VOICE_PRESETS.find((p) => p.id === presetId) ?? defaultPreset;

    const isLoading = ttsState.status === "loading-model";
    const isPlaying = ttsState.status === "playing";
    const isPaused = ttsState.status === "paused";
    const isBusy = isLoading || isPlaying || isPaused;
    const isExpanded = open || isBusy || ttsState.canDownloadWav;

    const handlePlayOrResume = async () => {
        const player = ensurePlayer();
        if (isPaused) {
            await player.resume();
            return;
        }
        const spoken = markdownToSpeechText(summary, keyPoints, actionItems);
        if (!spoken) {
            toast.error(t("player.tts.noReadableText"));
            return;
        }
        await player.play({
            text: spoken,
            preset: selectedPreset,
            speed,
        });
    };

    const handleDownloadWav = () => {
        const blob = playerRef.current?.getWavBlob();
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        const safeName = filenameHint
            .replace(/[^a-z0-9-_]+/gi, "-")
            .replace(/^-+|-+$/g, "")
            .toLowerCase();
        anchor.href = url;
        anchor.download = `${safeName || "audio-overview"}.wav`;
        anchor.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    if (!isExpanded) {
        return (
            <Button
                type="button"
                variant="quiet"
                size="compact"
                onClick={() => setOpen(true)}
                className={className}
                title={t("player.tts.collapsedTooltip")}
            >
                <Headphones className="size-3.5" />
                {t("player.tts.collapsed")}
            </Button>
        );
    }

    return (
        <div
            className={cn(
                "squircle flex flex-col gap-1.5 rounded-[var(--radius-control)] border border-border bg-surface/70 px-2.5 py-2 text-small",
                className,
            )}
        >
            <div className="flex flex-wrap items-center gap-1.5">
                <Headphones
                    aria-hidden="true"
                    className="size-3.5 shrink-0 text-muted-foreground"
                />
                <select
                    aria-label={t("player.tts.voiceAria")}
                    value={presetId}
                    disabled={isLoading || isPlaying}
                    onChange={(e) => setPresetId(e.target.value)}
                    className="h-7 max-w-56 rounded-[var(--radius-small)] border border-input bg-background px-1.5 text-small text-strong outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                    {LOCAL_TTS_VOICE_PRESETS.map((preset) => (
                        <option key={preset.id} value={preset.id}>
                            {preset.label}
                        </option>
                    ))}
                </select>

                <select
                    aria-label={t("player.tts.speedAria")}
                    value={speed}
                    disabled={isLoading || isPlaying}
                    onChange={(e) => setSpeed(Number(e.target.value))}
                    className="h-7 rounded-[var(--radius-small)] border border-input bg-background px-1.5 text-small tabular-nums text-strong outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                    {SPEED_OPTIONS.map((val) => (
                        <option key={val} value={val}>
                            {val}x
                        </option>
                    ))}
                </select>

                {isPlaying ? (
                    <Button
                        type="button"
                        variant="ink"
                        size="compact"
                        onClick={() => void playerRef.current?.pause()}
                        className="h-7 px-2.5 text-small"
                    >
                        <Pause className="size-3.5" />
                        {t("player.controls.pause")}
                    </Button>
                ) : (
                    <Button
                        type="button"
                        variant="ink"
                        size="compact"
                        disabled={isLoading}
                        onClick={() => void handlePlayOrResume()}
                        className="h-7 px-2.5 text-small"
                    >
                        {isLoading ? (
                            <>
                                <Loader2 className="size-3.5 animate-spin" />
                                {typeof ttsState.progress === "number" &&
                                ttsState.progress > 0
                                    ? t("player.tts.loadingPct", {
                                          pct: ttsState.progress,
                                      })
                                    : t("player.tts.loadingModel")}
                            </>
                        ) : (
                            <>
                                <Play className="size-3.5" />
                                {isPaused
                                    ? t("player.tts.resume")
                                    : t("player.controls.play")}
                            </>
                        )}
                    </Button>
                )}

                {isPlaying || isPaused || isLoading ? (
                    <Button
                        type="button"
                        variant="quiet"
                        size="compact"
                        onClick={() => playerRef.current?.stop()}
                        className="h-7 px-2 text-small"
                        aria-label={t("player.tts.stopAria")}
                    >
                        <Square className="size-3" />
                        {t("player.tts.stop")}
                    </Button>
                ) : null}

                {ttsState.canDownloadWav ? (
                    <Button
                        type="button"
                        variant="quiet"
                        size="compact"
                        onClick={handleDownloadWav}
                        className="h-7 px-2 text-small"
                        title={t("player.tts.downloadWavTitle")}
                    >
                        <Download className="size-3.5" />
                        WAV
                    </Button>
                ) : null}

                {!isBusy ? (
                    <button
                        type="button"
                        onClick={() => {
                            playerRef.current?.stop();
                            setOpen(false);
                        }}
                        aria-label={t("player.tts.closeAria")}
                        className="ml-auto inline-flex size-6 items-center justify-center rounded-[var(--radius-small)] text-muted-foreground transition-colors hover:bg-accent hover:text-strong"
                    >
                        <X className="size-3.5" />
                    </button>
                ) : null}
            </div>

            {ttsState.currentSentence ? (
                <p className="truncate text-xs text-muted-foreground">
                    {ttsState.currentSentence}
                </p>
            ) : null}
        </div>
    );
}
