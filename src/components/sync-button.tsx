"use client";

import { formatDistanceToNow } from "date-fns";
import { es as esDateLocale } from "date-fns/locale";
import { AlertCircle, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { useSettledSpin } from "@/hooks/use-settled-spin";
import type { UiLocale } from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";

type Translate = ReturnType<typeof useI18n>["t"];

/**
 * Compact relative-time string for the sync button label.
 *
 * `date-fns` defaults ("less than a minute", "about 1 hour") balloon
 * the button width past what we want in the header. This formatter
 * is intentionally terse: "just now" / "2m ago" / "3h ago" / "5d
 * ago". Loses some precision in exchange for a button that doesn't
 * dominate the toolbar.
 */
function compactAgo(from: Date, t: Translate): string {
    // Guard against `new Date(invalid)` reaching us — `getTime()` would
    // return NaN and every downstream branch would render "NaN m ago".
    const ts = from.getTime();
    if (!Number.isFinite(ts)) return "";
    const diffMs = Date.now() - ts;
    if (diffMs < 0) return t("dashboard.sync.justNow");
    const sec = Math.floor(diffMs / 1000);
    // Everything under a minute reads as "just now" — otherwise the
    // 45–59 s window renders "0m ago" because `min = floor(sec/60)`.
    if (sec < 60) return t("dashboard.sync.justNow");
    const min = Math.floor(sec / 60);
    if (min < 60) return t("dashboard.sync.compactMinutes", { count: min });
    const hr = Math.floor(min / 60);
    if (hr < 24) return t("dashboard.sync.compactHours", { count: hr });
    const day = Math.floor(hr / 24);
    if (day < 7) return t("dashboard.sync.compactDays", { count: day });
    const wk = Math.floor(day / 7);
    return t("dashboard.sync.compactWeeks", { count: wk });
}

/** How long ago a sync happened, for sync status copy: "4 min ago", "2 hours ago". */
function syncedAgo(date: Date, now: number, t: Translate): string {
    const ts = date.getTime();
    if (!Number.isFinite(ts)) return "";
    const minutes = Math.floor((now - ts) / 60_000);
    if (minutes < 1) return t("dashboard.sync.justNow");
    if (minutes < 60) return t("dashboard.sync.minutesAgo", { count: minutes });
    const hours = Math.floor(minutes / 60);
    if (hours < 24) {
        return t(
            hours === 1 ? "dashboard.sync.hourAgo" : "dashboard.sync.hoursAgo",
            { count: hours },
        );
    }
    const days = Math.floor(hours / 24);
    return t(days === 1 ? "dashboard.sync.dayAgo" : "dashboard.sync.daysAgo", {
        count: days,
    });
}

/**
 * Status-aware sync action.
 *
 * Replaces what used to be a stacked status block ("Synced 2m ago / Next
 * sync in 3m") sitting next to a separate "Sync now" button. One
 * affordance is friendlier: the button itself communicates state, and
 * clicking it is the only action available anyway. The tooltip carries
 * the secondary detail (next auto-sync ETA, error message) for users who
 * want it.
 *
 * State map:
 *   syncing     -> icon spins, label "Syncing...", disabled
 *   failed      -> AlertCircle, label "Retry sync", destructive tone, clickable
 *   has last    -> RefreshCw, label "Synced <relative>", normal tone
 *   never       -> RefreshCw, label "Sync now", normal tone
 *
 * The label collapses to icon-only below `sm` (same breakpoint the
 * old Sync button used) so the header still fits on a phone.
 */
interface SyncButtonProps {
    lastSyncTime: Date | null;
    nextSyncTime: Date | null;
    isAutoSyncing: boolean;
    lastSyncResult: {
        success: boolean;
        newRecordings?: number;
        error?: string;
    } | null;
    onSync: () => void;
    className?: string;
}

export function SyncButton({
    lastSyncTime,
    nextSyncTime,
    isAutoSyncing,
    lastSyncResult,
    onSync,
    className,
}: SyncButtonProps) {
    const { t, locale } = useI18n();
    const failed = !isAutoSyncing && lastSyncResult?.success === false;
    const spin = useSettledSpin(isAutoSyncing);

    const label = (() => {
        if (isAutoSyncing) return t("dashboard.sync.buttonSyncing");
        if (failed) return t("library.retrySync");
        if (lastSyncTime) {
            try {
                return t("dashboard.sync.synced", {
                    ago: compactAgo(lastSyncTime, t),
                });
            } catch {
                return t("dashboard.sync.syncedRecently");
            }
        }
        return t("library.syncNow");
    })();

    // Tooltip: secondary context for users who hover. We pack what the
    // old stacked layout showed below the primary line (next sync ETA,
    // last-error message) into a single `title=` string so we don't
    // need a tooltip primitive just for this.
    const title = syncTooltip(
        {
            isAutoSyncing,
            failed,
            error: lastSyncResult?.error,
            nextSyncTime,
        },
        t,
        locale,
    );

    const ariaLabel = isAutoSyncing
        ? t("dashboard.sync.syncingAria")
        : failed
          ? t("library.retrySync")
          : t("library.syncNow");

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <Button
                    type="button"
                    onClick={onSync}
                    disabled={isAutoSyncing}
                    variant="outline"
                    size="sm"
                    className={cn(
                        "h-9",
                        // Subtle destructive accent on failure: keeps
                        // the outline shape (so the header doesn't get
                        // a loud filled red button) but tints the
                        // border + text.
                        failed &&
                            "border-destructive/40 text-destructive hover:bg-destructive/10",
                        className,
                    )}
                    aria-label={ariaLabel}
                >
                    {failed ? (
                        <AlertCircle
                            className="size-4 sm:mr-2"
                            aria-hidden="true"
                        />
                    ) : (
                        <RefreshCw
                            ref={spin.ref}
                            className={cn(
                                "size-4 sm:mr-2",
                                spin.spinning &&
                                    "animate-spin motion-reduce:animate-pulse",
                            )}
                            aria-hidden="true"
                        />
                    )}
                    <span className="hidden sm:inline">{label}</span>
                </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">{title}</TooltipContent>
        </Tooltip>
    );
}

function syncTooltip(
    {
        isAutoSyncing,
        failed,
        error,
        nextSyncTime,
    }: {
        isAutoSyncing: boolean;
        failed: boolean;
        error: string | undefined;
        nextSyncTime: Date | null;
    },
    t: Translate,
    locale: UiLocale,
): string {
    const parts: string[] = [];
    if (failed && error) {
        parts.push(error);
    }
    if (!isAutoSyncing && nextSyncTime) {
        try {
            const diff = nextSyncTime.getTime() - Date.now();
            if (diff < 60000) {
                parts.push(t("dashboard.sync.nextSoon"));
            } else {
                const options = locale === "es" ? { locale: esDateLocale } : {};
                parts.push(
                    t("dashboard.sync.nextIn", {
                        when: formatDistanceToNow(nextSyncTime, {
                            addSuffix: true,
                            ...options,
                        }),
                    }),
                );
            }
        } catch {
            // Ignore - we just won't include the next-sync line.
        }
    }
    parts.push(
        isAutoSyncing
            ? t("dashboard.sync.inProgress")
            : t("dashboard.sync.clickToSync"),
    );
    return parts.join(" \u00b7 ");
}

function useMinuteClock(): number | null {
    const [now, setNow] = useState<number | null>(null);
    useEffect(() => {
        setNow(Date.now());
        const timer = window.setInterval(() => setNow(Date.now()), 60_000);
        return () => window.clearInterval(timer);
    }, []);
    return now;
}

interface SyncStatusProps extends SyncButtonProps {
    /**
     * True while Plaud has signed the user out. The status then reads
     * "Last synced ..." from `lastSuccessfulSyncTime` and the sync button
     * is hidden, since a sync can't succeed until the user reconnects.
     */
    needsReconnect: boolean;
    /** Last sync the server recorded as successful, if known. */
    lastSuccessfulSyncTime: Date | null;
}

/**
 * Pane-header sync status: "Synced 4 min ago" plus an icon-only Sync now
 * button. The icon spins while a sync runs; the label is right-aligned so
 * its changing width never moves the button.
 */
export function SyncStatus({
    lastSyncTime,
    nextSyncTime,
    isAutoSyncing,
    lastSyncResult,
    onSync,
    needsReconnect,
    lastSuccessfulSyncTime,
    className,
}: SyncStatusProps) {
    const { t, locale } = useI18n();
    const now = useMinuteClock();
    const spin = useSettledSpin(isAutoSyncing);
    const failed = !isAutoSyncing && lastSyncResult?.success === false;
    const shownSyncTime = needsReconnect
        ? lastSuccessfulSyncTime
        : (lastSyncTime ?? lastSuccessfulSyncTime);

    const label = (() => {
        if (isAutoSyncing) return t("library.syncing");
        if (failed && !needsReconnect) return t("library.syncFailed");
        if (!shownSyncTime || now === null) return null;
        const ago = syncedAgo(shownSyncTime, now, t);
        if (!ago) return null;
        return needsReconnect
            ? t("dashboard.sync.lastSynced", { ago })
            : t("dashboard.sync.synced", { ago });
    })();

    return (
        <div className={cn("flex items-center gap-1.5", className)}>
            {label ? (
                <span
                    className="text-small leading-4 text-subtle tabular-nums"
                    aria-live="polite"
                >
                    {label}
                </span>
            ) : null}
            {needsReconnect ? null : (
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon-compact"
                            onClick={onSync}
                            disabled={isAutoSyncing}
                            aria-label={
                                failed
                                    ? t("library.retrySync")
                                    : t("library.syncNow")
                            }
                            className="text-foreground disabled:opacity-100"
                        >
                            <RefreshCw
                                ref={spin.ref}
                                className={cn(
                                    "size-4",
                                    spin.spinning &&
                                        "animate-spin motion-reduce:animate-pulse",
                                )}
                                aria-hidden="true"
                            />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">
                        {syncTooltip(
                            {
                                isAutoSyncing,
                                failed,
                                error: lastSyncResult?.error,
                                nextSyncTime,
                            },
                            t,
                            locale,
                        )}
                    </TooltipContent>
                </Tooltip>
            )}
        </div>
    );
}
