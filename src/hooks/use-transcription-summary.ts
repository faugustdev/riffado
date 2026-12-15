"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import {
    type SummaryPrompts,
    useSummaryPrompts,
} from "@/hooks/use-summary-prompts";
import {
    getSummaryPromptLabel,
    isBuiltInSummaryPrompt,
    MIND_MAP_PROMPT_ID,
} from "@/lib/ai/summary-presets";
import type { UiLocale } from "@/lib/i18n/messages";
import {
    addSummarizingId,
    bumpContentGeneration,
    contentGenerationFor,
    isSummarizingForView,
    rememberTranscriptionText,
    removeSummarizingId,
    shouldApplyFetchedSummary,
    shouldApplySummaryToView,
} from "@/lib/summary/job-scope";
import {
    readSummarySseStream,
    type SummaryStreamProgress,
} from "@/lib/summary/stream-events";
import { toast } from "@/lib/toast";

export type { SummaryPromptOption } from "@/hooks/use-summary-prompts";
export type { SummaryStreamProgress } from "@/lib/summary/stream-events";

export interface SummaryNote {
    id: string;
    promptId: string;
    title: string;
    summary: string;
    keyPoints: string[];
    actionItems: string[];
    provider?: string;
    model?: string;
    source?: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface SummaryData {
    id?: string;
    title?: string;
    summary: string | null;
    keyPoints: string[] | null;
    actionItems: string[] | null;
    provider?: string;
    model?: string;
    /** Prompt id actually used server-side. */
    promptId?: string;
    /**
     * True when the requested prompt id couldn't be resolved (e.g. a
     * custom prompt deleted from another tab) and the server fell back
     * to the default prompt instead. Only present on POST responses.
     */
    promptFallback?: boolean;
    /** All generated notes stored for this recording (GET responses). */
    notes?: SummaryNote[];
}

function normalizeNotesFromPayload(
    data: Partial<SummaryData>,
    fallbackPromptId = "general",
    locale: UiLocale = "en",
): SummaryNote[] {
    if (Array.isArray(data.notes) && data.notes.length > 0) {
        return data.notes
            .filter((n) => Boolean(n?.summary))
            .map((n) => ({
                id: n.id || n.promptId || fallbackPromptId,
                promptId: n.promptId || fallbackPromptId,
                title:
                    n.title ||
                    getSummaryPromptLabel(n.promptId, undefined, locale),
                summary: n.summary,
                keyPoints: Array.isArray(n.keyPoints) ? n.keyPoints : [],
                actionItems: Array.isArray(n.actionItems) ? n.actionItems : [],
                provider: n.provider,
                model: n.model,
                source: n.source,
                createdAt: n.createdAt,
                updatedAt: n.updatedAt,
            }));
    }
    if (data.summary) {
        const promptId = data.promptId || fallbackPromptId;
        return [
            {
                id: data.id || promptId,
                promptId,
                title:
                    data.title ||
                    getSummaryPromptLabel(promptId, undefined, locale),
                summary: data.summary,
                keyPoints: Array.isArray(data.keyPoints) ? data.keyPoints : [],
                actionItems: Array.isArray(data.actionItems)
                    ? data.actionItems
                    : [],
                provider: data.provider,
                model: data.model,
            },
        ];
    }
    return [];
}

/**
 * A note as shown: ids Riffado names itself (presets, mind map, Plaud
 * import) get their label in the UI locale, since the server stores the
 * English name as the title. Custom prompts keep their user-written name.
 */
function displayNote(note: SummaryNote, locale: UiLocale): SummaryNote {
    if (!isBuiltInSummaryPrompt(note.promptId)) return note;
    const title = getSummaryPromptLabel(note.promptId, undefined, locale);
    return title === note.title ? note : { ...note, title };
}

/** Why the last summary request for the current recording failed. */
export interface SummaryError {
    /** API error code, e.g. `AI_PROVIDER_NOT_CONFIGURED`, or `NETWORK_ERROR`. */
    code: string;
    message: string;
}

/**
 * Where loading the stored summary stands for the current recording:
 * `loading` while the GET is in flight, `failed` when it couldn't be
 * read (not "there is no summary"), `loaded` once it answered.
 */
export type SummaryLoadStatus = "loading" | "loaded" | "failed";

interface UseTranscriptionSummaryOptions {
    /** Recording id used for `/api/recordings/:id/summary` requests. */
    recordingId: string | null | undefined;
    /**
     * Latest transcription text. When this changes we drop the cached
     * summary (stale relative to the new text) and re-fetch -- the
     * server may have already auto-summarized after a re-transcribe.
     */
    transcriptionText: string | null | undefined;
    /**
     * Prompt list and selection shared with other surfaces (the library
     * row menus). When omitted, the hook loads its own.
     */
    prompts?: SummaryPrompts;
    /** Called after a summary is generated or deleted on the server. */
    onSummaryChange?: () => void;
}

/**
 * Shared summary state for the recording view (`RecordingView`, used by
 * the dashboard detail pane and the standalone recording page).
 *
 * Returns flat state + handlers; callers compose their own JSX.
 * `handleSummarize(preset?)` generates with the given prompt (and makes
 * it the selected one) or the current selection. `summaryError` holds
 * the last failure for the current recording until the next attempt.
 * `summaryLoadStatus` says whether the stored summary is still loading
 * or couldn't be read; `retrySummaryLoad` asks again.
 * `summarizingIds` lists every recording this view is summarizing.
 */
export function useTranscriptionSummary({
    recordingId,
    transcriptionText,
    prompts,
    onSummaryChange,
}: UseTranscriptionSummaryOptions) {
    const { t, locale } = useI18n();
    const [allNotes, setAllNotes] = useState<SummaryNote[]>([]);
    const [activeNoteKey, setActiveNoteKey] = useState<string | null>(null);
    const notes = allNotes
        .filter((n) => n.promptId !== MIND_MAP_PROMPT_ID)
        .map((n) => displayNote(n, locale));
    const mindMapNote =
        allNotes.find((n) => n.promptId === MIND_MAP_PROMPT_ID) ?? null;
    const activeNote =
        notes.find((n) => n.promptId === activeNoteKey) ?? notes[0] ?? null;
    const summaryData: SummaryData | null = activeNote
        ? {
              id: activeNote.id,
              promptId: activeNote.promptId,
              title: activeNote.title,
              summary: activeNote.summary,
              keyPoints: activeNote.keyPoints,
              actionItems: activeNote.actionItems,
              provider: activeNote.provider,
              model: activeNote.model,
              notes,
          }
        : null;
    const [summarizingIds, setSummarizingIds] = useState(
        () => new Set<string>(),
    );
    const [activePresetByRecording, setActivePresetByRecording] = useState<
        Map<string, string>
    >(() => new Map());
    const [streamProgressByRecording, setStreamProgressByRecording] = useState<
        Map<string, SummaryStreamProgress>
    >(() => new Map());
    const summarizingIdsRef = useRef(summarizingIds);
    const isSummarizingAny = isSummarizingForView(recordingId, summarizingIds);
    const activeJobPreset = recordingId
        ? activePresetByRecording.get(recordingId)
        : undefined;
    const isGeneratingMindMap =
        isSummarizingAny && activeJobPreset === MIND_MAP_PROMPT_ID;
    const isSummarizing = isSummarizingAny && !isGeneratingMindMap;
    const activeStreamProgress = recordingId
        ? (streamProgressByRecording.get(recordingId) ?? null)
        : null;
    const summaryStream = isSummarizing ? activeStreamProgress : null;
    const mindMapStream = isGeneratingMindMap ? activeStreamProgress : null;
    const [errorState, setErrorState] = useState<
        (SummaryError & { recordingId: string }) | null
    >(null);
    const summaryError: SummaryError | null =
        errorState && errorState.recordingId === recordingId
            ? { code: errorState.code, message: errorState.message }
            : null;
    const [loadState, setLoadState] = useState<{
        recordingId: string | null | undefined;
        status: SummaryLoadStatus;
    }>({ recordingId, status: "loading" });
    const summaryLoadStatus: SummaryLoadStatus =
        loadState.recordingId === recordingId ? loadState.status : "loading";
    const [summaryExpanded, setSummaryExpanded] = useState(true);
    const ownPrompts = useSummaryPrompts({ enabled: !prompts });
    const {
        options: summaryPromptOptions,
        selectedId: summaryPreset,
        select: setSummaryPreset,
    } = prompts ?? ownPrompts;
    const onSummaryChangeRef = useRef(onSummaryChange);
    useEffect(() => {
        onSummaryChangeRef.current = onSummaryChange;
    }, [onSummaryChange]);

    // Re-fetch trigger separate from the URL/id key so callers can
    // bump it imperatively (e.g. right after a re-transcribe finishes,
    // before the new text has propagated through props).
    const [summaryFetchKey, setSummaryFetchKey] = useState(0);
    // Read inside the fetch below without making the locale a re-fetch trigger.
    const localeRef = useRef(locale);
    localeRef.current = locale;

    const recordingIdRef = useRef(recordingId);
    const fetchGenerationRef = useRef(0);
    const contentGenByIdRef = useRef(new Map<string, number>());
    const lastTextByIdRef = useRef(
        new Map<string, string | null | undefined>(),
    );
    const getAbortRef = useRef<AbortController | null>(null);
    if (recordingId !== recordingIdRef.current) {
        recordingIdRef.current = recordingId;
        setAllNotes([]);
        setActiveNoteKey(null);
    }

    // Detect when transcription text actually changes -> invalidate
    // the cached summary so the next fetch lands fresh. We compare
    // through a ref because the dashboard variant receives the text
    // via prop (parent-owned), and reading prop-vs-state isn't enough
    // to spot a stale summary.
    const transcriptionTextRef = useRef(transcriptionText);
    if (transcriptionText !== transcriptionTextRef.current) {
        transcriptionTextRef.current = transcriptionText;
        setSummaryFetchKey((k) => k + 1);
        setAllNotes([]);
        setActiveNoteKey(null);
    }
    if (
        recordingId &&
        rememberTranscriptionText(
            lastTextByIdRef.current,
            recordingId,
            transcriptionText,
        )
    ) {
        bumpContentGeneration(contentGenByIdRef.current, recordingId);
    }

    // Fetch when recording id changes or the re-fetch key bumps.
    // Abort on cleanup is an optimization; apply only if this fetch's
    // generation is still current so a late A GET cannot overwrite a
    // newer A GET (A → B → A) or a just-finished POST.
    // biome-ignore lint/correctness/useExhaustiveDependencies: summaryFetchKey is an intentional re-fetch trigger
    useEffect(() => {
        if (!recordingId) {
            setAllNotes([]);
            setActiveNoteKey(null);
            return;
        }
        const requestedId = recordingId;
        const generation = ++fetchGenerationRef.current;
        const controller = new AbortController();
        getAbortRef.current = controller;
        const isCurrent = () =>
            shouldApplyFetchedSummary(
                recordingIdRef.current,
                requestedId,
                fetchGenerationRef.current,
                generation,
            );
        setLoadState({ recordingId: requestedId, status: "loading" });
        fetch(`/api/recordings/${requestedId}/summary`, {
            signal: controller.signal,
        })
            .then((res) => {
                if (!res.ok) throw new Error(`Summary GET ${res.status}`);
                return res.json() as Promise<Partial<SummaryData>>;
            })
            .then((data) => {
                if (!isCurrent()) return;
                const parsedNotes = normalizeNotesFromPayload(
                    data,
                    "general",
                    localeRef.current,
                );
                const overviewNotes = parsedNotes.filter(
                    (n) => n.promptId !== MIND_MAP_PROMPT_ID,
                );
                setAllNotes(parsedNotes);
                setActiveNoteKey((prev) =>
                    prev && overviewNotes.some((n) => n.promptId === prev)
                        ? prev
                        : (overviewNotes[0]?.promptId ?? null),
                );
                setLoadState({ recordingId: requestedId, status: "loaded" });
            })
            .catch(() => {
                if (controller.signal.aborted || !isCurrent()) return;
                setLoadState({ recordingId: requestedId, status: "failed" });
            });
        return () => {
            controller.abort();
            if (getAbortRef.current === controller) {
                getAbortRef.current = null;
            }
        };
    }, [recordingId, summaryFetchKey]);

    const handleSummarize = useCallback(
        async (presetOverride?: string) => {
            if (!recordingId) return;
            if (summarizingIdsRef.current.has(recordingId)) return;
            const targetId = recordingId;
            const preset = presetOverride ?? summaryPreset;
            const isMindMap = preset === MIND_MAP_PROMPT_ID;
            if (presetOverride && !isMindMap) setSummaryPreset(presetOverride);
            setErrorState(null);
            const postGeneration = contentGenerationFor(
                contentGenByIdRef.current,
                targetId,
            );
            const postIsCurrent = () =>
                shouldApplyFetchedSummary(
                    recordingIdRef.current,
                    targetId,
                    contentGenerationFor(contentGenByIdRef.current, targetId),
                    postGeneration,
                );
            getAbortRef.current?.abort();
            fetchGenerationRef.current += 1;
            setLoadState({ recordingId: targetId, status: "loaded" });
            summarizingIdsRef.current = addSummarizingId(
                summarizingIdsRef.current,
                targetId,
            );
            setSummarizingIds(summarizingIdsRef.current);
            setActivePresetByRecording((prev) => {
                const next = new Map(prev);
                next.set(targetId, preset);
                return next;
            });
            setStreamProgressByRecording((prev) => {
                const next = new Map(prev);
                next.set(targetId, {
                    phase: "preparing",
                    preview: "",
                    reasoningChars: 0,
                    outputChars: 0,
                });
                return next;
            });
            try {
                const response = await fetch(
                    `/api/recordings/${targetId}/summary`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            Accept: "text/event-stream, application/json",
                        },
                        body: JSON.stringify({ preset, stream: true }),
                    },
                );

                const applySuccess = (data: SummaryData) => {
                    onSummaryChangeRef.current?.();
                    if (postIsCurrent()) {
                        fetchGenerationRef.current += 1;
                        const generatedPromptId = data.promptId || preset;
                        const promptOption = summaryPromptOptions.find(
                            (o) => o.id === generatedPromptId,
                        );
                        const generatedNote: SummaryNote = {
                            id: data.id || generatedPromptId,
                            promptId: generatedPromptId,
                            title:
                                data.title ||
                                promptOption?.name ||
                                getSummaryPromptLabel(
                                    generatedPromptId,
                                    undefined,
                                    locale,
                                ),
                            summary: data.summary ?? "",
                            keyPoints: Array.isArray(data.keyPoints)
                                ? data.keyPoints
                                : [],
                            actionItems: Array.isArray(data.actionItems)
                                ? data.actionItems
                                : [],
                            provider: data.provider,
                            model: data.model,
                            source: "riffado",
                        };
                        setAllNotes((prev) => {
                            const idx = prev.findIndex(
                                (n) => n.promptId === generatedNote.promptId,
                            );
                            if (idx >= 0) {
                                const copy = [...prev];
                                copy[idx] = generatedNote;
                                return copy;
                            }
                            return [...prev, generatedNote];
                        });
                        if (generatedNote.promptId !== MIND_MAP_PROMPT_ID) {
                            setActiveNoteKey(generatedNote.promptId);
                        }
                        if (data.promptFallback) {
                            toast.warning(t("player.summary.styleFallback"));
                        } else {
                            toast.success(
                                isMindMap
                                    ? t("player.summary.mindMapGenerated")
                                    : t("player.summary.generated"),
                            );
                        }
                    }
                };

                const applyFailure = (code: string, message: string) => {
                    if (postIsCurrent()) {
                        setErrorState({
                            recordingId: targetId,
                            code,
                            message,
                        });
                        toast.error(message);
                    }
                };

                if (response.ok) {
                    const contentType =
                        response.headers.get("content-type") ?? "";
                    if (contentType.includes("text/event-stream")) {
                        let doneData: SummaryData | null = null;
                        let streamError: {
                            code: string;
                            message: string;
                        } | null = null;

                        await readSummarySseStream(response, (event) => {
                            if (event.type === "status") {
                                setStreamProgressByRecording((prev) => {
                                    const current = prev.get(targetId);
                                    const next = new Map(prev);
                                    next.set(targetId, {
                                        phase: event.phase,
                                        preview: current?.preview ?? "",
                                        model: event.model ?? current?.model,
                                        provider:
                                            event.provider ?? current?.provider,
                                        reasoningChars:
                                            event.reasoningChars ??
                                            current?.reasoningChars ??
                                            0,
                                        outputChars:
                                            event.outputChars ??
                                            current?.outputChars ??
                                            0,
                                    });
                                    return next;
                                });
                            } else if (event.type === "delta") {
                                setStreamProgressByRecording((prev) => {
                                    const current = prev.get(targetId);
                                    const next = new Map(prev);
                                    next.set(targetId, {
                                        phase: "writing",
                                        preview: event.preview,
                                        model: current?.model,
                                        provider: current?.provider,
                                        reasoningChars:
                                            current?.reasoningChars ?? 0,
                                        outputChars: event.outputChars,
                                    });
                                    return next;
                                });
                            } else if (event.type === "done") {
                                doneData = event.result;
                            } else if (event.type === "error") {
                                streamError = {
                                    code: event.code || "UNKNOWN_ERROR",
                                    message:
                                        event.message ||
                                        t("player.summary.generationFailed"),
                                };
                            }
                        });

                        if (doneData) {
                            applySuccess(doneData);
                        } else if (streamError) {
                            const err: { code: string; message: string } =
                                streamError;
                            applyFailure(err.code, err.message);
                        } else {
                            applyFailure(
                                "UPSTREAM_BAD_RESPONSE",
                                t("player.summary.streamEnded"),
                            );
                        }
                    } else {
                        const data = (await response.json()) as SummaryData;
                        applySuccess(data);
                    }
                } else {
                    const error = await response.json().catch(() => ({}));
                    applyFailure(
                        typeof error.code === "string"
                            ? error.code
                            : "UNKNOWN_ERROR",
                        error.error || t("player.summary.generationFailed"),
                    );
                }
            } catch {
                if (postIsCurrent()) {
                    setErrorState({
                        recordingId: targetId,
                        code: "NETWORK_ERROR",
                        message: t("player.summary.network"),
                    });
                    toast.error(
                        isMindMap
                            ? t("player.summary.mindMapGenerateFailed")
                            : t("player.summary.generateFailed"),
                    );
                }
            } finally {
                summarizingIdsRef.current = removeSummarizingId(
                    summarizingIdsRef.current,
                    targetId,
                );
                setSummarizingIds(summarizingIdsRef.current);
                setActivePresetByRecording((prev) => {
                    if (!prev.has(targetId)) return prev;
                    const next = new Map(prev);
                    next.delete(targetId);
                    return next;
                });
                setStreamProgressByRecording((prev) => {
                    if (!prev.has(targetId)) return prev;
                    const next = new Map(prev);
                    next.delete(targetId);
                    return next;
                });
            }
        },
        [
            recordingId,
            summaryPreset,
            setSummaryPreset,
            summaryPromptOptions,
            t,
            locale,
        ],
    );

    const deleteNotes = useCallback(
        async (targetNote?: { id?: string; promptId?: string }) => {
            if (!recordingId) return;
            const targetId = recordingId;
            const previousNotes = allNotes;
            const previousActive = activeNoteKey;

            const isSingleNote = Boolean(
                targetNote?.id || targetNote?.promptId,
            );
            if (isSingleNote) {
                const remaining = allNotes.filter((n) =>
                    targetNote?.promptId
                        ? n.promptId !== targetNote.promptId
                        : n.id !== targetNote?.id,
                );
                const remainingOverview = remaining.filter(
                    (n) => n.promptId !== MIND_MAP_PROMPT_ID,
                );
                setAllNotes(remaining);
                setActiveNoteKey((prev) =>
                    prev && remainingOverview.some((n) => n.promptId === prev)
                        ? prev
                        : (remainingOverview[0]?.promptId ?? null),
                );
            } else {
                setAllNotes([]);
                setActiveNoteKey(null);
            }

            getAbortRef.current?.abort();
            fetchGenerationRef.current += 1;
            setLoadState({ recordingId: targetId, status: "loaded" });
            const deleteIsCurrent = () =>
                shouldApplySummaryToView(recordingIdRef.current, targetId);

            const params = new URLSearchParams();
            if (targetNote?.id && targetNote.id !== targetNote.promptId) {
                params.set("noteId", targetNote.id);
            } else if (targetNote?.promptId) {
                params.set("promptId", targetNote.promptId);
            }
            const qs = params.toString();

            try {
                const response = await fetch(
                    `/api/recordings/${targetId}/summary${qs ? `?${qs}` : ""}`,
                    { method: "DELETE" },
                );
                if (response.ok) {
                    onSummaryChangeRef.current?.();
                    if (deleteIsCurrent()) {
                        toast.success(
                            targetNote?.promptId === MIND_MAP_PROMPT_ID
                                ? t("player.summary.mindMapDeleted")
                                : isSingleNote
                                  ? t("player.summary.noteDeleted")
                                  : t("player.summary.deleted"),
                        );
                    }
                } else {
                    if (deleteIsCurrent()) {
                        setAllNotes(previousNotes);
                        setActiveNoteKey(previousActive);
                        toast.error(t("player.summary.deleteFailed"));
                    }
                }
            } catch {
                if (deleteIsCurrent()) {
                    setAllNotes(previousNotes);
                    setActiveNoteKey(previousActive);
                    toast.error(t("player.summary.deleteFailed"));
                }
            }
        },
        [recordingId, allNotes, activeNoteKey, t],
    );

    const handleDeleteSummary = useCallback(() => deleteNotes(), [deleteNotes]);

    const handleDeleteNote = useCallback(
        (target: { id?: string; promptId?: string }) => deleteNotes(target),
        [deleteNotes],
    );

    const handleGenerateMindMap = useCallback(
        () => handleSummarize(MIND_MAP_PROMPT_ID),
        [handleSummarize],
    );

    const handleDeleteMindMap = useCallback(
        () => deleteNotes({ promptId: MIND_MAP_PROMPT_ID }),
        [deleteNotes],
    );

    const handleUpdateMindMap = useCallback(
        async (nextMarkdown: string): Promise<boolean> => {
            if (!recordingId) return false;
            const targetId = recordingId;
            const trimmed = nextMarkdown.trim();
            if (!trimmed) return false;

            const previousNotes = allNotes;
            setAllNotes((prev) =>
                prev.map((n) =>
                    n.promptId === MIND_MAP_PROMPT_ID
                        ? { ...n, summary: trimmed }
                        : n,
                ),
            );

            try {
                const response = await fetch(
                    `/api/recordings/${targetId}/summary`,
                    {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            promptId: MIND_MAP_PROMPT_ID,
                            summary: trimmed,
                        }),
                    },
                );
                if (!response.ok) {
                    throw new Error("Failed to update mind map");
                }
                const saved = (await response.json()) as SummaryNote;
                if (
                    shouldApplySummaryToView(recordingIdRef.current, targetId)
                ) {
                    setAllNotes((prev) => {
                        const idx = prev.findIndex(
                            (n) => n.promptId === MIND_MAP_PROMPT_ID,
                        );
                        if (idx >= 0) {
                            const copy = [...prev];
                            copy[idx] = { ...copy[idx], ...saved };
                            return copy;
                        }
                        return [...prev, saved];
                    });
                    toast.success(t("player.mindmap.saved"));
                }
                return true;
            } catch {
                if (
                    shouldApplySummaryToView(recordingIdRef.current, targetId)
                ) {
                    setAllNotes(previousNotes);
                    toast.error(t("player.mindmap.saveFailed"));
                }
                return false;
            }
        },
        [recordingId, allNotes, t],
    );

    /**
     * Imperative re-fetch trigger. Use after a re-transcribe call
     * where the server may already have re-summarized -- bumping the
     * key forces a GET without changing recordingId.
     */
    const refetchSummary = useCallback(() => {
        const id = recordingIdRef.current;
        if (id) {
            bumpContentGeneration(contentGenByIdRef.current, id);
        }
        setAllNotes([]);
        setActiveNoteKey(null);
        setSummaryFetchKey((k) => k + 1);
    }, []);

    /** Asks for the stored summary again after a failed load. */
    const retrySummaryLoad = useCallback(() => {
        setSummaryFetchKey((k) => k + 1);
    }, []);

    return {
        notes,
        activeNote,
        mindMapNote,
        isGeneratingMindMap,
        selectNote: setActiveNoteKey,
        summaryData,
        summaryLoadStatus,
        retrySummaryLoad,
        isSummarizing,
        summaryStream,
        mindMapStream,
        summarizingIds,
        summaryExpanded,
        setSummaryExpanded,
        summaryPreset,
        setSummaryPreset,
        summaryPromptOptions,
        summaryError,
        handleSummarize,
        handleDeleteSummary,
        handleDeleteNote,
        handleGenerateMindMap,
        handleDeleteMindMap,
        handleUpdateMindMap,
        refetchSummary,
    };
}
