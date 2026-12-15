"use client";

import { ArrowLeftRight, Languages, Loader2, X } from "lucide-react";
import { useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import {
    type BrowserTranslateProgress,
    canTranslatePairLocally,
    LOCAL_TRANSLATION_LANGUAGES,
    translationLanguageLabel,
} from "@/lib/transcription/browser-translator";
import { cn } from "@/lib/utils";

interface LocalTranslateBarProps {
    fromLang: string;
    toLang: string;
    onFromLangChange: (code: string) => void;
    onToLangChange: (code: string) => void;
    progress: BrowserTranslateProgress | null;
    hasTranslation: boolean;
    showingTranslated: boolean;
    translatedLabel?: string | null;
    onTranslate: () => void;
    onToggleView: (showTranslated: boolean) => void;
    onClearTranslation: () => void;
    className?: string;
}

type Translate = ReturnType<typeof useI18n>["t"];

function progressLabel(
    progress: BrowserTranslateProgress,
    t: Translate,
): string {
    if (progress.status === "loading-model") {
        return typeof progress.progress === "number" && progress.progress > 0
            ? t("localTranslate.loadingModelPct", { pct: progress.progress })
            : t("localTranslate.loadingModel");
    }
    if (
        progress.currentChunk &&
        progress.totalChunks &&
        progress.totalChunks > 1
    ) {
        return t("localTranslate.chunk", {
            current: progress.currentChunk,
            total: progress.totalChunks,
        });
    }
    return t("localTranslate.translating");
}

/**
 * Compact browser-side translation control powered by Firefox Translations
 * (Bergamot WASM via `runonweb/translate`). Stays collapsed as a single button
 * until opened, then shows language selectors and an Original / Translated toggle.
 */
export function LocalTranslateBar({
    fromLang,
    toLang,
    onFromLangChange,
    onToLangChange,
    progress,
    hasTranslation,
    showingTranslated,
    translatedLabel,
    onTranslate,
    onToggleView,
    onClearTranslation,
    className,
}: LocalTranslateBarProps) {
    const { t, locale } = useI18n();
    const [open, setOpen] = useState(false);
    const isBusy = progress !== null;
    const isExpanded = open || isBusy || hasTranslation;
    const pairValid = canTranslatePairLocally(fromLang, toLang);

    const handleSwap = () => {
        if (isBusy) return;
        const prevFrom = fromLang;
        onFromLangChange(toLang);
        onToLangChange(prevFrom);
    };

    if (!isExpanded) {
        return (
            <Button
                type="button"
                variant="quiet"
                size="compact"
                onClick={() => setOpen(true)}
                className={className}
                title={t("localTranslate.collapsedTooltip")}
            >
                <Languages className="size-3.5" />
                {t("localTranslate.collapsed")}
            </Button>
        );
    }

    return (
        <div
            className={cn(
                "squircle flex flex-wrap items-center gap-1.5 rounded-[var(--radius-control)] border border-border bg-surface/70 px-2.5 py-1.5 text-small",
                className,
            )}
        >
            <Languages
                aria-hidden="true"
                className="size-3.5 shrink-0 text-muted-foreground"
            />
            <select
                aria-label={t("localTranslate.sourceAria")}
                value={fromLang}
                disabled={isBusy}
                onChange={(e) => onFromLangChange(e.target.value)}
                className="h-7 rounded-[var(--radius-small)] border border-input bg-background px-1.5 text-small text-strong outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
                {LOCAL_TRANSLATION_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                        {translationLanguageLabel(lang.code, locale)}
                    </option>
                ))}
            </select>
            <button
                type="button"
                onClick={handleSwap}
                disabled={isBusy}
                aria-label={t("localTranslate.swapAria")}
                title={t("localTranslate.swapTitle")}
                className="inline-flex size-7 items-center justify-center rounded-[var(--radius-small)] text-muted-foreground transition-colors hover:bg-accent hover:text-strong disabled:opacity-50"
            >
                <ArrowLeftRight className="size-3.5" />
            </button>
            <select
                aria-label={t("localTranslate.targetAria")}
                value={toLang}
                disabled={isBusy}
                onChange={(e) => onToLangChange(e.target.value)}
                className="h-7 rounded-[var(--radius-small)] border border-input bg-background px-1.5 text-small text-strong outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
                {LOCAL_TRANSLATION_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                        {translationLanguageLabel(lang.code, locale)}
                    </option>
                ))}
            </select>

            <Button
                type="button"
                variant="ink"
                size="compact"
                disabled={isBusy || !pairValid}
                onClick={onTranslate}
                className="h-7 px-2.5 text-small"
            >
                {isBusy ? (
                    <>
                        <Loader2 className="size-3.5 animate-spin" />
                        {progressLabel(progress, t)}
                    </>
                ) : (
                    t("localTranslate.translate")
                )}
            </Button>

            {hasTranslation && !isBusy ? (
                <fieldset
                    aria-label={t("localTranslate.viewAria")}
                    className="m-0 inline-flex items-center rounded-[var(--radius-small)] border border-border bg-background p-0.5"
                >
                    <button
                        type="button"
                        onClick={() => onToggleView(false)}
                        className={cn(
                            "rounded-[calc(var(--radius-small)-2px)] px-2 py-0.5 text-xs font-medium transition-colors",
                            !showingTranslated
                                ? "bg-accent text-strong"
                                : "text-muted-foreground hover:text-strong",
                        )}
                    >
                        {t("localTranslate.original")}
                    </button>
                    <button
                        type="button"
                        onClick={() => onToggleView(true)}
                        className={cn(
                            "rounded-[calc(var(--radius-small)-2px)] px-2 py-0.5 text-xs font-medium transition-colors",
                            showingTranslated
                                ? "bg-accent text-strong"
                                : "text-muted-foreground hover:text-strong",
                        )}
                    >
                        {translatedLabel ||
                            translationLanguageLabel(toLang, locale)}
                    </button>
                </fieldset>
            ) : null}

            {!isBusy ? (
                <button
                    type="button"
                    onClick={() => {
                        onClearTranslation();
                        setOpen(false);
                    }}
                    aria-label={t("localTranslate.closeAria")}
                    className="ml-auto inline-flex size-6 items-center justify-center rounded-[var(--radius-small)] text-muted-foreground transition-colors hover:bg-accent hover:text-strong"
                >
                    <X className="size-3.5" />
                </button>
            ) : null}
        </div>
    );
}
