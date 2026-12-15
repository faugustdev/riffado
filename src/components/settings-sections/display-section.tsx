"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { SettingsGroup } from "@/components/settings/section-header";
import { SettingsSelectTrigger } from "@/components/settings/settings-select";
import {
    SettingsRow,
    SettingsRows,
    SettingsRowsSkeleton,
} from "@/components/settings/toggle-row";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectValue,
} from "@/components/ui/select";
import { useSettings } from "@/hooks/use-settings";
import {
    normalizeUiLocale,
    SUPPORTED_UI_LOCALES,
    type UiLocale,
} from "@/lib/i18n/messages";
import { toast } from "@/lib/toast";

export function DisplaySection() {
    const { locale, setLocale, hydrateLocale, t } = useI18n();
    const { isLoadingSettings, isSavingSettings, setIsLoadingSettings } =
        useSettings();
    const [dateTimeFormat, setDateTimeFormat] = useState("relative");
    const [recordingListSortOrder, setRecordingListSortOrder] =
        useState("newest");
    const [itemsPerPage, setItemsPerPage] = useState(50);
    const [theme, setTheme] = useState("system");
    const saveTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);

    const dateTimeFormatOptions = [
        {
            label: t("settings.display.relative"),
            value: "relative",
            description: t("settings.display.relativeDesc"),
        },
        {
            label: t("settings.display.absolute"),
            value: "absolute",
            description: t("settings.display.absoluteDesc"),
        },
        {
            label: t("settings.display.iso"),
            value: "iso",
            description: t("settings.display.isoDesc"),
        },
    ];

    const sortOrderOptions = [
        { label: t("settings.display.newest"), value: "newest" },
        { label: t("settings.display.oldest"), value: "oldest" },
        { label: t("settings.display.byName"), value: "name" },
    ];

    const themeOptions = [
        { label: t("settings.display.light"), value: "light" },
        { label: t("settings.display.dark"), value: "dark" },
        {
            label: t("settings.display.system"),
            value: "system",
            description: t("settings.display.systemDesc"),
        },
    ];

    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const response = await fetch("/api/settings/user");
                if (response.ok) {
                    const data = await response.json();
                    setDateTimeFormat(data.dateTimeFormat ?? "relative");
                    setRecordingListSortOrder(
                        data.recordingListSortOrder ?? "newest",
                    );
                    setItemsPerPage(data.itemsPerPage ?? 50);
                    setTheme(data.theme ?? "system");
                    const loadedLocale = normalizeUiLocale(data.uiLocale);
                    if (loadedLocale) hydrateLocale(loadedLocale);
                }
            } catch (error) {
                console.error("Failed to fetch settings:", error);
            } finally {
                setIsLoadingSettings(false);
            }
        };
        fetchSettings();
    }, [hydrateLocale, setIsLoadingSettings]);

    useEffect(() => {
        return () => {
            if (saveTimeoutRef.current) {
                clearTimeout(saveTimeoutRef.current);
            }
        };
    }, []);

    const handleDisplaySettingChange = async (
        updates: {
            dateTimeFormat?: string;
            recordingListSortOrder?: string;
            itemsPerPage?: number;
            theme?: string;
        },
        debounceMs?: number,
    ) => {
        const previousValues: Record<string, unknown> = {};
        if (updates.dateTimeFormat !== undefined) {
            previousValues.dateTimeFormat = dateTimeFormat;
            setDateTimeFormat(updates.dateTimeFormat);
        }
        if (updates.recordingListSortOrder !== undefined) {
            previousValues.recordingListSortOrder = recordingListSortOrder;
            setRecordingListSortOrder(updates.recordingListSortOrder);
        }
        if (updates.itemsPerPage !== undefined) {
            previousValues.itemsPerPage = itemsPerPage;
            setItemsPerPage(updates.itemsPerPage);
        }
        if (updates.theme !== undefined) {
            previousValues.theme = theme;
            setTheme(updates.theme);
        }

        if (saveTimeoutRef.current) {
            clearTimeout(saveTimeoutRef.current);
        }

        const performSave = async () => {
            try {
                const response = await fetch("/api/settings/user", {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(updates),
                });

                if (!response.ok) {
                    throw new Error("Failed to save settings");
                }
            } catch {
                if (updates.dateTimeFormat !== undefined) {
                    const prev = previousValues.dateTimeFormat;
                    if (typeof prev === "string") setDateTimeFormat(prev);
                }
                if (updates.recordingListSortOrder !== undefined) {
                    const prev = previousValues.recordingListSortOrder;
                    if (typeof prev === "string")
                        setRecordingListSortOrder(prev);
                }
                if (updates.itemsPerPage !== undefined) {
                    const prev = previousValues.itemsPerPage;
                    if (typeof prev === "number") setItemsPerPage(prev);
                }
                if (updates.theme !== undefined) {
                    const prev = previousValues.theme;
                    if (typeof prev === "string") setTheme(prev);
                }
                toast.error(t("settings.display.saveError"));
            }
        };

        if (debounceMs) {
            saveTimeoutRef.current = setTimeout(performSave, debounceMs);
        } else {
            performSave();
        }
    };

    return (
        <SettingsGroup
            title={t("settings.display.title")}
            description={t("settings.display.description")}
        >
            {isLoadingSettings ? (
                <SettingsRowsSkeleton rows={5} />
            ) : (
                <SettingsRows>
                    <SettingsRow
                        label={t("settings.display.language")}
                        description={t("settings.display.languageDesc")}
                        controlId="ui-locale"
                        control={
                            <Select
                                value={locale}
                                onValueChange={(value) => {
                                    const next = value as UiLocale;
                                    setLocale(next, { persistToServer: true });
                                }}
                                disabled={isSavingSettings}
                            >
                                <SettingsSelectTrigger id="ui-locale">
                                    <SelectValue>
                                        {SUPPORTED_UI_LOCALES.find(
                                            (opt) => opt.code === locale,
                                        )?.nativeLabel || "English"}
                                    </SelectValue>
                                </SettingsSelectTrigger>
                                <SelectContent align="end">
                                    {SUPPORTED_UI_LOCALES.map((option) => (
                                        <SelectItem
                                            key={option.code}
                                            value={option.code}
                                        >
                                            {option.nativeLabel}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        }
                    />
                    <SettingsRow
                        label={t("settings.display.dates")}
                        controlId="date-time-format"
                        control={
                            <Select
                                value={dateTimeFormat}
                                onValueChange={(value) => {
                                    setDateTimeFormat(value);
                                    handleDisplaySettingChange({
                                        dateTimeFormat: value,
                                    });
                                }}
                                disabled={isSavingSettings}
                            >
                                <SettingsSelectTrigger id="date-time-format">
                                    <SelectValue>
                                        {dateTimeFormatOptions.find(
                                            (opt) =>
                                                opt.value === dateTimeFormat,
                                        )?.label ||
                                            t("settings.display.relative")}
                                    </SelectValue>
                                </SettingsSelectTrigger>
                                <SelectContent align="end">
                                    {dateTimeFormatOptions.map((option) => (
                                        <SelectItem
                                            key={option.value}
                                            value={option.value}
                                        >
                                            <div>
                                                <div>{option.label}</div>
                                                <div className="text-xs text-muted-foreground">
                                                    {option.description}
                                                </div>
                                            </div>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        }
                    />
                    <SettingsRow
                        label={t("settings.display.order")}
                        controlId="sort-order"
                        control={
                            <Select
                                value={recordingListSortOrder}
                                onValueChange={(value) => {
                                    setRecordingListSortOrder(value);
                                    handleDisplaySettingChange({
                                        recordingListSortOrder: value,
                                    });
                                }}
                                disabled={isSavingSettings}
                            >
                                <SettingsSelectTrigger id="sort-order">
                                    <SelectValue>
                                        {sortOrderOptions.find(
                                            (opt) =>
                                                opt.value ===
                                                recordingListSortOrder,
                                        )?.label ||
                                            t("settings.display.newest")}
                                    </SelectValue>
                                </SettingsSelectTrigger>
                                <SelectContent align="end">
                                    {sortOrderOptions.map((option) => (
                                        <SelectItem
                                            key={option.value}
                                            value={option.value}
                                        >
                                            {option.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        }
                    />
                    <SettingsRow
                        label={t("settings.display.perPage")}
                        description={t("settings.display.perPageDesc")}
                        controlId="items-per-page"
                        control={
                            <Input
                                id="items-per-page"
                                type="number"
                                min={10}
                                max={100}
                                value={itemsPerPage}
                                onChange={(e) => {
                                    const value = parseInt(e.target.value, 10);
                                    if (
                                        !Number.isNaN(value) &&
                                        value >= 10 &&
                                        value <= 100
                                    ) {
                                        setItemsPerPage(value);
                                        handleDisplaySettingChange(
                                            { itemsPerPage: value },
                                            500,
                                        );
                                    }
                                }}
                                className="squircle h-9.5 w-24 rounded-[var(--radius-control)] border-border text-right tabular-nums"
                            />
                        }
                    />
                    <SettingsRow
                        label={t("settings.display.theme")}
                        controlId="theme"
                        control={
                            <Select
                                value={theme}
                                onValueChange={(value) => {
                                    setTheme(value);
                                    handleDisplaySettingChange({
                                        theme: value,
                                    });
                                }}
                                disabled={isSavingSettings}
                            >
                                <SettingsSelectTrigger id="theme">
                                    <SelectValue>
                                        {themeOptions.find(
                                            (opt) => opt.value === theme,
                                        )?.label ||
                                            t("settings.display.system")}
                                    </SelectValue>
                                </SettingsSelectTrigger>
                                <SelectContent align="end">
                                    {themeOptions.map((option) => (
                                        <SelectItem
                                            key={option.value}
                                            value={option.value}
                                        >
                                            <div>
                                                <div>{option.label}</div>
                                                {option.description && (
                                                    <div className="text-xs text-muted-foreground">
                                                        {option.description}
                                                    </div>
                                                )}
                                            </div>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        }
                    />
                </SettingsRows>
            )}
        </SettingsGroup>
    );
}
