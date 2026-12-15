"use client";

import { Loader2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import {
    type MessageKey,
    translateMessage,
    type UiLocale,
} from "@/lib/i18n/messages";
import { toast } from "@/lib/toast";
import { transcribeInBrowser } from "@/lib/transcription/browser-transcriber";
import type { TranscriptionModel } from "@/types/transcription";

/** Step of an in-browser transcription, or `idle` when none is running. */
export type BrowserTranscriptionPhase =
    | "idle"
    | "downloading-audio"
    | "decoding-audio"
    | "loading-model"
    | "transcribing";

const PHASE_MESSAGE_KEY: Record<
    Exclude<BrowserTranscriptionPhase, "idle">,
    MessageKey
> = {
    "downloading-audio": "browserTranscribe.phaseDownloading",
    "decoding-audio": "browserTranscribe.phaseDecoding",
    "loading-model": "browserTranscribe.phaseLoadingModel",
    transcribing: "browserTranscribe.phaseTranscribing",
};

/** Plain-language label for a running phase. */
export function browserPhaseLabel(
    phase: Exclude<BrowserTranscriptionPhase, "idle">,
    locale: UiLocale = "en",
): string {
    return translateMessage(locale, PHASE_MESSAGE_KEY[phase]);
}

interface UseBrowserTranscriptionOptions {
    /** Called after a successful save so the parent can refresh data. */
    onComplete: () => void;
    /** Defaults to `"whisper-base"` (~75MB download, multilingual). */
    model?: TranscriptionModel;
}

/** One in-browser transcription runner, shared by every surface. */
export interface BrowserTranscription {
    /** Recording a run is going for, or null. One run at a time. */
    runningId: string | null;
    /** True while any browser transcription runs. */
    isRunning: boolean;
    /** Step of the run for `recordingId`, or `idle` when none runs for it. */
    phaseFor: (recordingId: string) => BrowserTranscriptionPhase;
    /** Live streamed partial text for `recordingId` while transcribing, or null. */
    partialTextFor?: (recordingId: string) => string | null;
    /** Starts a run for `recordingId`; a no-op while another runs. */
    start: (recordingId: string) => Promise<void>;
}

/**
 * Run Whisper in the browser via `runonweb/stt` (`@huggingface/transformers` v4),
 * then POST the text and timestamped segments to
 * `/api/recordings/[id]/transcription/from-browser`.
 */
export function useBrowserTranscription({
    onComplete,
    model = "whisper-base",
}: UseBrowserTranscriptionOptions): BrowserTranscription {
    const { t } = useI18n();
    const [run, setRun] = useState<{
        recordingId: string;
        phase: Exclude<BrowserTranscriptionPhase, "idle">;
        partialText: string | null;
    } | null>(null);
    const runningRef = useRef(false);
    const onCompleteRef = useRef(onComplete);
    useEffect(() => {
        onCompleteRef.current = onComplete;
    }, [onComplete]);

    const start = useCallback(
        async (id: string) => {
            if (runningRef.current) return;
            runningRef.current = true;
            const setPhase = (
                phase: Exclude<BrowserTranscriptionPhase, "idle">,
            ) =>
                setRun((prev) => ({
                    recordingId: id,
                    phase,
                    partialText:
                        prev?.recordingId === id ? prev.partialText : null,
                }));
            try {
                setPhase("downloading-audio");
                const audioRes = await fetch(`/api/recordings/${id}/audio`);
                if (!audioRes.ok) {
                    throw new Error(
                        t("browserTranscribe.fetchAudioFailed", {
                            status: audioRes.status,
                        }),
                    );
                }
                const blob = await audioRes.blob();
                const file = new File([blob], `recording-${id}`, {
                    type: blob.type || "audio/mpeg",
                });

                setPhase("decoding-audio");
                const result = await transcribeInBrowser(file, model, {
                    onProgress: (status) => {
                        if (status === "decoding-audio")
                            setPhase("decoding-audio");
                        if (status === "loading-model")
                            setPhase("loading-model");
                        if (status === "transcribing") setPhase("transcribing");
                    },
                    onPartial: (partialText) => {
                        setRun((prev) =>
                            prev && prev.recordingId === id
                                ? {
                                      ...prev,
                                      phase: "transcribing",
                                      partialText,
                                  }
                                : {
                                      recordingId: id,
                                      phase: "transcribing",
                                      partialText,
                                  },
                        );
                    },
                });

                const postRes = await fetch(
                    `/api/recordings/${id}/transcription/from-browser`,
                    {
                        method: "POST",
                        headers: { "content-type": "application/json" },
                        body: JSON.stringify({
                            text: result.text,
                            segments: result.segments ?? null,
                            detectedLanguage: result.detectedLanguage,
                            model,
                        }),
                    },
                );
                if (!postRes.ok) {
                    const err = await postRes.json().catch(() => ({}));
                    throw new Error(
                        err.error ?? t("browserTranscribe.saveFailed"),
                    );
                }

                toast.success(t("browserTranscribe.success"));
                onCompleteRef.current();
            } catch (err) {
                toast.error(
                    err instanceof Error
                        ? err.message
                        : t("browserTranscribe.failed"),
                );
            } finally {
                runningRef.current = false;
                setRun(null);
            }
        },
        [model, t],
    );

    const phaseFor = useCallback(
        (recordingId: string): BrowserTranscriptionPhase =>
            run && run.recordingId === recordingId ? run.phase : "idle",
        [run],
    );

    const partialTextFor = useCallback(
        (recordingId: string): string | null =>
            run && run.recordingId === recordingId ? run.partialText : null,
        [run],
    );

    return useMemo(
        () => ({
            runningId: run?.recordingId ?? null,
            isRunning: run !== null,
            phaseFor,
            partialTextFor,
            start,
        }),
        [run, phaseFor, partialTextFor, start],
    );
}

/**
 * Button for an in-browser transcription. State comes from
 * `useBrowserTranscription`, so a menu item and this button share one run.
 * `variant="ink"` when it is the screen's primary way to transcribe.
 */
export function TranscribeInBrowserButton({
    phase,
    onStart,
    disabled,
    variant = "quiet",
}: {
    phase: BrowserTranscriptionPhase;
    onStart: () => void;
    disabled?: boolean;
    variant?: "quiet" | "ink";
}) {
    const { t, locale } = useI18n();
    const busy = phase !== "idle";
    return (
        <Button
            onClick={onStart}
            size="compact"
            variant={variant}
            disabled={disabled || busy}
            title={t("browserTranscribe.tooltip")}
        >
            {busy ? (
                <>
                    <Loader2 className="size-4 animate-spin" />
                    {browserPhaseLabel(phase, locale)}
                </>
            ) : (
                t("browserTranscribe.button")
            )}
        </Button>
    );
}
