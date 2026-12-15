"use client";

import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from "lucide-react";
import { type ReactNode, useRef } from "react";
import { Keycap } from "@/components/dashboard/keycap";
import { SKIP_SECONDS } from "@/components/dashboard/recording-player-controls";
import { useI18n } from "@/components/i18n-provider";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import type { MessageKey } from "@/lib/i18n/messages";

interface ShortcutsDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

/** One shortcut row: what it does, the keys shown, and the keydown it answers to. */
export interface Shortcut {
    label: string;
    labelKey: MessageKey;
    keys: string[];
    event: { key: string; metaKey?: boolean };
}

export interface ShortcutGroup {
    title: string;
    titleKey: MessageKey;
    shortcuts: Shortcut[];
}

/**
 * Every shortcut the library answers to, in the two columns of the
 * sheet. Mirrors `useListKeyboardNav` and `usePlaybackKeyboard`; a test
 * fires each `event` at those hooks so the two can't drift apart.
 */
export const SHORTCUT_COLUMNS: ShortcutGroup[][] = [
    [
        {
            title: "Anywhere",
            titleKey: "dashboard.shortcuts.groupAnywhere",
            shortcuts: [
                {
                    label: "Search and run commands",
                    labelKey: "dashboard.shortcuts.searchCommands",
                    keys: ["⌘", "K"],
                    event: { key: "k", metaKey: true },
                },
                {
                    label: "Search recordings",
                    labelKey: "dashboard.search.recordings",
                    keys: ["/"],
                    event: { key: "/" },
                },
                {
                    label: "Open settings",
                    labelKey: "palette.actionSettings",
                    keys: [","],
                    event: { key: "," },
                },
                {
                    label: "Show shortcuts",
                    labelKey: "dashboard.shortcuts.showShortcuts",
                    keys: ["?"],
                    event: { key: "?" },
                },
            ],
        },
        {
            title: "Recording list",
            titleKey: "dashboard.shortcuts.groupList",
            shortcuts: [
                {
                    label: "Select next recording",
                    labelKey: "dashboard.shortcuts.selectNext",
                    keys: ["J"],
                    event: { key: "j" },
                },
                {
                    label: "Select previous recording",
                    labelKey: "dashboard.shortcuts.selectPrevious",
                    keys: ["K"],
                    event: { key: "k" },
                },
            ],
        },
    ],
    [
        {
            title: "Player",
            titleKey: "dashboard.shortcuts.groupPlayer",
            shortcuts: [
                {
                    label: "Play or pause",
                    labelKey: "dashboard.shortcuts.playOrPause",
                    keys: ["Space"],
                    event: { key: " " },
                },
                {
                    label: `Skip back ${SKIP_SECONDS} seconds`,
                    labelKey: "dashboard.shortcuts.skipBack",
                    keys: ["←"],
                    event: { key: "ArrowLeft" },
                },
                {
                    label: `Skip forward ${SKIP_SECONDS} seconds`,
                    labelKey: "dashboard.shortcuts.skipForward",
                    keys: ["→"],
                    event: { key: "ArrowRight" },
                },
                {
                    label: "Turn volume up",
                    labelKey: "dashboard.shortcuts.volumeUp",
                    keys: ["↑"],
                    event: { key: "ArrowUp" },
                },
                {
                    label: "Turn volume down",
                    labelKey: "dashboard.shortcuts.volumeDown",
                    keys: ["↓"],
                    event: { key: "ArrowDown" },
                },
            ],
        },
    ],
];

const ARROWS: Record<string, { icon: ReactNode; nameKey: MessageKey }> = {
    "←": {
        icon: <ArrowLeft aria-hidden="true" />,
        nameKey: "dashboard.shortcuts.leftArrow",
    },
    "→": {
        icon: <ArrowRight aria-hidden="true" />,
        nameKey: "dashboard.shortcuts.rightArrow",
    },
    "↑": {
        icon: <ArrowUp aria-hidden="true" />,
        nameKey: "dashboard.shortcuts.upArrow",
    },
    "↓": {
        icon: <ArrowDown aria-hidden="true" />,
        nameKey: "dashboard.shortcuts.downArrow",
    },
};

const KEY_WORDS: Record<string, MessageKey> = {
    Space: "dashboard.shortcuts.spaceKey",
};

function KeyLabel({ name }: { name: string }) {
    const { t } = useI18n();
    const arrow = ARROWS[name];
    if (!arrow) {
        const word = KEY_WORDS[name];
        return <Keycap>{word ? t(word) : name}</Keycap>;
    }
    return (
        <Keycap>
            {arrow.icon}
            <span className="sr-only">{t(arrow.nameKey)}</span>
        </Keycap>
    );
}

export function ShortcutsDialog({ open, onOpenChange }: ShortcutsDialogProps) {
    const { t } = useI18n();
    // Opened by a key or from a menu, so there is no trigger for Radix to
    // return focus to; put it back where it was.
    const returnFocusTo = useRef<HTMLElement | null>(null);
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                instant
                className="gap-0 p-0 sm:max-w-160"
                onOpenAutoFocus={() => {
                    returnFocusTo.current =
                        document.activeElement instanceof HTMLElement
                            ? document.activeElement
                            : null;
                }}
                onCloseAutoFocus={(e) => {
                    const target = returnFocusTo.current;
                    returnFocusTo.current = null;
                    if (!target?.isConnected) return;
                    e.preventDefault();
                    target.focus();
                }}
            >
                <DialogHeader className="gap-1.5 pt-7 pr-16 pl-7">
                    <DialogTitle>{t("nav.keyboardShortcuts")}</DialogTitle>
                    <DialogDescription className="text-ui leading-5">
                        {t("dashboard.shortcuts.pressHint")}
                    </DialogDescription>
                </DialogHeader>
                <div className="flex flex-col gap-6 px-7 pt-5 pb-7 sm:flex-row sm:items-start sm:gap-8">
                    {SHORTCUT_COLUMNS.map((column) => (
                        <div
                            key={column[0]?.title}
                            className="flex min-w-0 flex-1 flex-col gap-6"
                        >
                            {column.map((group) => (
                                <section
                                    key={group.title}
                                    aria-label={t(group.titleKey)}
                                >
                                    <h3 className="pb-1.5 text-xs font-medium text-muted-foreground select-none">
                                        {t(group.titleKey)}
                                    </h3>
                                    <ul>
                                        {group.shortcuts.map((shortcut) => (
                                            <li
                                                key={shortcut.label}
                                                className="flex h-8.5 items-center justify-between gap-3 border-b border-surface text-ui leading-5 text-foreground"
                                            >
                                                <span className="truncate">
                                                    {t(shortcut.labelKey, {
                                                        seconds: SKIP_SECONDS,
                                                    })}
                                                </span>
                                                <span className="flex shrink-0 gap-1">
                                                    {shortcut.keys.map((k) => (
                                                        <KeyLabel
                                                            key={k}
                                                            name={k}
                                                        />
                                                    ))}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </section>
                            ))}
                        </div>
                    ))}
                </div>
            </DialogContent>
        </Dialog>
    );
}
