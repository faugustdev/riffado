"use client";

import { Check, ChevronDown, Plus, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { providerDisplayName } from "@/components/recording/format";
import { LocalTranslateBar } from "@/components/recording/local-translate-bar";
import { LocalTtsBar } from "@/components/recording/local-tts-bar";
import {
    type TranscribeOptions,
    TranscribePrompt,
} from "@/components/recording/recording-transcript";
import type { SummaryProviderState } from "@/components/recording/types";
import { RichMarkdown } from "@/components/recordings/rich-content";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StatusLine } from "@/components/ui/status-dot";
import type {
    SummaryData,
    SummaryError,
    SummaryLoadStatus,
    SummaryNote,
    SummaryPromptOption,
    SummaryStreamProgress,
} from "@/hooks/use-transcription-summary";
import { formatStreamStatusLabel } from "@/lib/summary/stream-events";
import { toast } from "@/lib/toast";
import {
    type BrowserTranslateProgress,
    detectDefaultTranslationPair,
    translateSummaryNoteInBrowser,
    translationLanguageLabel,
} from "@/lib/transcription/browser-translator";
import { cn } from "@/lib/utils";

interface Props {
    hasTranscript: boolean;
    summary: SummaryData | null;
    /** All generated notes stored for this recording (multi-tab support). */
    notes?: SummaryNote[];
    /** Currently active note's promptId. */
    activeNotePromptId?: string | null;
    /** Switch between stored note tabs. */
    onSelectNote?: (promptId: string) => void;
    /** Delete a single note tab. */
    onDeleteNote?: (target: { id?: string; promptId?: string }) => void;
    /** Available templates (built-in rich presets + user custom prompts). */
    promptOptions?: SummaryPromptOption[];
    /** Generate or regenerate a specific template without overwriting others. */
    onSummarizeWithPreset?: (presetId: string) => void;
    /** Seeks the player to `seconds` when clicking `[mm:ss]` chapter timestamps. */
    onPlayFrom?: (seconds: number) => void;
    /** Detected transcript language, used to pick the default local translation pair. */
    detectedLanguage?: string | null;
    /** Where loading the stored summary stands. */
    loadStatus: SummaryLoadStatus;
    /**
     * The recording's summary flag. While loading, only a recording
     * that has a summary gets the skeleton; others show their next step.
     */
    expectSummary: boolean;
    onRetryLoad: () => void;
    isSummarizing: boolean;
    streamProgress?: SummaryStreamProgress | null;
    error: SummaryError | null;
    providerState: SummaryProviderState;
    onSummarize: () => void;
    /** How to transcribe, for a recording without a transcript yet. */
    transcribe: TranscribeOptions;
}

interface TranslatedNoteState {
    noteKey: string;
    toLang: string;
    summary: string;
    keyPoints: string[];
    actionItems: string[];
}

/**
 * Overview tab: multi-note tabs per template, rich Markdown summary with
 * tables and clickable `[mm:ss]` timestamps, offline browser translation,
 * then key points and action items as numbered lists.
 */
export function RecordingOverviewTab({
    hasTranscript,
    summary,
    notes = [],
    activeNotePromptId,
    onSelectNote,
    onDeleteNote,
    promptOptions = [],
    onSummarizeWithPreset,
    onPlayFrom,
    detectedLanguage,
    loadStatus,
    expectSummary,
    onRetryLoad,
    isSummarizing,
    streamProgress = null,
    error,
    providerState,
    onSummarize,
    transcribe,
}: Props) {
    const { locale, t } = useI18n();
    const defaultPair = detectDefaultTranslationPair(detectedLanguage);
    const [fromLang, setFromLang] = useState(defaultPair.from);
    const [toLang, setToLang] = useState(defaultPair.to);
    const [translateProgress, setTranslateProgress] =
        useState<BrowserTranslateProgress | null>(null);
    const [translatedNote, setTranslatedNote] =
        useState<TranslatedNoteState | null>(null);
    const [showTranslated, setShowTranslated] = useState(false);

    useEffect(() => {
        const next = detectDefaultTranslationPair(detectedLanguage);
        setFromLang(next.from);
        setToLang(next.to);
    }, [detectedLanguage]);

    const currentNoteKey = summary?.summary
        ? `${activeNotePromptId ?? summary.promptId ?? "general"}:${summary.summary.length}:${summary.summary.slice(0, 32)}`
        : "";
    const activeTranslation =
        translatedNote && translatedNote.noteKey === currentNoteKey
            ? translatedNote
            : null;
    const isShowingTranslation = Boolean(activeTranslation && showTranslated);

    const handleTranslateNote = async () => {
        if (!summary?.summary || translateProgress) return;
        setTranslateProgress({ status: "loading-model", progress: 0 });
        try {
            const result = await translateSummaryNoteInBrowser({
                summary: summary.summary,
                keyPoints: summary.keyPoints ?? [],
                actionItems: summary.actionItems ?? [],
                from: fromLang,
                to: toLang,
                onProgress: (info) => setTranslateProgress(info),
            });
            setTranslatedNote({
                noteKey: currentNoteKey,
                toLang,
                ...result,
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

    if (isSummarizing && notes.length === 0) {
        return (
            <div className="flex flex-col gap-3.5">
                <StatusLine tone="working" className="text-ui text-subtle">
                    {formatStreamStatusLabel(streamProgress, "summary", locale)}
                </StatusLine>
                {streamProgress?.preview ? (
                    <RichMarkdown
                        content={streamProgress.preview}
                        onPlayFrom={onPlayFrom}
                        className="text-transcript text-foreground/90 sm:text-lead"
                    />
                ) : null}
            </div>
        );
    }

    if (summary?.summary) {
        const existingPromptIds = new Set(notes.map((n) => n.promptId));
        const activePrompt = activeNotePromptId ?? summary.promptId ?? null;
        const displayedSummary = isShowingTranslation
            ? (activeTranslation?.summary ?? summary.summary)
            : summary.summary;
        const displayedKeyPoints = isShowingTranslation
            ? (activeTranslation?.keyPoints ?? summary.keyPoints)
            : summary.keyPoints;
        const displayedActionItems = isShowingTranslation
            ? (activeTranslation?.actionItems ?? summary.actionItems)
            : summary.actionItems;
        const facts = [
            summary.provider ? providerDisplayName(summary.provider) : null,
            summary.model,
        ].filter(Boolean);
        const canAddNote =
            hasTranscript &&
            providerState !== "missing" &&
            promptOptions.length > 0 &&
            Boolean(onSummarizeWithPreset);

        return (
            <div className="flex flex-col gap-4">
                {notes.length > 0 || canAddNote ? (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div
                            role="tablist"
                            aria-label={t("overview.notesAria")}
                            className="flex flex-wrap items-center gap-1.5"
                        >
                            {notes.map((note) => {
                                const isSelected =
                                    note.promptId === activePrompt ||
                                    (!activePrompt &&
                                        note.promptId === notes[0]?.promptId);
                                return (
                                    <div
                                        key={note.promptId}
                                        className={cn(
                                            "squircle inline-flex items-center rounded-[var(--radius-control)] border text-small transition-colors",
                                            isSelected
                                                ? "border-strong/30 bg-surface text-strong shadow-xs"
                                                : "border-border/60 bg-transparent text-subtle hover:border-border hover:bg-surface/60 hover:text-strong",
                                        )}
                                    >
                                        <button
                                            type="button"
                                            role="tab"
                                            aria-selected={isSelected}
                                            onClick={() =>
                                                onSelectNote?.(note.promptId)
                                            }
                                            className="px-2.5 py-1 font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                                        >
                                            {note.title}
                                        </button>
                                        {onDeleteNote && notes.length > 1 ? (
                                            <button
                                                type="button"
                                                aria-label={t(
                                                    "player.overview.deleteNoteAria",
                                                    { name: note.title },
                                                )}
                                                title={t(
                                                    "player.overview.deleteNoteTitle",
                                                    { name: note.title },
                                                )}
                                                onClick={() =>
                                                    onDeleteNote({
                                                        id: note.id,
                                                        promptId: note.promptId,
                                                    })
                                                }
                                                className="mr-1 inline-flex size-5 items-center justify-center rounded-[var(--radius-small)] text-muted-foreground transition-colors hover:bg-accent hover:text-strong"
                                            >
                                                <X className="size-3" />
                                            </button>
                                        ) : null}
                                    </div>
                                );
                            })}

                            {canAddNote ? (
                                <TemplatePickerMenu
                                    promptOptions={promptOptions}
                                    existingPromptIds={existingPromptIds}
                                    disabled={isSummarizing}
                                    onSelect={(id) =>
                                        onSummarizeWithPreset?.(id)
                                    }
                                    label={t("overview.addNote")}
                                    icon="plus"
                                />
                            ) : null}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                            <LocalTtsBar
                                summary={displayedSummary}
                                keyPoints={displayedKeyPoints}
                                actionItems={displayedActionItems}
                                languageHint={
                                    isShowingTranslation && activeTranslation
                                        ? activeTranslation.toLang
                                        : detectedLanguage
                                }
                                filenameHint={summary.title || "audio-overview"}
                            />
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
                                onTranslate={() => void handleTranslateNote()}
                                onToggleView={setShowTranslated}
                                onClearTranslation={() => {
                                    setTranslatedNote(null);
                                    setShowTranslated(false);
                                }}
                            />
                        </div>
                    </div>
                ) : null}

                {isSummarizing ? (
                    <div className="flex flex-col gap-2.5">
                        <StatusLine
                            tone="working"
                            className="text-ui text-subtle"
                        >
                            {formatStreamStatusLabel(
                                streamProgress,
                                "summary",
                                locale,
                            )}
                        </StatusLine>
                        {streamProgress?.preview ? (
                            <div className="squircle rounded-[var(--radius-control)] border border-border/80 bg-surface/50 p-3.5">
                                <RichMarkdown
                                    content={streamProgress.preview}
                                    onPlayFrom={onPlayFrom}
                                    className="text-small text-foreground/90"
                                />
                            </div>
                        ) : null}
                    </div>
                ) : null}

                <div className="flex flex-col gap-3.5">
                    <RichMarkdown
                        content={displayedSummary}
                        onPlayFrom={onPlayFrom}
                        className="text-transcript text-foreground sm:text-lead"
                    />
                    <SummaryList
                        title={t("overview.keyPoints")}
                        items={displayedKeyPoints}
                    />
                    <SummaryList
                        title={t("overview.actionItems")}
                        items={displayedActionItems}
                    />
                    {facts.length > 0 ? (
                        <p className="pt-3.5 text-small text-muted-foreground">
                            {t("overview.summarizedWith", {
                                facts: facts.join(" · "),
                            })}
                            {isShowingTranslation && activeTranslation
                                ? ` · ${t("overview.translatedLocally", {
                                      lang: translationLanguageLabel(
                                          activeTranslation.toLang,
                                          locale,
                                      ),
                                  })}`
                                : ""}
                        </p>
                    ) : null}
                </div>
            </div>
        );
    }

    if (!hasTranscript) {
        return (
            <TranscribePrompt
                message={t("overview.needTranscript")}
                {...transcribe}
            />
        );
    }

    if (!error && loadStatus === "loading" && expectSummary) {
        return <SummarySkeleton />;
    }

    if (!error && loadStatus === "failed") {
        return (
            <div className="flex flex-col items-start gap-4">
                <p className="text-transcript text-subtle">
                    {t("overview.loadFailed")}
                </p>
                <Button variant="quiet" size="compact" onClick={onRetryLoad}>
                    {t("overview.retry")}
                </Button>
            </div>
        );
    }

    const missingProvider =
        error?.code === "AI_PROVIDER_NOT_CONFIGURED" ||
        (!error && providerState === "missing");
    if (missingProvider) {
        return (
            <div className="flex flex-col items-start gap-4">
                <p className="text-transcript text-subtle">
                    {t("overview.needProvider")}
                </p>
                <Button variant="quiet" size="compact" asChild>
                    <Link href="/settings#ai">
                        {t("overview.openAiSettings")}
                    </Link>
                </Button>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex flex-col items-start gap-4">
                <p className="text-transcript text-subtle">
                    {t("overview.summarizeFailed", { message: error.message })}
                </p>
                <Button variant="quiet" size="compact" onClick={onSummarize}>
                    {t("overview.tryAgain")}
                </Button>
            </div>
        );
    }

    return (
        <div className="flex flex-col items-start gap-4">
            <p className="text-transcript text-subtle">
                {t("overview.noSummary")}
            </p>
            <div className="flex flex-wrap items-center gap-2">
                <Button variant="quiet" size="compact" onClick={onSummarize}>
                    {t("overview.summarize")}
                </Button>
                {promptOptions.length > 0 && onSummarizeWithPreset ? (
                    <TemplatePickerMenu
                        promptOptions={promptOptions}
                        existingPromptIds={new Set()}
                        disabled={isSummarizing}
                        onSelect={onSummarizeWithPreset}
                        label={t("overview.chooseTemplate")}
                        icon="chevron"
                    />
                ) : null}
            </div>
        </div>
    );
}

function TemplatePickerMenu({
    promptOptions,
    existingPromptIds,
    disabled,
    onSelect,
    label,
    icon,
}: {
    promptOptions: SummaryPromptOption[];
    existingPromptIds: ReadonlySet<string>;
    disabled: boolean;
    onSelect: (presetId: string) => void;
    label: string;
    icon: "plus" | "chevron";
}) {
    const { t } = useI18n();
    const presets = promptOptions.filter((p) => p.isPreset);
    const customs = promptOptions.filter((p) => !p.isPreset);

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    type="button"
                    variant="quiet"
                    size="compact"
                    disabled={disabled}
                >
                    {icon === "plus" ? <Plus className="size-3.5" /> : null}
                    {label}
                    {icon === "chevron" ? (
                        <ChevronDown className="size-3.5" />
                    ) : null}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-60">
                <DropdownMenuLabel>{t("overview.templates")}</DropdownMenuLabel>
                {presets.map((option) => (
                    <DropdownMenuItem
                        key={option.id}
                        onSelect={() => onSelect(option.id)}
                        className="flex items-center justify-between gap-2"
                    >
                        <span className="truncate">{option.name}</span>
                        {existingPromptIds.has(option.id) ? (
                            <Check
                                aria-label={t("player.overview.generatedAria")}
                                className="size-3.5 shrink-0 text-muted-foreground"
                            />
                        ) : null}
                    </DropdownMenuItem>
                ))}
                {customs.length > 0 ? (
                    <>
                        <DropdownMenuSeparator />
                        <DropdownMenuLabel>
                            {t("overview.customPrompts")}
                        </DropdownMenuLabel>
                        {customs.map((option) => (
                            <DropdownMenuItem
                                key={option.id}
                                onSelect={() => onSelect(option.id)}
                                className="flex items-center justify-between gap-2"
                            >
                                <span className="truncate">{option.name}</span>
                                {existingPromptIds.has(option.id) ? (
                                    <Check
                                        aria-label={t(
                                            "player.overview.generatedAria",
                                        )}
                                        className="size-3.5 shrink-0 text-muted-foreground"
                                    />
                                ) : null}
                            </DropdownMenuItem>
                        ))}
                    </>
                ) : null}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

const SKELETON_LINES = ["w-full", "w-full", "w-11/12", "w-3/5"] as const;
const SKELETON_ITEMS = ["w-4/5", "w-2/3"] as const;
const SKELETON_BAR =
    "h-3 animate-pulse rounded-full bg-accent motion-reduce:animate-none";

/**
 * Placeholder in the shape of a loaded summary (a paragraph, then a
 * list), so the summary takes its space without pushing anything.
 */
function SummarySkeleton() {
    const { t } = useI18n();
    return (
        <output
            aria-label={t("player.overview.loadingAria")}
            className="flex flex-col gap-3.5"
        >
            <div className="text-transcript sm:text-lead">
                {SKELETON_LINES.map((width, i) => (
                    <div
                        // biome-ignore lint/suspicious/noArrayIndexKey: fixed placeholder lines
                        key={i}
                        className="flex h-[1lh] items-center"
                    >
                        <div className={`${SKELETON_BAR} ${width}`} />
                    </div>
                ))}
            </div>
            <div className="flex flex-col pt-3.5">
                <div className="flex h-4.75 items-center mb-1.5">
                    <div className={`${SKELETON_BAR} w-20`} />
                </div>
                {SKELETON_ITEMS.map((width) => (
                    <div
                        key={width}
                        className="flex h-6 box-content items-center border-t border-border py-3.5 sm:py-4.5"
                    >
                        <div className={`${SKELETON_BAR} ${width}`} />
                    </div>
                ))}
            </div>
        </output>
    );
}

function SummaryList({
    title,
    items,
}: {
    title: string;
    items: string[] | null;
}) {
    if (!items || items.length === 0) return null;
    return (
        <section className="flex flex-col pt-3.5">
            <h2 className="pb-1.5 text-small font-medium text-muted-foreground">
                {title}
            </h2>
            <ol>
                {items.map((item, i) => (
                    <li
                        // biome-ignore lint/suspicious/noArrayIndexKey: items come from one summary and are never reordered
                        key={i}
                        className="flex gap-3.5 border-t border-border py-3.5 sm:gap-5 sm:py-4.5"
                    >
                        <span
                            aria-hidden="true"
                            className="w-6.5 shrink-0 text-base font-medium tabular-nums text-strong sm:w-7"
                        >
                            {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="min-w-0 flex-1 text-base text-strong">
                            {item}
                        </span>
                    </li>
                ))}
            </ol>
        </section>
    );
}
