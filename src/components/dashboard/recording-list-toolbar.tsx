"use client";

import { ArrowDownWideNarrow, Search, X } from "lucide-react";
import type * as React from "react";
import { useI18n } from "@/components/i18n-provider";
import { Button, touchTargetClass } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import type { MessageKey } from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";

export type SortOrder = "newest" | "oldest" | "name";
export type ListDensity = "comfortable" | "compact";

const SORT_LABEL_KEY: Record<SortOrder, MessageKey> = {
    newest: "settings.display.newest",
    oldest: "settings.display.oldest",
    name: "dashboard.toolbar.sortName",
};

/**
 * Search field and result count for viewports below `lg`, where the
 * sidebar (and its search field) is hidden.
 */
export function RecordingListToolbar({
    query,
    onQueryChange,
    onEnterSelectFirst,
    searchRef,
    filteredCount,
    totalCount,
}: {
    query: string;
    onQueryChange: (next: string) => void;
    onEnterSelectFirst: () => void;
    searchRef: React.RefObject<HTMLInputElement | null>;
    filteredCount: number;
    totalCount: number;
}) {
    const { t } = useI18n();
    const countKey = query
        ? totalCount !== 1
            ? "dashboard.toolbar.countMatchingMany"
            : "dashboard.toolbar.countMatchingOne"
        : totalCount !== 1
          ? "dashboard.toolbar.countMany"
          : "dashboard.toolbar.countOne";
    return (
        <div className="flex flex-col gap-2 px-1 pb-3 lg:hidden">
            <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                    ref={searchRef}
                    value={query}
                    onChange={(e) => onQueryChange(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") {
                            e.preventDefault();
                            onEnterSelectFirst();
                        }
                    }}
                    placeholder={t("dashboard.toolbar.searchPlaceholder")}
                    className="h-9 pl-8 pr-8"
                    aria-label={t("dashboard.search.recordings")}
                />
                {query && (
                    <button
                        type="button"
                        onClick={() => onQueryChange("")}
                        aria-label={t("nav.clearSearch")}
                        className={cn(
                            "absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground",
                            touchTargetClass,
                        )}
                    >
                        <X className="size-4" />
                    </button>
                )}
            </div>
            <span className="text-xs text-muted-foreground tabular-nums select-none">
                {t(countKey, { filtered: filteredCount, total: totalCount })}
            </span>
        </div>
    );
}

/** Quiet icon menu holding the list's sort order and row density. */
export function ListViewMenu({
    sortOrder,
    onSortOrderChange,
    density,
    onDensityChange,
}: {
    sortOrder: SortOrder;
    onSortOrderChange: (next: SortOrder) => void;
    density: ListDensity;
    onDensityChange: (next: ListDensity) => void;
}) {
    const { t } = useI18n();
    const sortLabel = t(SORT_LABEL_KEY[sortOrder]);
    return (
        <DropdownMenu>
            <Tooltip>
                <TooltipTrigger asChild>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="ghost"
                            size="icon-compact"
                            aria-label={t("dashboard.toolbar.sortDensityAria", {
                                sort: sortLabel,
                            })}
                            className="text-foreground"
                        >
                            <ArrowDownWideNarrow className="size-4" />
                        </Button>
                    </DropdownMenuTrigger>
                </TooltipTrigger>
                <TooltipContent side="bottom">{sortLabel}</TooltipContent>
            </Tooltip>
            <DropdownMenuContent align="end">
                <DropdownMenuLabel>
                    {t("dashboard.toolbar.sortBy")}
                </DropdownMenuLabel>
                <DropdownMenuRadioGroup
                    value={sortOrder}
                    onValueChange={(v) => onSortOrderChange(v as SortOrder)}
                >
                    <DropdownMenuRadioItem value="newest">
                        {t(SORT_LABEL_KEY.newest)}
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="oldest">
                        {t(SORT_LABEL_KEY.oldest)}
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="name">
                        {t(SORT_LABEL_KEY.name)}
                    </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
                <DropdownMenuSeparator />
                <DropdownMenuLabel>
                    {t("dashboard.toolbar.density")}
                </DropdownMenuLabel>
                <DropdownMenuRadioGroup
                    value={density}
                    onValueChange={(v) => onDensityChange(v as ListDensity)}
                >
                    <DropdownMenuRadioItem value="comfortable">
                        {t("dashboard.toolbar.comfortable")}
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="compact">
                        {t("dashboard.toolbar.compact")}
                    </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
