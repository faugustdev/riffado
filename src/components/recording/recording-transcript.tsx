"use client";

import { Check, Loader2, Pencil, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
    type BrowserTranscriptionPhase,
    browserPhaseLabel,
    TranscribeInBrowserButton,
} from "@/components/dashboard/transcribe-in-browser-button";
import { useI18n } from "@/components/i18n-provider";
import {
    countWords,
    languageName,
    transcriptSourceLabel,
} from "@/components/recording/format";
import { LocalTranslateBar } from "@/components/recording/local-translate-bar";
import type {
    RecordingTranscript,
    TranscriptionProviderState,
} from "@/components/recording/types";
import { Button, touchTargetClass } from "@/components/ui/button";
import { FilterGroup } from "@/components/ui/filter-group";
import { StatusLine } from "@/components/ui/status-dot";
import { getApiErrorMessage } from "@/lib/api-errors";
import { toast } from "@/lib/toast";
import {
    type BrowserCleanProgress,
    cleanTranscriptInBrowser,
} from "@/lib/transcription/browser-cleaner";
import {
    type BrowserTranslateProgress,
    detectDefaultTranslationPair,
    translateTextsInBrowser,
    translationLanguageLabel,
} from "@/lib/transcription/browser-translator";
import {
    formatSegmentTimestamp,
    groupSegmentsIntoTurns,
    resolveSpeakerDisplayName,
    type SpeakerNameMap,
    type TranscriptSegment,
} from "@/lib/transcription/segments";
import { cn } from "@/lib/utils";

/** One block of transcript: optional timestamp, optional speaker label, text. */
export interface TranscriptBlock {
    time: string | null;
    speaker: string | null;
    text: string;
}

interface RenderBlock {
    time: string | null;
    startSeconds: number | null;
    endSeconds: number | null;
    rawSpeaker: string | null;
    displaySpeaker: string | null;
    text: string;
}

const SPEAKER_BADGE_COLORS = [
    "text-sky-700 dark:text-sky-300",
    "text-emerald-700 dark:text-emerald-300",
    "text-amber-700 dark:text-amber-300",
    "text-violet-700 dark:text-violet-300",
    "text-rose-700 dark:text-rose-300",
    "text-teal-700 dark:text-teal-300",
] as const;

const TIMESTAMP_RE = /^\[(\d{1,2}(?::\d{2}){1,2})\]\s*(.*)$/;
// Only the diarization labels this app emits: `SPEAKER_00` (WhisperX),
// `Speaker 1` (Plaud) and the `UNKNOWN` fallback. A generic `Word:`
// pattern would misread lines like `Question: ...` as speaker turns.
const SPEAKER_RE = /^(SPEAKER_\w+|Speaker\s+\w+|UNKNOWN):\s*(.*)$/;
const SPEAKER_HEADER_RE = /^(Speaker\s+\w+(?:\s+·\s+Part\s+\d+)?)$/;

/**
 * Split a stored transcript into readable blocks. Understands the
 * formats Riffado writes: `[mm:ss] text` lines, `[mm:ss] Speaker 1`
 * headers followed by their text, `SPEAKER_00: text` turns, and plain
 * text (one block per line).
 */
export function parseTranscript(text: string): TranscriptBlock[] {
    const blocks: TranscriptBlock[] = [];
    let continuing = false;
    for (const raw of text.replace(/\r\n/g, "\n").split("\n")) {
        const line = raw.trim();
        if (!line) {
            continuing = false;
            continue;
        }
        const stamped = line.match(TIMESTAMP_RE);
        const body = stamped ? stamped[2] : line;
        const header = stamped ? body.match(SPEAKER_HEADER_RE) : null;
        const labeled = body.match(SPEAKER_RE);

        if (header) {
            blocks.push({
                time: stamped?.[1] ?? null,
                speaker: header[1],
                text: "",
            });
            continuing = true;
        } else if (labeled) {
            blocks.push({
                time: stamped?.[1] ?? null,
                speaker: labeled[1],
                text: labeled[2],
            });
            continuing = true;
        } else if (stamped) {
            blocks.push({ time: stamped[1], speaker: null, text: body });
            continuing = true;
        } else if (continuing && blocks.length > 0) {
            const last = blocks[blocks.length - 1];
            last.text = last.text ? `${last.text} ${line}` : line;
        } else {
            blocks.push({ time: null, speaker: null, text: line });
            continuing = false;
        }
    }
    return blocks;
}

/** Seconds for a transcript stamp (`mm:ss` or `h:mm:ss`). */
export function timestampSeconds(stamp: string): number {
    return stamp
        .split(":")
        .reduce((total, part) => total * 60 + Number(part), 0);
}

/** How a recording can be transcribed right now, and the handlers. */
export interface TranscribeOptions {
    isTranscribing: boolean;
    browserPhase: BrowserTranscriptionPhase;
    browserBusy: boolean;
    browserPartialText?: string | null;
    providerState: TranscriptionProviderState;
    onTranscribe: () => void;
    onTranscribeInBrowser: () => void;
}

/**
 * The way to get a transcript: progress while one runs, otherwise a
 * line of copy and the transcribe actions. With a provider, Transcribe
 * (server) is the ink primary; without one, Transcribe in browser is,
 * next to a quiet link to add a provider.
 */
export function TranscribePrompt({
    message,
    isTranscribing,
    browserPhase,
    browserBusy,
    browserPartialText,
    providerState,
    onTranscribe,
    onTranscribeInBrowser,
}: TranscribeOptions & { message: string }) {
    const { t, locale } = useI18n();
    if (isTranscribing || browserPhase !== "idle") {
        return (
            <div className="flex flex-col gap-4">
                <StatusLine tone="working" className="text-ui text-subtle">
                    {browserPhase !== "idle"
                        ? browserPhaseLabel(browserPhase, locale)
                        : t("transcript.transcribing")}
                </StatusLine>
                {browserPhase === "transcribing" && browserPartialText ? (
                    <p className="squircle rounded-[var(--radius-control)] border border-border bg-surface/60 px-4 py-3 text-transcript text-subtle">
                        {browserPartialText}
                    </p>
                ) : null}
            </div>
        );
    }

    const hasProvider = providerState !== "missing";
    return (
        <div className="flex flex-col items-start gap-4">
            <p className="text-transcript text-subtle">{message}</p>
            <div className="flex flex-wrap gap-2">
                {hasProvider ? (
                    <Button variant="ink" size="compact" onClick={onTranscribe}>
                        {t("transcript.transcribe")}
                    </Button>
                ) : null}
                <TranscribeInBrowserButton
                    phase={browserPhase}
                    onStart={onTranscribeInBrowser}
                    disabled={browserBusy}
                    variant={hasProvider ? "quiet" : "ink"}
                />
                {hasProvider ? null : (
                    <Button variant="quiet" size="compact" asChild>
                        <Link href="/settings#transcription">
                            {t("transcript.addProvider")}
                        </Link>
                    </Button>
                )}
            </div>
            <p className="max-w-prose text-small text-muted-foreground">
                {t("transcript.browserHint")}
            </p>
        </div>
    );
}

interface Props extends TranscribeOptions {
    recordingId?: string;
    transcripts: RecordingTranscript[];
    active: RecordingTranscript | undefined;
    onSelectSource: (source: string) => void;
    /** Seeks the player to `seconds` and plays from there. */
    onPlayFrom?: (seconds: number) => void;
    /** Current playback position in seconds, for highlighting the active turn. */
    currentTime?: number;
    /** Called after speaker rename or browser cleanup persists changes. */
    onTranscriptUpdated?: (patch: {
        source: string;
        text?: string;
        segments?: TranscriptSegment[] | null;
        speakerNames?: SpeakerNameMap;
    }) => void;
}

function buildRenderBlocks(active: RecordingTranscript): RenderBlock[] {
    const speakerNames = active.speakerNames ?? null;
    if (active.segments && active.segments.length > 0) {
        const turns = groupSegmentsIntoTurns(active.segments);
        return turns.map((turn) => ({
            time: formatSegmentTimestamp(turn.start),
            startSeconds: turn.start,
            endSeconds: turn.end,
            rawSpeaker: turn.speaker ?? null,
            displaySpeaker: resolveSpeakerDisplayName(
                turn.speaker,
                speakerNames,
            ),
            text: turn.text,
        }));
    }

    const parsed = parseTranscript(active.text);
    return parsed.map((block, index) => {
        const startSeconds = block.time ? timestampSeconds(block.time) : null;
        const nextWithTime = parsed
            .slice(index + 1)
            .find((b) => b.time !== null);
        const endSeconds =
            startSeconds !== null && nextWithTime?.time
                ? timestampSeconds(nextWithTime.time)
                : null;
        return {
            time: block.time,
            startSeconds,
            endSeconds,
            rawSpeaker: block.speaker,
            displaySpeaker: resolveSpeakerDisplayName(
                block.speaker,
                speakerNames,
            ),
            text: block.text,
        };
    });
}

type Translate = ReturnType<typeof useI18n>["t"];

function cleanProgressLabel(
    progress: BrowserCleanProgress,
    t: Translate,
): string {
    if (progress.status === "loading-model") {
        return typeof progress.progress === "number"
            ? t("transcript.cleanLoadingModel", { pct: progress.progress })
            : t("transcript.cleanLoadingOnce");
    }
    if (
        progress.currentChunk &&
        progress.totalChunks &&
        progress.totalChunks > 1
    ) {
        return t("transcript.cleaningChunk", {
            current: progress.currentChunk,
            total: progress.totalChunks,
        });
    }
    return t("transcript.cleaning");
}

/** Transcript tab: readable blocks with timestamps, inline speaker rename, and local cleanup. */
export function RecordingTranscriptTab({
    recordingId,
    transcripts,
    active,
    onSelectSource,
    onPlayFrom,
    currentTime,
    onTranscriptUpdated,
    ...transcribe
}: Props) {
    const { t, locale } = useI18n();
    const [editingSpeaker, setEditingSpeaker] = useState<string | null>(null);
    const [draftSpeakerName, setDraftSpeakerName] = useState("");
    const [savingSpeaker, setSavingSpeaker] = useState(false);

    const [cleaning, setCleaning] = useState<BrowserCleanProgress | null>(null);
    const [cleanPartial, setCleanPartial] = useState<string | null>(null);

    const defaultPair = detectDefaultTranslationPair(active?.language);
    const [fromLang, setFromLang] = useState(defaultPair.from);
    const [toLang, setToLang] = useState(defaultPair.to);
    const [translateProgress, setTranslateProgress] =
        useState<BrowserTranslateProgress | null>(null);
    const [translatedBlocks, setTranslatedBlocks] = useState<{
        key: string;
        toLang: string;
        texts: string[];
    } | null>(null);
    const [showTranslated, setShowTranslated] = useState(false);

    useEffect(() => {
        const next = detectDefaultTranslationPair(active?.language);
        setFromLang(next.from);
        setToLang(next.to);
    }, [active?.language]);

    const speakerInputRef = useRef<HTMLInputElement>(null);
    useEffect(() => {
        if (editingSpeaker !== null) {
            speakerInputRef.current?.focus();
            speakerInputRef.current?.select();
        }
    }, [editingSpeaker]);

    if (
        transcribe.isTranscribing ||
        transcribe.browserPhase !== "idle" ||
        !active?.text
    ) {
        return (
            <TranscribePrompt
                message={t("transcript.notTranscribed")}
                {...transcribe}
            />
        );
    }

    const blocks = buildRenderBlocks(active);
    const transcriptTranslationKey = `${recordingId ?? ""}:${active.source}:${active.text.length}:${blocks.length}`;
    const activeTranslation =
        translatedBlocks && translatedBlocks.key === transcriptTranslationKey
            ? translatedBlocks
            : null;
    const isShowingTranslation = Boolean(activeTranslation && showTranslated);

    const handleTranslateTranscript = async () => {
        if (translateProgress || blocks.length === 0) return;
        setTranslateProgress({ status: "loading-model", progress: 0 });
        try {
            const translated = await translateTextsInBrowser({
                texts: blocks.map((b) => b.text),
                from: fromLang,
                to: toLang,
                onProgress: (info) => setTranslateProgress(info),
            });
            setTranslatedBlocks({
                key: transcriptTranslationKey,
                toLang,
                texts: translated,
            });
            setShowTranslated(true);
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : t("transcript.localTranslationFailed"),
            );
        } finally {
            setTranslateProgress(null);
        }
    };

    const hasTimes = blocks.some((b) => b.time !== null);
    const words = blocks.reduce((sum, b) => sum + countWords(b.text), 0);
    const facts = [
        active.language ? languageName(active.language, locale) : null,
        words === 1
            ? t("transcript.wordCountOne")
            : t("transcript.wordCount", {
                  count: words.toLocaleString(locale),
              }),
    ].filter((f): f is string => f !== null);

    const speakerOrder = new Map<string, number>();
    for (const block of blocks) {
        if (block.rawSpeaker && !speakerOrder.has(block.rawSpeaker)) {
            speakerOrder.set(block.rawSpeaker, speakerOrder.size);
        }
    }

    const canEdit = Boolean(recordingId);

    const startRenameSpeaker = (rawSpeaker: string, currentDisplay: string) => {
        if (!canEdit || savingSpeaker) return;
        setEditingSpeaker(rawSpeaker);
        setDraftSpeakerName(currentDisplay);
    };

    const commitRenameSpeaker = async () => {
        if (!editingSpeaker || !recordingId || savingSpeaker) return;
        const rawSpeaker = editingSpeaker;
        const nextValue = draftSpeakerName.trim();
        setSavingSpeaker(true);
        try {
            const response = await fetch(
                `/api/recordings/${recordingId}/transcription`,
                {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        source: active.source,
                        speakerNames: { [rawSpeaker]: nextValue },
                    }),
                },
            );
            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        t("transcript.renameSpeakerFailed"),
                    ),
                );
            }
            const data = (await response.json()) as {
                speakerNames: SpeakerNameMap;
            };
            onTranscriptUpdated?.({
                source: active.source,
                speakerNames: data.speakerNames,
            });
            setEditingSpeaker(null);
            toast.success(t("transcript.speakerRenamed"));
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : t("transcript.renameSpeakerFailed"),
            );
        } finally {
            setSavingSpeaker(false);
        }
    };

    const handleCleanInBrowser = async () => {
        if (!recordingId || cleaning) return;
        setCleaning({ status: "loading-model" });
        setCleanPartial(null);
        try {
            const result = await cleanTranscriptInBrowser({
                text: active.text,
                segments: active.segments,
                speakerNames: active.speakerNames,
                onProgress: (info) => setCleaning(info),
                onPartial: (partial) => setCleanPartial(partial),
            });

            const response = await fetch(
                `/api/recordings/${recordingId}/transcription`,
                {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        source: active.source,
                        text: result.text,
                        ...(result.segments
                            ? { segments: result.segments }
                            : {}),
                    }),
                },
            );
            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        t("transcript.saveCleanFailed"),
                    ),
                );
            }
            onTranscriptUpdated?.({
                source: active.source,
                text: result.text,
                ...(result.segments ? { segments: result.segments } : {}),
            });
            toast.success(t("transcript.cleanedInBrowser"));
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : t("transcript.cleanFailed"),
            );
        } finally {
            setCleaning(null);
            setCleanPartial(null);
        }
    };

    const activeTurnIndex =
        typeof currentTime === "number" && currentTime > 0
            ? blocks.findIndex((block, index) => {
                  if (block.startSeconds === null) return false;
                  if (block.endSeconds !== null) {
                      return (
                          currentTime >= block.startSeconds &&
                          currentTime < block.endSeconds
                      );
                  }
                  const next = blocks[index + 1];
                  if (next?.startSeconds != null) {
                      return (
                          currentTime >= block.startSeconds &&
                          currentTime < next.startSeconds
                      );
                  }
                  return currentTime >= block.startSeconds;
              })
            : -1;

    return (
        <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
                {transcripts.length > 1 ? (
                    <FilterGroup
                        aria-label={t("transcript.sourceAria")}
                        value={active.source}
                        onValueChange={onSelectSource}
                        options={transcripts.map((item) => ({
                            value: item.source,
                            label: transcriptSourceLabel(item.source, locale),
                        }))}
                    />
                ) : (
                    <div />
                )}
                <div className="flex flex-wrap items-center gap-2">
                    <LocalTranslateBar
                        fromLang={fromLang}
                        toLang={toLang}
                        onFromLangChange={setFromLang}
                        onToLangChange={setToLang}
                        progress={translateProgress}
                        hasTranslation={Boolean(activeTranslation)}
                        showingTranslated={isShowingTranslation}
                        translatedLabel={
                            activeTranslation
                                ? translationLanguageLabel(
                                      activeTranslation.toLang,
                                      locale,
                                  )
                                : null
                        }
                        onTranslate={() => void handleTranslateTranscript()}
                        onToggleView={setShowTranslated}
                        onClearTranslation={() => {
                            setTranslatedBlocks(null);
                            setShowTranslated(false);
                        }}
                    />
                    {canEdit ? (
                        <Button
                            type="button"
                            variant="quiet"
                            size="compact"
                            onClick={() => void handleCleanInBrowser()}
                            disabled={
                                cleaning !== null || translateProgress !== null
                            }
                            title={t("transcript.cleanTooltip")}
                        >
                            {cleaning ? (
                                <>
                                    <Loader2 className="size-3.5 animate-spin" />
                                    {cleanProgressLabel(cleaning, t)}
                                </>
                            ) : (
                                <>
                                    <Sparkles className="size-3.5" />
                                    {t("transcript.cleanInBrowser")}
                                </>
                            )}
                        </Button>
                    ) : null}
                </div>
            </div>

            {cleaning && cleanPartial ? (
                <div className="squircle flex flex-col gap-1.5 rounded-[var(--radius-control)] border border-border bg-surface/60 px-4 py-3">
                    <span className="text-xs font-medium text-muted-foreground">
                        {t("transcript.localPreview")}
                    </span>
                    <p className="whitespace-pre-wrap text-small text-subtle">
                        {cleanPartial}
                    </p>
                </div>
            ) : null}

            <ol className="flex flex-col gap-3 lg:gap-4">
                {blocks.map((block, i) => {
                    const isPlayingTurn = i === activeTurnIndex;
                    const speakerIndex = block.rawSpeaker
                        ? (speakerOrder.get(block.rawSpeaker) ?? 0)
                        : 0;
                    const speakerColor =
                        SPEAKER_BADGE_COLORS[
                            speakerIndex % SPEAKER_BADGE_COLORS.length
                        ];
                    const isEditingThisSpeaker =
                        block.rawSpeaker !== null &&
                        editingSpeaker === block.rawSpeaker;

                    return (
                        <li
                            // biome-ignore lint/suspicious/noArrayIndexKey: blocks are derived from the transcript on render and never reordered
                            key={i}
                            className={cn(
                                "flex gap-3 rounded-[var(--radius-control)] px-2 py-1.5 -mx-2 transition-colors sm:gap-5",
                                isPlayingTurn && "bg-accent/50",
                            )}
                        >
                            {hasTimes ? (
                                <div className="w-11 shrink-0 sm:w-13">
                                    {block.time ? (
                                        <TimestampButton
                                            time={block.time}
                                            seconds={
                                                block.startSeconds ??
                                                timestampSeconds(block.time)
                                            }
                                            active={isPlayingTurn}
                                            onPlayFrom={onPlayFrom}
                                        />
                                    ) : null}
                                </div>
                            ) : null}
                            <div className="flex min-w-0 flex-1 flex-col gap-1">
                                {block.displaySpeaker && block.rawSpeaker ? (
                                    isEditingThisSpeaker ? (
                                        <form
                                            className="flex items-center gap-1.5 pt-0.5"
                                            onSubmit={(e) => {
                                                e.preventDefault();
                                                void commitRenameSpeaker();
                                            }}
                                        >
                                            <input
                                                ref={speakerInputRef}
                                                type="text"
                                                value={draftSpeakerName}
                                                disabled={savingSpeaker}
                                                maxLength={80}
                                                aria-label={t(
                                                    "transcript.renameSpeakerAria",
                                                    {
                                                        name: block.displaySpeaker,
                                                    },
                                                )}
                                                onChange={(e) =>
                                                    setDraftSpeakerName(
                                                        e.target.value,
                                                    )
                                                }
                                                onKeyDown={(e) => {
                                                    if (e.key === "Escape") {
                                                        setEditingSpeaker(null);
                                                    }
                                                }}
                                                className="h-7 w-44 rounded-[var(--radius-small)] border border-input bg-background px-2 text-small font-medium text-strong outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                                            />
                                            <Button
                                                type="submit"
                                                variant="quiet"
                                                size="icon-compact"
                                                disabled={savingSpeaker}
                                                aria-label={t(
                                                    "transcript.saveSpeakerNameAria",
                                                )}
                                            >
                                                <Check className="size-3.5" />
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon-compact"
                                                disabled={savingSpeaker}
                                                onClick={() =>
                                                    setEditingSpeaker(null)
                                                }
                                                aria-label={t(
                                                    "transcript.cancelRenameAria",
                                                )}
                                            >
                                                <X className="size-3.5" />
                                            </Button>
                                        </form>
                                    ) : canEdit ? (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                startRenameSpeaker(
                                                    block.rawSpeaker as string,
                                                    block.displaySpeaker as string,
                                                )
                                            }
                                            className={cn(
                                                "group inline-flex w-fit items-center gap-1.5 pt-1 text-left text-small font-semibold outline-none hover:underline focus-visible:underline",
                                                speakerColor,
                                            )}
                                            title={t(
                                                "transcript.clickToRename",
                                            )}
                                        >
                                            <span>{block.displaySpeaker}</span>
                                            <Pencil
                                                aria-hidden="true"
                                                className="size-3 opacity-0 transition-opacity group-hover:opacity-70 group-focus-visible:opacity-70"
                                            />
                                        </button>
                                    ) : (
                                        <span
                                            className={cn(
                                                "pt-1.5 text-small font-semibold",
                                                speakerColor,
                                            )}
                                        >
                                            {block.displaySpeaker}
                                        </span>
                                    )
                                ) : null}
                                {block.text ? (
                                    <p className="text-transcript text-foreground">
                                        {isShowingTranslation
                                            ? (activeTranslation?.texts[i] ??
                                              block.text)
                                            : block.text}
                                    </p>
                                ) : null}
                            </div>
                        </li>
                    );
                })}
            </ol>

            <p className="border-t border-border pt-4 text-small text-muted-foreground">
                {facts.join(" · ")}
            </p>
        </div>
    );
}

/**
 * A block's start time. Plays the recording from there when the reader
 * has a player; otherwise plain text.
 */
function TimestampButton({
    time,
    seconds,
    active = false,
    onPlayFrom,
}: {
    time: string;
    seconds: number;
    active?: boolean;
    onPlayFrom?: (seconds: number) => void;
}) {
    const { t } = useI18n();
    if (!onPlayFrom) {
        return (
            <span className="block pt-1.5 text-small tabular-nums text-muted-foreground select-none">
                {time}
            </span>
        );
    }
    return (
        <button
            type="button"
            onClick={() => onPlayFrom(seconds)}
            aria-label={t("transcript.playFromAria", { time })}
            className={cn(
                "squircle relative -ml-1.5 mt-0.5 rounded-[var(--radius-small)] px-1.5 py-1 text-small tabular-nums outline-none transition-colors select-none hover:bg-accent hover:text-strong focus-visible:text-strong focus-visible:ring-[3px] focus-visible:ring-ring/50",
                active ? "font-semibold text-strong" : "text-muted-foreground",
                touchTargetClass,
            )}
        >
            {time}
        </button>
    );
}
