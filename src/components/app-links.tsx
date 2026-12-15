"use client";

import { BookOpen, Bug, Code, ScrollText } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";
import { ReportBugButton } from "@/components/report-bug-dialog";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import type { MessageKey } from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";
import {
    AGPL_LICENSE_URL,
    APP_RELEASE_URL,
    APP_SOURCE_URL,
    APP_VERSION,
} from "@/lib/version";

const LINKS: {
    labelKey: MessageKey;
    href: string;
    icon: typeof BookOpen;
}[] = [
    { labelKey: "dashboard.links.docs", href: "/docs", icon: BookOpen },
    {
        labelKey: "dashboard.links.changelog",
        href: "/changelog",
        icon: ScrollText,
    },
];

const linkClass =
    "rounded-sm outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50";

/**
 * Docs, Changelog, Report a bug and Source code as account menu items.
 * Report a bug calls `onReportBug`, so the dialog can live outside the
 * menu and stay open after it closes.
 */
export function AppLinksMenuItems({
    onReportBug,
}: {
    onReportBug: () => void;
}) {
    const { t } = useI18n();
    return (
        <>
            {LINKS.map(({ labelKey, href, icon: Icon }) => (
                <DropdownMenuItem key={href} asChild>
                    <a href={href} target="_blank" rel="noopener noreferrer">
                        <Icon />
                        {t(labelKey)}
                    </a>
                </DropdownMenuItem>
            ))}
            <DropdownMenuItem onSelect={onReportBug}>
                <Bug />
                {t("dashboard.links.reportBug")}
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
                <a
                    href={APP_SOURCE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    <Code />
                    {t("dashboard.links.sourceCode")}
                </a>
            </DropdownMenuItem>
        </>
    );
}

/** "Riffado 0.7.1 · AGPL-3.0": version linked to its release notes, licence linked. */
export function AppVersionLine({ className }: { className?: string }) {
    const { t } = useI18n();
    return (
        <p className={cn("text-xs text-muted-foreground", className)}>
            <a
                href={APP_RELEASE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
                aria-label={t("dashboard.links.releaseNotesAria", {
                    version: APP_VERSION,
                })}
            >
                Riffado {APP_VERSION}
            </a>
            <span aria-hidden="true"> · </span>
            <a
                href={AGPL_LICENSE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
            >
                AGPL-3.0
            </a>
        </p>
    );
}

/**
 * One quiet line with the same links, for screens without an account
 * menu (Settings, the standalone recording page). Keeps the AGPL source
 * offer reachable from every signed-in page.
 */
export function AppLinksLine({
    isHosted,
    className,
}: {
    isHosted: boolean;
    className?: string;
}) {
    const { t } = useI18n();
    return (
        <nav
            aria-label={t("dashboard.links.aboutAria")}
            className={cn(
                "flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground select-none",
                className,
            )}
        >
            {LINKS.map(({ labelKey, href }) => (
                <a
                    key={href}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClass}
                >
                    {t(labelKey)}
                </a>
            ))}
            <ReportBugButton isHosted={isHosted} className={linkClass} />
            <a
                href={APP_SOURCE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
            >
                {t("dashboard.links.sourceCode")}
            </a>
            <AppVersionLine />
        </nav>
    );
}
