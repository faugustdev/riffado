"use client";

import { Command, defaultFilter } from "cmdk";
import { Loader2, Search, Sparkles } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
    ActionsGroup,
    LanguageGroup,
    PaletteFooter,
    RECORDING_CAP,
    RecordingsGroup,
    recordingItemValue,
    ThemeGroup,
} from "@/components/dashboard/command-palette-parts";
import { useI18n } from "@/components/i18n-provider";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { DateTimeFormat } from "@/lib/format-date";
import { filterRecordingsByQuery } from "@/lib/recordings/search";
import {
    type SemanticIndexProgress,
    searchLibraryLocally,
} from "@/lib/search/browser-semantic-index";
import type { SemanticMatch } from "@/lib/search/transcript-chunks";
import type {
    SpeakerNameMap,
    TranscriptSegment,
} from "@/lib/transcription/segments";
import { cn } from "@/lib/utils";
import type { Recording } from "@/types/recording";
import "@/components/dashboard/command-palette.css";

interface TranscriptionData {
    text?: string;
    segments?: TranscriptSegment[] | null;
    speakerNames?: SpeakerNameMap | null;
    language?: string;
}

interface CommandPaletteProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    recordings: Recording[];
    transcriptions: Map<string, TranscriptionData>;
    currentRecording: Recording | null;
    inFlightActions: Map<string, "transcribing" | "summarizing">;
    currentTheme: "light" | "dark" | "system";
    dateTimeFormat: DateTimeFormat;
    onSelectRecording: (r: Recording) => void;
    /** Omitted when there is no Plaud connection; hides the Sync action. */
    onSync?: () => void;
    onRecord?: () => void;
    onUpload: () => void;
    onOpenSettings: () => void;
    onOpenShortcuts: () => void;
    onSetTheme: (t: "light" | "dark" | "system") => void;
    /** Omitted when no transcription provider is set up; hides Transcribe. */
    onTranscribeRecording?: (id: string) => void;
}

export function CommandPalette({
    open,
    onOpenChange,
    recordings,
    transcriptions,
    currentRecording,
    inFlightActions,
    currentTheme,
    dateTimeFormat,
    onSelectRecording,
    onSync,
    onRecord,
    onUpload,
    onOpenSettings,
    onOpenShortcuts,
    onSetTheme,
    onTranscribeRecording,
}: CommandPaletteProps) {
    const { locale, setLocale, t } = useI18n();
    // Wrap action handlers so the palette closes first, then the
    // action runs on the next tick. Without the defer, dialogs the
    // action opens (settings, shortcuts) race the palette's own
    // close transition and end up stacked or fail to mount.
    const runAction = (fn: () => void) => () => {
        onOpenChange(false);
        setTimeout(fn, 0);
    };

    // Filtering is ours, not cmdk's: recordings match exactly like the
    // library search (title and full transcript), and actions keep
    // cmdk's fuzzy match on their labels.
    const [search, setSearch] = useState("");
    const [semanticMode, setSemanticMode] = useState(false);
    const [semanticMatches, setSemanticMatches] = useState<SemanticMatch[]>([]);
    const [semanticProgress, setSemanticProgress] =
        useState<SemanticIndexProgress | null>(null);
    const [semanticBusy, setSemanticBusy] = useState(false);

    useEffect(() => {
        if (!open) {
            setSearch("");
            setSemanticMatches([]);
            setSemanticProgress(null);
            setSemanticBusy(false);
        }
    }, [open]);

    const recordingById = useMemo(
        () => new Map(recordings.map((r) => [r.id, r])),
        [recordings],
    );

    useEffect(() => {
        if (!open || !semanticMode) {
            setSemanticMatches([]);
            setSemanticBusy(false);
            setSemanticProgress(null);
            return;
        }
        const query = search.trim();
        if (query.length < 3) {
            setSemanticMatches([]);
            setSemanticBusy(false);
            return;
        }

        let cancelled = false;
        const timer = setTimeout(() => {
            const inputs = recordings
                .map((r) => {
                    const tr = transcriptions.get(r.id);
                    if (!tr?.text) return null;
                    return {
                        recordingId: r.id,
                        recordingTitle: r.filename,
                        text: tr.text,
                        segments: tr.segments ?? null,
                        speakerNames: tr.speakerNames ?? null,
                    };
                })
                .filter((x): x is NonNullable<typeof x> => x !== null);

            if (inputs.length === 0) {
                setSemanticMatches([]);
                return;
            }

            setSemanticBusy(true);
            void searchLibraryLocally(inputs, query, {
                topK: 8,
                minScore: 0.14,
                onProgress: (info) => {
                    if (!cancelled) setSemanticProgress(info);
                },
            })
                .then((matches) => {
                    if (!cancelled) setSemanticMatches(matches);
                })
                .catch(() => {
                    if (!cancelled) setSemanticMatches([]);
                })
                .finally(() => {
                    if (!cancelled) {
                        setSemanticBusy(false);
                        setSemanticProgress(null);
                    }
                });
        }, 300);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [open, semanticMode, search, recordings, transcriptions]);
    const matchingRecordings = useMemo(
        () => filterRecordingsByQuery(recordings, transcriptions, search),
        [recordings, transcriptions, search],
    );
    const visibleRecordings = matchingRecordings.slice(0, RECORDING_CAP);
    const matchesLabel = (label: string) =>
        !search.trim() || defaultFilter(label, search.trim()) > 0;

    // Controlled `value` on the cmdk root lets us look up the
    // currently-highlighted item when the user fires a global
    // keyboard shortcut like ⌘↵. Without controlling it, cmdk owns
    // the value internally and there's no way to peek at it from a
    // keydown handler.
    const [activeValue, setActiveValue] = useState("");

    // Lookup from a row's cmdk `value` to its recording id, for rows
    // that can be transcribed (no transcript, nothing in flight). The
    // highlighted row shows its Transcribe chip and answers ⌘↵ only
    // when it is in this map.
    const transcribeTargets = useMemo(() => {
        const map = new Map<string, string>();
        if (!onTranscribeRecording) return map;
        for (const r of visibleRecordings) {
            if (r.hasTranscript) continue;
            if (inFlightActions.get(r.id) === "transcribing") continue;
            map.set(recordingItemValue(r.id), r.id);
        }
        return map;
    }, [visibleRecordings, inFlightActions, onTranscribeRecording]);

    // Stable ref to the latest map + handler so the keydown listener
    // doesn't have to be re-created (or get stale) on every render.
    const transcribeTargetsRef = useRef(transcribeTargets);
    transcribeTargetsRef.current = transcribeTargets;
    const onTranscribeRef = useRef(onTranscribeRecording);
    onTranscribeRef.current = onTranscribeRecording;

    const handleKeyDownCapture = (e: React.KeyboardEvent<HTMLDivElement>) => {
        // ⌘↵ / Ctrl+↵ — secondary action on the highlighted row.
        // Captured before cmdk processes Enter so the regular Enter
        // path (open recording) stays untouched. The palette stays
        // open so the user can trigger more quick actions in
        // succession without re-opening; the row's status flips to
        // "Transcribing" the moment markAction lands.
        if (e.key !== "Enter" || (!e.metaKey && !e.ctrlKey)) return;
        const id = transcribeTargetsRef.current.get(activeValue);
        if (!id) return;
        e.preventDefault();
        e.stopPropagation();
        onTranscribeRef.current?.(id);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                instant
                aria-describedby={undefined}
                className="squircle top-24 translate-y-0 gap-0 overflow-hidden rounded-[24px] p-0 sm:max-w-160"
                showCloseButton={false}
            >
                <DialogTitle className="sr-only">
                    {t("palette.title")}
                </DialogTitle>
                <Command
                    className="command-palette"
                    label={t("palette.title")}
                    shouldFilter={false}
                    value={activeValue}
                    onValueChange={setActiveValue}
                    onKeyDownCapture={handleKeyDownCapture}
                >
                    <div className="flex h-14 shrink-0 items-center gap-3 border-b border-border px-5">
                        <Search
                            className="size-4.5 shrink-0 text-subtle"
                            aria-hidden="true"
                        />
                        <Command.Input
                            value={search}
                            onValueChange={setSearch}
                            placeholder={
                                semanticMode
                                    ? t("palette.semanticPlaceholder")
                                    : t("palette.searchPlaceholder")
                            }
                            className="min-w-0 flex-1 bg-transparent text-base leading-5.5 text-strong outline-none placeholder:text-muted-foreground"
                        />
                        <button
                            type="button"
                            onClick={() => setSemanticMode((v) => !v)}
                            aria-pressed={semanticMode}
                            title={t("palette.semanticTooltip")}
                            className={cn(
                                "squircle inline-flex shrink-0 items-center gap-1 rounded-[var(--radius-small)] border px-2 py-1 text-xs font-medium transition-colors",
                                semanticMode
                                    ? "border-strong/30 bg-surface text-strong"
                                    : "border-border bg-transparent text-muted-foreground hover:text-strong",
                            )}
                        >
                            {semanticBusy ? (
                                <Loader2 className="size-3 animate-spin" />
                            ) : (
                                <Sparkles className="size-3" />
                            )}
                            {t("palette.semantic")}
                        </button>
                    </div>

                    <Command.List className="max-h-[min(60vh,560px)] overflow-y-auto px-2 pt-1 pb-2">
                        <Command.Empty>
                            {semanticBusy
                                ? semanticProgress?.status === "loading-model"
                                    ? `Loading local embeddings${typeof semanticProgress.progress === "number" && semanticProgress.progress > 0 ? ` (${semanticProgress.progress}%)` : ""}…`
                                    : semanticProgress?.completed &&
                                        semanticProgress?.total
                                      ? `Indexing transcripts (${semanticProgress.completed}/${semanticProgress.total})…`
                                      : "Searching semantically…"
                                : t("palette.noMatches")}
                            <div className="cmd-empty-hint">
                                {semanticMode
                                    ? t("palette.emptyHintSemantic")
                                    : t("palette.emptyHintDefault")}
                            </div>
                        </Command.Empty>

                        {semanticMode && semanticMatches.length > 0 ? (
                            <Command.Group
                                heading={t("palette.semanticMatches")}
                            >
                                {semanticMatches.map((match) => {
                                    const rec = recordingById.get(
                                        match.chunk.recordingId,
                                    );
                                    if (!rec) return null;
                                    return (
                                        <Command.Item
                                            key={match.chunk.id}
                                            value={`semantic:${match.chunk.id}`}
                                            onSelect={runAction(() =>
                                                onSelectRecording(rec),
                                            )}
                                            className="flex flex-col items-start gap-1 py-2"
                                        >
                                            <div className="flex w-full items-center justify-between gap-2">
                                                <span className="truncate font-medium text-strong">
                                                    {match.chunk.recordingTitle.replace(
                                                        /\.[^.]+$/,
                                                        "",
                                                    )}
                                                </span>
                                                <div className="flex shrink-0 items-center gap-1.5 text-xs tabular-nums text-muted-foreground">
                                                    {match.chunk.timestamp ? (
                                                        <span className="rounded bg-accent/70 px-1.5 py-0.5 font-mono text-strong">
                                                            {
                                                                match.chunk
                                                                    .timestamp
                                                            }
                                                        </span>
                                                    ) : null}
                                                    <span>
                                                        {Math.round(
                                                            match.score * 100,
                                                        )}
                                                        %
                                                    </span>
                                                </div>
                                            </div>
                                            <p className="line-clamp-2 text-xs text-subtle">
                                                {match.chunk.text}
                                            </p>
                                        </Command.Item>
                                    );
                                })}
                            </Command.Group>
                        ) : null}

                        <RecordingsGroup
                            recordings={visibleRecordings}
                            totalCount={matchingRecordings.length}
                            heading={
                                search.trim()
                                    ? t("palette.groupRecordings")
                                    : t("palette.groupRecent")
                            }
                            transcriptions={transcriptions}
                            currentRecording={currentRecording}
                            inFlightActions={inFlightActions}
                            dateTimeFormat={dateTimeFormat}
                            activeValue={activeValue}
                            onSelectRecording={onSelectRecording}
                            onTranscribeRecording={onTranscribeRecording}
                            runAction={runAction}
                        />

                        <ActionsGroup
                            onSync={onSync}
                            onRecord={onRecord}
                            onUpload={onUpload}
                            onOpenSettings={onOpenSettings}
                            onOpenShortcuts={onOpenShortcuts}
                            matches={matchesLabel}
                            runAction={runAction}
                        />

                        <LanguageGroup
                            currentLocale={locale}
                            onSetLocale={setLocale}
                            matches={matchesLabel}
                            runAction={runAction}
                        />

                        <ThemeGroup
                            currentTheme={currentTheme}
                            onSetTheme={onSetTheme}
                            matches={matchesLabel}
                            runAction={runAction}
                        />
                    </Command.List>

                    <PaletteFooter
                        showTranscribeHint={transcribeTargets.has(activeValue)}
                    />
                </Command>
            </DialogContent>
        </Dialog>
    );
}
