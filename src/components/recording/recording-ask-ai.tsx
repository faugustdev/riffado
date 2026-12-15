"use client";

import {
    ChevronDown,
    ChevronUp,
    Loader2,
    MessageSquare,
    RotateCcw,
    Send,
    Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useConfirm } from "@/components/confirm-dialog";
import { useI18n } from "@/components/i18n-provider";
import { providerDisplayName } from "@/components/recording/format";
import {
    type TranscribeOptions,
    TranscribePrompt,
} from "@/components/recording/recording-transcript";
import type {
    RecordingTranscript,
    SummaryProviderState,
} from "@/components/recording/types";
import { RichMarkdown } from "@/components/recordings/rich-content";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { getApiErrorMessage } from "@/lib/api-errors";
import {
    type AskMessage,
    fromStoredAskMessages,
    readAskEphemeralPreference,
    type StoredAskMessage,
    toStoredAskMessages,
    writeAskEphemeralPreference,
} from "@/lib/ask/history";
import {
    getIndexedChunkCount,
    type SemanticIndexProgress,
    searchRecordingLocally,
} from "@/lib/search/browser-semantic-index";
import type { SemanticMatch } from "@/lib/search/transcript-chunks";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

interface RecordingAskAiTabProps {
    recordingId: string;
    recordingTitle: string;
    transcript: RecordingTranscript | undefined;
    providerState: SummaryProviderState;
    onPlayFrom?: (seconds: number) => void;
    transcribe: TranscribeOptions;
}

type SaveState = "idle" | "saving" | "saved" | "error";

const STARTER_QUESTION_KEYS = [
    "ask.starter1",
    "ask.starter2",
    "ask.starter3",
] as const;

function indexProgressLabel(
    progress: SemanticIndexProgress,
    t: ReturnType<typeof useI18n>["t"],
): string {
    if (progress.status === "loading-model") {
        return typeof progress.progress === "number" && progress.progress > 0
            ? t("player.ask.loadingEmbeddingsPct", {
                  pct: progress.progress,
              })
            : t("player.ask.loadingEmbeddings");
    }
    if (progress.completed && progress.total) {
        return t("player.ask.indexingChunks", {
            completed: progress.completed,
            total: progress.total,
        });
    }
    return t("player.ask.searchingExcerpts");
}

/**
 * Per-recording Ask AI chat panel powered by local browser RAG (`runonweb/embed`)
 * and the user's configured AI provider, with clickable `[mm:ss]` audio citations.
 * The conversation is saved (encrypted) with the recording after every turn unless
 * the user switches the tab to ephemeral mode, which deletes the saved copy.
 */
export function RecordingAskAiTab({
    recordingId,
    recordingTitle,
    transcript,
    providerState,
    onPlayFrom,
    transcribe,
}: RecordingAskAiTabProps) {
    const { t } = useI18n();
    const confirm = useConfirm();
    const [messages, setMessages] = useState<AskMessage[]>([]);
    const [input, setInput] = useState("");
    const [useLocalRag, setUseLocalRag] = useState(true);
    const [asking, setAsking] = useState(false);
    const [indexProgress, setIndexProgress] =
        useState<SemanticIndexProgress | null>(null);
    const [expandedSourcesId, setExpandedSourcesId] = useState<string | null>(
        null,
    );
    const [indexedCount, setIndexedCount] = useState(() =>
        getIndexedChunkCount(recordingId),
    );
    const [ephemeral, setEphemeral] = useState(false);
    const [loadingHistory, setLoadingHistory] = useState(false);
    const [hasSavedCopy, setHasSavedCopy] = useState(false);
    const [saveState, setSaveState] = useState<SaveState>("idle");

    const messagesRef = useRef<AskMessage[]>([]);
    const saveChainRef = useRef<Promise<void>>(Promise.resolve());
    const loadSeqRef = useRef(0);
    const tRef = useRef(t);
    const titleRef = useRef(recordingTitle);

    useEffect(() => {
        tRef.current = t;
    }, [t]);

    useEffect(() => {
        titleRef.current = recordingTitle;
    }, [recordingTitle]);

    const replaceMessages = useCallback((next: AskMessage[]) => {
        messagesRef.current = next;
        setMessages(next);
    }, []);

    const appendMessage = useCallback(
        (message: AskMessage) => {
            replaceMessages([...messagesRef.current, message]);
        },
        [replaceMessages],
    );

    const fetchSavedHistory = useCallback(async (): Promise<{
        messages: StoredAskMessage[];
    }> => {
        const response = await fetch(
            `/api/recordings/${recordingId}/ask-history`,
        );
        if (!response.ok) {
            throw new Error(
                await getApiErrorMessage(
                    response,
                    tRef.current("ask.historyLoadFailed"),
                ),
            );
        }
        return (await response.json()) as { messages: StoredAskMessage[] };
    }, [recordingId]);

    const deleteSavedHistory = useCallback(async () => {
        await saveChainRef.current;
        const response = await fetch(
            `/api/recordings/${recordingId}/ask-history`,
            { method: "DELETE" },
        );
        if (!response.ok) {
            throw new Error(
                await getApiErrorMessage(
                    response,
                    tRef.current("ask.historyDeleteFailed"),
                ),
            );
        }
        setHasSavedCopy(false);
        setSaveState("idle");
    }, [recordingId]);

    const persistConversation = useCallback(
        (next: AskMessage[]) => {
            if (next.length === 0) {
                void deleteSavedHistory().catch((err: unknown) => {
                    toast.error(
                        err instanceof Error
                            ? err.message
                            : tRef.current("ask.historySaveFailed"),
                    );
                });
                return;
            }
            const payload = JSON.stringify({
                messages: toStoredAskMessages(next),
            });
            setSaveState("saving");
            const run = async () => {
                const response = await fetch(
                    `/api/recordings/${recordingId}/ask-history`,
                    {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: payload,
                    },
                );
                if (!response.ok) {
                    throw new Error(
                        await getApiErrorMessage(
                            response,
                            tRef.current("ask.historySaveFailed"),
                        ),
                    );
                }
                const data = (await response.json()) as {
                    messages: unknown[];
                };
                setHasSavedCopy(data.messages.length > 0);
                setSaveState("saved");
            };
            saveChainRef.current = saveChainRef.current
                .then(run, run)
                .catch((err: unknown) => {
                    setSaveState("error");
                    toast.error(
                        err instanceof Error
                            ? err.message
                            : tRef.current("ask.historySaveFailed"),
                    );
                });
        },
        [recordingId, deleteSavedHistory],
    );

    const usable = Boolean(transcript?.text) && providerState !== "missing";

    useEffect(() => {
        setMessages([]);
        messagesRef.current = [];
        setInput("");
        setExpandedSourcesId(null);
        setIndexedCount(getIndexedChunkCount(recordingId));
        setEphemeral(false);
        setHasSavedCopy(false);
        setSaveState("idle");
        setLoadingHistory(false);
    }, [recordingId]);

    useEffect(() => {
        if (!usable) return;
        const seq = ++loadSeqRef.current;
        const prefersEphemeral = readAskEphemeralPreference(recordingId);
        setEphemeral(prefersEphemeral);
        if (prefersEphemeral) return;

        let cancelled = false;
        setLoadingHistory(true);
        fetchSavedHistory()
            .then((data) => {
                if (cancelled || seq !== loadSeqRef.current) return;
                const restored = fromStoredAskMessages(
                    data.messages,
                    recordingId,
                    titleRef.current,
                );
                replaceMessages(restored);
                setHasSavedCopy(restored.length > 0);
            })
            .catch((err: unknown) => {
                if (cancelled) return;
                toast.error(
                    err instanceof Error
                        ? err.message
                        : tRef.current("ask.historyLoadFailed"),
                );
            })
            .finally(() => {
                if (!cancelled) setLoadingHistory(false);
            });
        return () => {
            cancelled = true;
        };
    }, [recordingId, usable, fetchSavedHistory, replaceMessages]);

    const handleToggleEphemeral = async (next: boolean) => {
        if (next) {
            const serverMayHaveCopy = hasSavedCopy || saveState === "saving";
            if (serverMayHaveCopy) {
                const confirmed = await confirm({
                    title: t("ask.ephemeralConfirm.title"),
                    description: t("ask.ephemeralConfirm.body"),
                    confirmLabel: t("ask.ephemeralConfirm.confirm"),
                    pendingLabel: t("ask.ephemeralConfirm.pending"),
                    destructive: true,
                    errorMessage: t("ask.historyDeleteFailed"),
                    onConfirm: deleteSavedHistory,
                });
                if (!confirmed) return;
            } else {
                await saveChainRef.current;
            }
            setEphemeral(true);
            writeAskEphemeralPreference(recordingId, true);
            setSaveState("idle");
            return;
        }

        setEphemeral(false);
        writeAskEphemeralPreference(recordingId, false);
        if (messagesRef.current.length > 0) {
            persistConversation(messagesRef.current);
            return;
        }
        try {
            const data = await fetchSavedHistory();
            const restored = fromStoredAskMessages(
                data.messages,
                recordingId,
                titleRef.current,
            );
            replaceMessages(restored);
            setHasSavedCopy(restored.length > 0);
        } catch (err) {
            toast.error(
                err instanceof Error ? err.message : t("ask.historyLoadFailed"),
            );
        }
    };

    const handleClear = async () => {
        if (!ephemeral) {
            const confirmed = await confirm({
                title: t("ask.clearConfirm.title"),
                description: t("ask.clearConfirm.body"),
                confirmLabel: t("ask.clear"),
                pendingLabel: t("ask.clearConfirm.pending"),
                destructive: true,
                errorMessage: t("ask.historyDeleteFailed"),
                onConfirm: deleteSavedHistory,
            });
            if (!confirmed) return;
        }
        replaceMessages([]);
        setExpandedSourcesId(null);
    };

    if (!transcript?.text) {
        return (
            <TranscribePrompt
                message={t("ask.needTranscript")}
                {...transcribe}
            />
        );
    }

    if (providerState === "missing") {
        return (
            <div className="flex flex-col items-start gap-4">
                <p className="text-transcript text-subtle">
                    {t("ask.needProvider")}
                </p>
                <Button variant="quiet" size="compact" asChild>
                    <Link href="/settings#ai">
                        {t("overview.openAiSettings")}
                    </Link>
                </Button>
            </div>
        );
    }

    const submitQuestion = async (rawQuestion: string) => {
        const question = rawQuestion.trim();
        if (!question || asking) return;

        const userMsg: AskMessage = {
            id: `u-${Date.now()}`,
            role: "user",
            content: question,
            createdAt: new Date().toISOString(),
        };
        const history = messagesRef.current.slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
        }));

        appendMessage(userMsg);
        setInput("");
        setAsking(true);

        try {
            let retrieved: SemanticMatch[] = [];
            if (useLocalRag) {
                try {
                    retrieved = await searchRecordingLocally(
                        {
                            recordingId,
                            recordingTitle,
                            text: transcript.text,
                            segments: transcript.segments,
                            speakerNames: transcript.speakerNames,
                        },
                        question,
                        {
                            topK: 8,
                            minScore: 0.05,
                            onProgress: (info) => setIndexProgress(info),
                        },
                    );
                    setIndexedCount(getIndexedChunkCount(recordingId));
                } catch {
                    // If local WASM embeddings fail in a restricted browser, fall
                    // back cleanly to server-side full transcript context.
                    retrieved = [];
                } finally {
                    setIndexProgress(null);
                }
            }

            const response = await fetch(`/api/recordings/${recordingId}/ask`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    question,
                    history,
                    ...(retrieved.length > 0
                        ? {
                              passages: retrieved.map((m) => ({
                                  timestamp: m.chunk.timestamp,
                                  speaker: m.chunk.speaker,
                                  text: m.chunk.text,
                              })),
                          }
                        : {}),
                }),
            });

            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        t("player.ask.answerFailed"),
                    ),
                );
            }

            const data = (await response.json()) as {
                answer: string;
                provider?: string;
                model?: string;
                usedRag?: boolean;
            };

            const assistantMsg: AskMessage = {
                id: `a-${Date.now()}`,
                role: "assistant",
                content: data.answer,
                sources: retrieved.length > 0 ? retrieved : undefined,
                provider: data.provider,
                model: data.model,
                usedRag: data.usedRag,
                createdAt: new Date().toISOString(),
            };
            appendMessage(assistantMsg);
            if (!ephemeral) {
                persistConversation(messagesRef.current);
            }
        } catch (err) {
            toast.error(
                err instanceof Error ? err.message : t("player.ask.askFailed"),
            );
            replaceMessages(
                messagesRef.current.filter((m) => m.id !== userMsg.id),
            );
            setInput(question);
        } finally {
            setAsking(false);
            setIndexProgress(null);
        }
    };

    const toggleDisabled = asking || loadingHistory;

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-3">
                    <button
                        type="button"
                        onClick={() => setUseLocalRag((v) => !v)}
                        disabled={asking}
                        className={cn(
                            "squircle inline-flex items-center gap-1.5 rounded-[var(--radius-control)] border px-2.5 py-1 text-xs font-medium transition-colors",
                            useLocalRag
                                ? "border-strong/25 bg-surface text-strong"
                                : "border-border bg-transparent text-muted-foreground hover:text-strong",
                        )}
                        title={t("player.ask.localRagTitle")}
                    >
                        <Sparkles className="size-3.5" />
                        {useLocalRag
                            ? indexedCount > 0
                                ? t("ask.localRagChunks", {
                                      count: indexedCount,
                                  })
                                : t("ask.localRagOn")
                            : t("ask.fullTranscript")}
                    </button>
                    <div
                        className={cn(
                            "inline-flex items-center gap-2 text-xs font-medium",
                            ephemeral ? "text-muted-foreground" : "text-strong",
                            toggleDisabled && "opacity-70",
                        )}
                        title={
                            ephemeral
                                ? t("ask.ephemeralTitle")
                                : t("ask.saveHistoryTitle")
                        }
                    >
                        <Switch
                            checked={!ephemeral}
                            disabled={toggleDisabled}
                            onCheckedChange={(checked) =>
                                void handleToggleEphemeral(!checked)
                            }
                            aria-label={t("ask.saveHistoryAria")}
                        />
                        <span>
                            {ephemeral
                                ? t("ask.ephemeral")
                                : t("ask.saveHistory")}
                        </span>
                        {saveState === "saving" ? (
                            <Loader2
                                className="size-3 animate-spin text-muted-foreground"
                                aria-label={t("ask.historySaving")}
                            />
                        ) : null}
                        {saveState === "error" ? (
                            <span className="text-destructive">
                                {t("ask.historyNotSaved")}
                            </span>
                        ) : null}
                    </div>
                </div>

                {messages.length > 0 ? (
                    <Button
                        type="button"
                        variant="quiet"
                        size="compact"
                        disabled={asking}
                        onClick={() => void handleClear()}
                    >
                        <RotateCcw className="size-3.5" />
                        {t("ask.clear")}
                    </Button>
                ) : null}
            </div>

            {loadingHistory ? (
                <div className="flex items-center gap-2 text-small text-muted-foreground">
                    <Loader2 className="size-3.5 animate-spin" />
                    <span>{t("ask.historyLoading")}</span>
                </div>
            ) : messages.length === 0 ? (
                <div className="squircle flex flex-col gap-3 rounded-[var(--radius-control)] border border-border bg-surface/40 p-4">
                    <div className="flex items-center gap-2 text-small font-medium text-strong">
                        <MessageSquare className="size-4 text-muted-foreground" />
                        <span>{t("ask.emptyTitle")}</span>
                    </div>
                    <p className="text-small text-muted-foreground">
                        {t("ask.emptySubtitle")}
                    </p>
                    <p className="text-xs text-subtle">
                        {ephemeral
                            ? t("ask.emptyEphemeralNote")
                            : t("ask.emptySaveNote")}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                        {STARTER_QUESTION_KEYS.map((key) => {
                            const q = t(key);
                            return (
                                <button
                                    key={key}
                                    type="button"
                                    disabled={asking}
                                    onClick={() => void submitQuestion(q)}
                                    className="squircle rounded-[var(--radius-control)] border border-border bg-background px-3 py-1.5 text-left text-small text-subtle transition-colors hover:border-strong/30 hover:text-strong disabled:opacity-50"
                                >
                                    {q}
                                </button>
                            );
                        })}
                    </div>
                </div>
            ) : (
                <div className="flex flex-col gap-3">
                    {messages.map((msg) => {
                        const isUser = msg.role === "user";
                        const sourcesOpen = expandedSourcesId === msg.id;
                        const facts = [
                            msg.provider
                                ? providerDisplayName(msg.provider)
                                : null,
                            msg.model,
                            msg.usedRag ? t("player.ask.localRagFact") : null,
                        ].filter(Boolean);

                        return (
                            <div
                                key={msg.id}
                                className={cn(
                                    "squircle flex flex-col gap-2 rounded-[var(--radius-control)] border px-4 py-3",
                                    isUser
                                        ? "ml-6 border-strong/15 bg-surface/80 text-strong"
                                        : "border-border bg-background/60",
                                )}
                            >
                                {isUser ? (
                                    <p className="text-transcript text-strong">
                                        {msg.content}
                                    </p>
                                ) : (
                                    <>
                                        <RichMarkdown
                                            content={msg.content}
                                            onPlayFrom={onPlayFrom}
                                            className="text-transcript text-foreground"
                                        />
                                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2 text-xs text-muted-foreground">
                                            <span>
                                                {facts.length > 0
                                                    ? facts.join(" · ")
                                                    : t("ask.aiAnswer")}
                                            </span>
                                            {msg.sources &&
                                            msg.sources.length > 0 ? (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setExpandedSourcesId(
                                                            sourcesOpen
                                                                ? null
                                                                : msg.id,
                                                        )
                                                    }
                                                    className="inline-flex items-center gap-1 font-medium text-subtle hover:text-strong"
                                                >
                                                    {t("ask.sources", {
                                                        count: msg.sources
                                                            .length,
                                                    })}
                                                    {sourcesOpen ? (
                                                        <ChevronUp className="size-3.5" />
                                                    ) : (
                                                        <ChevronDown className="size-3.5" />
                                                    )}
                                                </button>
                                            ) : null}
                                        </div>
                                        {sourcesOpen && msg.sources ? (
                                            <ul className="flex flex-col gap-2 pt-1">
                                                {msg.sources.map((match) => (
                                                    <li
                                                        key={match.chunk.id}
                                                        className="rounded-[var(--radius-small)] border border-border/70 bg-surface/60 px-3 py-2 text-xs"
                                                    >
                                                        <div className="mb-1 flex items-center justify-between gap-2">
                                                            {match.chunk
                                                                .timestamp &&
                                                            match.chunk
                                                                .startSeconds !==
                                                                null &&
                                                            onPlayFrom ? (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        onPlayFrom(
                                                                            match
                                                                                .chunk
                                                                                .startSeconds as number,
                                                                        )
                                                                    }
                                                                    className="rounded-[var(--radius-small)] bg-accent/70 px-1.5 py-0.5 font-mono font-medium tabular-nums text-strong hover:bg-accent"
                                                                >
                                                                    {
                                                                        match
                                                                            .chunk
                                                                            .timestamp
                                                                    }
                                                                </button>
                                                            ) : (
                                                                <span className="font-mono text-muted-foreground">
                                                                    {match.chunk
                                                                        .timestamp ??
                                                                        t(
                                                                            "player.ask.excerpt",
                                                                        )}
                                                                </span>
                                                            )}
                                                            <span className="tabular-nums text-muted-foreground">
                                                                {t(
                                                                    "ask.matchPct",
                                                                    {
                                                                        pct: Math.round(
                                                                            match.score *
                                                                                100,
                                                                        ),
                                                                    },
                                                                )}
                                                            </span>
                                                        </div>
                                                        <p className="line-clamp-3 text-subtle">
                                                            {match.chunk.text}
                                                        </p>
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : null}
                                    </>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {asking ? (
                <div className="flex items-center gap-2 text-small text-muted-foreground">
                    <Loader2 className="size-3.5 animate-spin" />
                    <span>
                        {indexProgress
                            ? indexProgressLabel(indexProgress, t)
                            : t("ask.thinking")}
                    </span>
                </div>
            ) : null}

            <form
                className="flex items-end gap-2"
                onSubmit={(e) => {
                    e.preventDefault();
                    void submitQuestion(input);
                }}
            >
                <textarea
                    rows={2}
                    value={input}
                    disabled={asking}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            void submitQuestion(input);
                        }
                    }}
                    placeholder={t("ask.placeholder")}
                    aria-label={t("ask.inputAria")}
                    className="squircle min-h-11 flex-1 resize-none rounded-[var(--radius-control)] border border-input bg-background px-3 py-2 text-small text-strong outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-60"
                />
                <Button
                    type="submit"
                    variant="ink"
                    size="compact"
                    disabled={asking || !input.trim()}
                    className="h-11 px-3.5"
                    aria-label={t("ask.sendAria")}
                >
                    {asking ? (
                        <Loader2 className="size-4 animate-spin" />
                    ) : (
                        <Send className="size-4" />
                    )}
                </Button>
            </form>
        </div>
    );
}
