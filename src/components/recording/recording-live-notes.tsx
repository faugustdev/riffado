"use client";

import {
    Bookmark,
    ChevronDown,
    ChevronUp,
    ImagePlus,
    Loader2,
    Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api-errors";
import {
    type BrowserOcrProgress,
    extractSlideTextInBrowser,
} from "@/lib/ocr/browser-ocr";
import type {
    RecordingHighlight,
    RecordingSlideCapture,
} from "@/lib/ocr/live-context";
import { toast } from "@/lib/toast";
import { formatSegmentTimestamp } from "@/lib/transcription/segments";

interface RecordingLiveNotesProps {
    recordingId: string;
    currentTime: number;
    onPlayFrom?: (seconds: number) => void;
}

/**
 * Displays and edits timestamped highlights + local PP-OCRv6 slide captures
 * attached to a recording. Saved entries automatically enrich AI summaries and Ask AI.
 */
export function RecordingLiveNotes({
    recordingId,
    currentTime,
    onPlayFrom,
}: RecordingLiveNotesProps) {
    const { t } = useI18n();
    const [highlights, setHighlights] = useState<RecordingHighlight[]>([]);
    const [slides, setSlides] = useState<RecordingSlideCapture[]>([]);
    const [expanded, setExpanded] = useState(false);
    const [draft, setDraft] = useState("");
    const [saving, setSaving] = useState(false);
    const [ocrProgress, setOcrProgress] = useState<BrowserOcrProgress | null>(
        null,
    );
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const mutatedRef = useRef(false);

    useEffect(() => {
        let cancelled = false;
        mutatedRef.current = false;
        setHighlights([]);
        setSlides([]);
        setExpanded(false);

        fetch(`/api/recordings/${recordingId}/notes`)
            .then((res) => (res.ok ? res.json() : null))
            .then(
                (
                    data: {
                        highlights?: RecordingHighlight[];
                        slides?: RecordingSlideCapture[];
                    } | null,
                ) => {
                    if (cancelled || mutatedRef.current || !data) return;
                    const nextH = data.highlights ?? [];
                    const nextS = data.slides ?? [];
                    setHighlights(nextH);
                    setSlides(nextS);
                    if (nextH.length > 0 || nextS.length > 0) {
                        setExpanded(true);
                    }
                },
            )
            .catch(() => {});

        return () => {
            cancelled = true;
        };
    }, [recordingId]);

    const persist = async (
        nextHighlights: RecordingHighlight[],
        nextSlides: RecordingSlideCapture[],
    ) => {
        mutatedRef.current = true;
        setSaving(true);
        try {
            const response = await fetch(
                `/api/recordings/${recordingId}/notes`,
                {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        highlights: nextHighlights,
                        slides: nextSlides,
                    }),
                },
            );
            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        t("player.liveNotes.saveFailed"),
                    ),
                );
            }
            const data = (await response.json()) as {
                highlights: RecordingHighlight[];
                slides: RecordingSlideCapture[];
            };
            setHighlights(data.highlights);
            setSlides(data.slides);
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : t("player.liveNotes.saveFailed"),
            );
        } finally {
            setSaving(false);
        }
    };

    const handleAddHighlight = async () => {
        const text = draft.trim();
        if (!text || saving) return;
        const next: RecordingHighlight[] = [
            ...highlights,
            {
                id: `h-${Date.now()}`,
                timestampSeconds: Math.max(0, Math.round(currentTime)),
                text,
                createdAt: new Date().toISOString(),
            },
        ];
        setDraft("");
        await persist(next, slides);
    };

    const handleSlideOcr = async (file: File | null | undefined) => {
        if (!file || ocrProgress) return;
        setOcrProgress({ status: "loading-model", progress: 0 });
        try {
            const extracted = await extractSlideTextInBrowser(file, {
                size: "small",
                onProgress: (info) => setOcrProgress(info),
            });
            if (!extracted.text.trim()) {
                toast.warning(t("dashboard.recorder.noReadableText"));
                return;
            }
            const label =
                file.name.replace(/\.[^.]+$/, "").trim() ||
                `Slide ${slides.length + 1}`;
            const nextSlides: RecordingSlideCapture[] = [
                ...slides,
                {
                    id: `s-${Date.now()}`,
                    timestampSeconds: Math.max(0, Math.round(currentTime)),
                    label,
                    ocrText: extracted.text.trim(),
                    confidence: extracted.confidence,
                    createdAt: new Date().toISOString(),
                },
            ];
            await persist(highlights, nextSlides);
            setExpanded(true);
            toast.success(
                t("player.liveNotes.slideOcrSaved", {
                    count: extracted.lineCount,
                }),
            );
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : t("dashboard.recorder.ocrFailed"),
            );
        } finally {
            setOcrProgress(null);
        }
    };

    const totalCount = highlights.length + slides.length;

    return (
        <section className="squircle rounded-[var(--radius-control)] border border-border/80 bg-surface/40 px-3.5 py-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                    type="button"
                    onClick={() => setExpanded((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-small font-medium text-strong outline-none hover:underline"
                >
                    <Bookmark className="size-3.5 text-muted-foreground" />
                    <span>
                        {t("liveNotes.title")}
                        {totalCount > 0 ? ` (${totalCount})` : ""}
                    </span>
                    {expanded ? (
                        <ChevronUp className="size-3.5 text-muted-foreground" />
                    ) : (
                        <ChevronDown className="size-3.5 text-muted-foreground" />
                    )}
                </button>

                <div className="flex items-center gap-1.5">
                    <Button
                        type="button"
                        variant="quiet"
                        size="compact"
                        disabled={ocrProgress !== null || saving}
                        onClick={() => fileInputRef.current?.click()}
                        title={t("player.liveNotes.addSlideTitle")}
                    >
                        {ocrProgress ? (
                            <>
                                <Loader2 className="size-3.5 animate-spin" />
                                {ocrProgress.status === "loading-model" &&
                                typeof ocrProgress.progress === "number" &&
                                ocrProgress.progress > 0
                                    ? `OCR (${ocrProgress.progress}%)…`
                                    : t("liveNotes.readingSlide")}
                            </>
                        ) : (
                            <>
                                <ImagePlus className="size-3.5" />
                                {t("liveNotes.addSlide")}
                            </>
                        )}
                    </Button>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                            const f = e.target.files?.[0];
                            e.target.value = "";
                            void handleSlideOcr(f);
                        }}
                    />
                </div>
            </div>

            {expanded ? (
                <div className="mt-3 flex flex-col gap-2.5 border-t border-border/70 pt-3">
                    <form
                        className="flex gap-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            void handleAddHighlight();
                        }}
                    >
                        <input
                            type="text"
                            value={draft}
                            disabled={saving}
                            onChange={(e) => setDraft(e.target.value)}
                            placeholder={t("liveNotes.placeholder", {
                                time: formatSegmentTimestamp(
                                    Math.round(currentTime),
                                ),
                            })}
                            aria-label={t("liveNotes.inputAria")}
                            className="h-8 flex-1 rounded-[var(--radius-small)] border border-input bg-background px-2.5 text-xs text-strong outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
                        />
                        <Button
                            type="submit"
                            variant="quiet"
                            size="compact"
                            disabled={saving || !draft.trim()}
                            className="h-8 text-xs"
                        >
                            {t("liveNotes.add")}
                        </Button>
                    </form>

                    {highlights.map((h) => (
                        <div
                            key={h.id}
                            className="flex items-start justify-between gap-2 rounded-[var(--radius-small)] border border-border/70 bg-background/70 px-2.5 py-1.5 text-xs"
                        >
                            <div className="min-w-0 flex-1">
                                <button
                                    type="button"
                                    onClick={() =>
                                        onPlayFrom?.(h.timestampSeconds)
                                    }
                                    className="mr-2 rounded bg-accent/70 px-1.5 py-0.5 font-mono font-medium text-strong hover:bg-accent"
                                >
                                    {formatSegmentTimestamp(h.timestampSeconds)}
                                </button>
                                <span className="text-foreground">
                                    {h.text}
                                </span>
                            </div>
                            <button
                                type="button"
                                aria-label={t(
                                    "player.liveNotes.deleteHighlightAria",
                                )}
                                disabled={saving}
                                onClick={() =>
                                    void persist(
                                        highlights.filter((x) => x.id !== h.id),
                                        slides,
                                    )
                                }
                                className="text-muted-foreground hover:text-strong"
                            >
                                <Trash2 className="size-3.5" />
                            </button>
                        </div>
                    ))}

                    {slides.map((s) => (
                        <div
                            key={s.id}
                            className="flex items-start justify-between gap-2 rounded-[var(--radius-small)] border border-border/70 bg-background/70 px-2.5 py-2 text-xs"
                        >
                            <div className="min-w-0 flex-1">
                                <div className="mb-1 flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            onPlayFrom?.(s.timestampSeconds)
                                        }
                                        className="rounded bg-accent/70 px-1.5 py-0.5 font-mono font-medium text-strong hover:bg-accent"
                                    >
                                        {formatSegmentTimestamp(
                                            s.timestampSeconds,
                                        )}
                                    </button>
                                    <span className="font-medium text-strong">
                                        {s.label} (OCR)
                                    </span>
                                </div>
                                <p className="whitespace-pre-wrap text-subtle">
                                    {s.ocrText}
                                </p>
                            </div>
                            <button
                                type="button"
                                aria-label={t(
                                    "player.liveNotes.deleteSlideAria",
                                )}
                                disabled={saving}
                                onClick={() =>
                                    void persist(
                                        highlights,
                                        slides.filter((x) => x.id !== s.id),
                                    )
                                }
                                className="text-muted-foreground hover:text-strong"
                            >
                                <Trash2 className="size-3.5" />
                            </button>
                        </div>
                    ))}

                    {totalCount > 0 ? (
                        <p className="text-[11px] text-muted-foreground">
                            {t("liveNotes.hint")}
                        </p>
                    ) : null}
                </div>
            ) : null}
        </section>
    );
}
