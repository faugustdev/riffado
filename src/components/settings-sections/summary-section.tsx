"use client";

import { nanoid } from "nanoid";
import { useEffect, useRef, useState } from "react";
import { useConfirm } from "@/components/confirm-dialog";
import { useI18n } from "@/components/i18n-provider";
import { languageName } from "@/components/recording/format";
import { summaryProviderStateFor } from "@/components/recording/summary-provider";
import { PromptList } from "@/components/settings/prompt-list";
import { SettingsGroup } from "@/components/settings/section-header";
import { SettingsSelectTrigger } from "@/components/settings/settings-select";
import {
    SettingsRow,
    SettingsRows,
    SettingsRowsSkeleton,
    ToggleRow,
} from "@/components/settings/toggle-row";
import type { Provider } from "@/components/settings-sections/providers-section";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectValue,
} from "@/components/ui/select";
import { useSettings } from "@/hooks/use-settings";
import {
    AI_OUTPUT_LANGUAGES,
    type CustomSummaryPrompt,
    SUMMARY_PRESETS,
    type SummaryPreset,
    type SummaryPromptConfiguration,
    summaryPresetDescription,
    summaryPresetName,
} from "@/lib/ai/summary-presets";
import { translateMessage, type UiLocale } from "@/lib/i18n/messages";
import { toast } from "@/lib/toast";

type EditingPrompt = {
    id?: string;
    name: string;
    prompt: string;
};

// Sentinel value used by the auto-summarize preset Select to represent
// "use the user's default prompt". The DB stores this as NULL.
const AUTO_PRESET_DEFAULT = "__default__";

/** "Auto (match transcript)" for `auto` (or an unknown code), else the language name in the UI locale. */
function outputLanguageLabel(code: string, locale: UiLocale): string {
    if (code === "auto" || !AI_OUTPUT_LANGUAGES.some((l) => l.code === code)) {
        return translateMessage(
            locale,
            "transcription.summary.outputLanguageAuto",
        );
    }
    return languageName(code, locale);
}

/** A summary prompt id as the selects show it: preset name, custom name, or the default preset. */
function promptLabel(
    id: string,
    customPrompts: CustomSummaryPrompt[],
    locale: UiLocale,
): string {
    if (id in SUMMARY_PRESETS) {
        return summaryPresetName(id as SummaryPreset, locale);
    }
    return (
        customPrompts.find((p) => p.id === id)?.name ||
        summaryPresetName("general", locale)
    );
}

/**
 * Summary defaults and the user's summary prompts. Automatic summaries
 * are hidden until a provider that can write summaries exists.
 */
export function SummarySection({
    providers,
}: {
    /** The shared provider list; null while loading (treated as ready). */
    providers: Provider[] | null;
}) {
    const { t, locale } = useI18n();
    const confirm = useConfirm();
    const { isLoadingSettings, isSavingSettings, setIsLoadingSettings } =
        useSettings();
    const [selectedPrompt, setSelectedPrompt] = useState("general");
    const [customPrompts, setCustomPrompts] = useState<CustomSummaryPrompt[]>(
        [],
    );
    const [outputLanguage, setOutputLanguage] = useState<string>("auto");
    const [editingCustomPrompt, setEditingCustomPrompt] =
        useState<EditingPrompt | null>(null);
    const [viewingPromptId, setViewingPromptId] = useState<string | null>(null);
    const [autoSummarize, setAutoSummarize] = useState(false);
    const [autoSummarizePreset, setAutoSummarizePreset] = useState<
        string | null
    >(null);

    // Per-control AbortController refs so a fast-double-toggle can't let
    // a slow earlier save fail *after* a newer save succeeded and clobber
    // the displayed state with stale `previous` values. Each handler
    // aborts its predecessor and bails out of rollback when its own
    // controller is no longer the latest.
    const promptAbortRef = useRef<AbortController | null>(null);
    const languageAbortRef = useRef<AbortController | null>(null);
    const autoSummarizeAbortRef = useRef<AbortController | null>(null);
    const autoPresetAbortRef = useRef<AbortController | null>(null);

    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const response = await fetch("/api/settings/user");
                if (response.ok) {
                    const data = await response.json();
                    const config =
                        data.summaryPrompt as SummaryPromptConfiguration | null;
                    if (config?.selectedPrompt) {
                        setSelectedPrompt(config.selectedPrompt);
                    }
                    setCustomPrompts(config?.customPrompts || []);
                    if (typeof data.aiOutputLanguage === "string") {
                        setOutputLanguage(data.aiOutputLanguage);
                    } else {
                        setOutputLanguage("auto");
                    }
                    setAutoSummarize(data.autoSummarize === true);
                    setAutoSummarizePreset(
                        typeof data.autoSummarizePreset === "string"
                            ? data.autoSummarizePreset
                            : null,
                    );
                }
            } catch (error) {
                console.error("Failed to fetch settings:", error);
            } finally {
                setIsLoadingSettings(false);
            }
        };
        fetchSettings();
    }, [setIsLoadingSettings]);

    /**
     * Always echoes the current `customPrompts` back to the server.
     * Sending a partial config here previously wiped custom prompts on
     * every preset change (issue #199) -- `selectedPrompt` and
     * `customPrompts` are one config object and must be saved together.
     */
    const savePromptConfig = async (
        config: SummaryPromptConfiguration,
        signal?: AbortSignal,
    ) => {
        const response = await fetch("/api/settings/user", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ summaryPrompt: config }),
            signal,
        });
        if (!response.ok) {
            throw new Error("Failed to save settings");
        }
    };

    const handlePresetChange = async (value: string) => {
        promptAbortRef.current?.abort();
        const ctrl = new AbortController();
        promptAbortRef.current = ctrl;
        const previous = selectedPrompt;
        setSelectedPrompt(value);

        try {
            await savePromptConfig(
                { selectedPrompt: value, customPrompts },
                ctrl.signal,
            );
        } catch {
            // Skip the rollback if a newer click already started a fresh
            // save: the latest click owns the displayed state, and
            // restoring `previous` here would resurrect an outdated value.
            if (promptAbortRef.current !== ctrl) return;
            setSelectedPrompt(previous);
            toast.error(t("settings.display.saveError"));
        }
    };

    const handleSaveCustomPrompt = async (prompt: EditingPrompt) => {
        const previousPrompts = customPrompts;
        const isEdit = !!prompt.id;
        const newPrompt: CustomSummaryPrompt = {
            id: prompt.id || nanoid(),
            name: prompt.name,
            prompt: prompt.prompt,
            createdAt: isEdit
                ? customPrompts.find((p) => p.id === prompt.id)?.createdAt ||
                  new Date().toISOString()
                : new Date().toISOString(),
        };

        const updatedPrompts = isEdit
            ? customPrompts.map((p) => (p.id === prompt.id ? newPrompt : p))
            : [...customPrompts, newPrompt];

        setCustomPrompts(updatedPrompts);
        setEditingCustomPrompt(null);

        try {
            await savePromptConfig({
                selectedPrompt,
                customPrompts: updatedPrompts,
            });
            toast.success(t("transcription.summaryPrompts.promptSaved"));
        } catch {
            // Roll back the optimistic update -- otherwise a later save
            // (e.g. a preset change) would echo this rejected mutation
            // back to the server as if it had succeeded.
            setCustomPrompts(previousPrompts);
            toast.error(t("transcription.summaryPrompts.saveFailed"));
        }
    };

    const handleDeleteCustomPrompt = (id: string) => {
        void confirm({
            title: t("transcription.promptDialog.deleteTitle"),
            description: t("transcription.promptDialog.deleteBody"),
            confirmLabel: t("transcription.promptDialog.deleteConfirm"),
            destructive: true,
            onConfirm: async () => {
                const previousPrompts = customPrompts;
                const previousSelectedPrompt = selectedPrompt;
                const updatedPrompts = customPrompts.filter((p) => p.id !== id);
                const newSelectedPrompt =
                    selectedPrompt === id ? "general" : selectedPrompt;
                setCustomPrompts(updatedPrompts);
                setSelectedPrompt(newSelectedPrompt);
                try {
                    await savePromptConfig({
                        selectedPrompt: newSelectedPrompt,
                        customPrompts: updatedPrompts,
                    });
                } catch {
                    // Roll back both -- same reasoning as the save path above.
                    setCustomPrompts(previousPrompts);
                    setSelectedPrompt(previousSelectedPrompt);
                    toast.error(t("transcription.summaryPrompts.deleteFailed"));
                }
            },
        });
    };

    const handleLanguageChange = async (value: string) => {
        languageAbortRef.current?.abort();
        const ctrl = new AbortController();
        languageAbortRef.current = ctrl;
        const previous = outputLanguage;
        setOutputLanguage(value);

        try {
            // Persist `null` for `auto` so the column reflects "no preference".
            const response = await fetch("/api/settings/user", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    aiOutputLanguage: value === "auto" ? null : value,
                }),
                signal: ctrl.signal,
            });

            if (!response.ok) {
                throw new Error("Failed to save settings");
            }
        } catch {
            if (languageAbortRef.current !== ctrl) return;
            setOutputLanguage(previous);
            toast.error(t("settings.display.saveError"));
        }
    };

    const handleAutoSummarizeChange = async (checked: boolean) => {
        autoSummarizeAbortRef.current?.abort();
        const ctrl = new AbortController();
        autoSummarizeAbortRef.current = ctrl;
        const previous = autoSummarize;
        setAutoSummarize(checked);
        try {
            const response = await fetch("/api/settings/user", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ autoSummarize: checked }),
                signal: ctrl.signal,
            });
            if (!response.ok) {
                throw new Error("Failed to save settings");
            }
        } catch {
            if (autoSummarizeAbortRef.current !== ctrl) return;
            setAutoSummarize(previous);
            toast.error(t("settings.display.saveError"));
        }
    };

    const handleAutoPresetChange = async (value: string) => {
        autoPresetAbortRef.current?.abort();
        const ctrl = new AbortController();
        autoPresetAbortRef.current = ctrl;
        const previous = autoSummarizePreset;
        const next = value === AUTO_PRESET_DEFAULT ? null : value;
        setAutoSummarizePreset(next);
        try {
            const response = await fetch("/api/settings/user", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ autoSummarizePreset: next }),
                signal: ctrl.signal,
            });
            if (!response.ok) {
                throw new Error("Failed to save settings");
            }
        } catch {
            if (autoPresetAbortRef.current !== ctrl) return;
            setAutoSummarizePreset(previous);
            toast.error(t("settings.display.saveError"));
        }
    };

    const viewingCustom = customPrompts.find((p) => p.id === viewingPromptId);
    const viewingPreset =
        viewingPromptId &&
        SUMMARY_PRESETS[viewingPromptId as keyof typeof SUMMARY_PRESETS];
    const viewingText = viewingPreset
        ? viewingPreset.prompt
        : viewingCustom?.prompt || "";
    const viewingName = viewingPreset
        ? summaryPresetName(viewingPreset.id, locale)
        : viewingCustom?.name || t("transcription.promptDialog.prompt");
    const viewingDescription = viewingPreset
        ? summaryPresetDescription(viewingPreset.id, locale)
        : t("transcription.promptDialog.customDescription");
    const autoPresetValue = autoSummarizePreset ?? AUTO_PRESET_DEFAULT;
    const canSummarize = summaryProviderStateFor(providers) !== "missing";

    return (
        <SettingsGroup
            title={t("transcription.summary.title")}
            description={t("transcription.summary.description")}
        >
            {isLoadingSettings ? (
                <SettingsRowsSkeleton rows={3} />
            ) : (
                <SettingsRows>
                    <SettingsRow
                        label={t("transcription.summary.styleLabel")}
                        description={t(
                            "transcription.summary.styleDescription",
                        )}
                        controlId="summary-preset"
                        control={
                            <Select
                                value={selectedPrompt}
                                onValueChange={handlePresetChange}
                                disabled={isSavingSettings}
                            >
                                <SettingsSelectTrigger id="summary-preset">
                                    <SelectValue>
                                        {promptLabel(
                                            selectedPrompt,
                                            customPrompts,
                                            locale,
                                        )}
                                    </SelectValue>
                                </SettingsSelectTrigger>
                                <SelectContent align="end">
                                    {Object.values(SUMMARY_PRESETS).map(
                                        (preset) => (
                                            <SelectItem
                                                key={preset.id}
                                                value={preset.id}
                                            >
                                                <div>
                                                    <div>
                                                        {summaryPresetName(
                                                            preset.id,
                                                            locale,
                                                        )}
                                                    </div>
                                                    <div className="text-xs text-muted-foreground">
                                                        {summaryPresetDescription(
                                                            preset.id,
                                                            locale,
                                                        )}
                                                    </div>
                                                </div>
                                            </SelectItem>
                                        ),
                                    )}
                                    {customPrompts.map((prompt) => (
                                        <SelectItem
                                            key={prompt.id}
                                            value={prompt.id}
                                        >
                                            <div>
                                                <div>{prompt.name}</div>
                                                <div className="text-xs text-muted-foreground">
                                                    {t(
                                                        "transcription.promptDialog.customDescription",
                                                    )}
                                                </div>
                                            </div>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        }
                    />
                    <SettingsRow
                        label={t("transcription.summary.outputLanguageLabel")}
                        description={t(
                            "transcription.summary.outputLanguageDescription",
                        )}
                        controlId="ai-output-language"
                        control={
                            <Select
                                value={outputLanguage}
                                onValueChange={handleLanguageChange}
                                disabled={isSavingSettings}
                            >
                                <SettingsSelectTrigger id="ai-output-language">
                                    <SelectValue>
                                        {outputLanguageLabel(
                                            outputLanguage,
                                            locale,
                                        )}
                                    </SelectValue>
                                </SettingsSelectTrigger>
                                <SelectContent align="end">
                                    {AI_OUTPUT_LANGUAGES.map((lang) => (
                                        <SelectItem
                                            key={lang.code}
                                            value={lang.code}
                                        >
                                            {outputLanguageLabel(
                                                lang.code,
                                                locale,
                                            )}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        }
                    />
                    {canSummarize ? (
                        <ToggleRow
                            id="auto-summarize"
                            label={t("transcription.summary.autoLabel")}
                            description={t(
                                "transcription.summary.autoDescription",
                            )}
                            checked={autoSummarize}
                            onCheckedChange={handleAutoSummarizeChange}
                            disabled={isSavingSettings}
                        />
                    ) : null}
                    {canSummarize && autoSummarize && (
                        <SettingsRow
                            label={t("transcription.summary.autoStyleLabel")}
                            description={t(
                                "transcription.summary.autoStyleDescription",
                            )}
                            controlId="auto-summarize-preset"
                            control={
                                <Select
                                    value={autoPresetValue}
                                    onValueChange={handleAutoPresetChange}
                                    disabled={isSavingSettings}
                                >
                                    <SettingsSelectTrigger id="auto-summarize-preset">
                                        <SelectValue>
                                            {autoPresetValue ===
                                                AUTO_PRESET_DEFAULT ||
                                            !(
                                                autoPresetValue in
                                                SUMMARY_PRESETS
                                            )
                                                ? t(
                                                      "transcription.summary.sameAsDefault",
                                                  )
                                                : summaryPresetName(
                                                      autoPresetValue as SummaryPreset,
                                                      locale,
                                                  )}
                                        </SelectValue>
                                    </SettingsSelectTrigger>
                                    <SelectContent align="end">
                                        <SelectItem value={AUTO_PRESET_DEFAULT}>
                                            <div>
                                                <div>
                                                    {t(
                                                        "transcription.summary.sameAsDefault",
                                                    )}
                                                </div>
                                                <div className="text-xs text-muted-foreground">
                                                    {t(
                                                        "transcription.summary.sameAsDefaultDescription",
                                                    )}
                                                </div>
                                            </div>
                                        </SelectItem>
                                        {Object.values(SUMMARY_PRESETS).map(
                                            (preset) => (
                                                <SelectItem
                                                    key={preset.id}
                                                    value={preset.id}
                                                >
                                                    <div>
                                                        <div>
                                                            {summaryPresetName(
                                                                preset.id,
                                                                locale,
                                                            )}
                                                        </div>
                                                        <div className="text-xs text-muted-foreground">
                                                            {summaryPresetDescription(
                                                                preset.id,
                                                                locale,
                                                            )}
                                                        </div>
                                                    </div>
                                                </SelectItem>
                                            ),
                                        )}
                                    </SelectContent>
                                </Select>
                            }
                        />
                    )}
                </SettingsRows>
            )}
            {canSummarize ? null : (
                <p className="text-ui text-subtle">
                    {t("transcription.summary.appearOnceYou")}{" "}
                    <a
                        href="#providers"
                        className="font-medium text-strong underline-offset-4 hover:underline"
                    >
                        {t("transcription.provider.add")}
                    </a>
                </p>
            )}

            <PromptList
                title={t("transcription.summaryPrompts.yoursTitle")}
                emptyText={t("transcription.summaryPrompts.empty")}
                addLabel={t("transcription.promptList.newPrompt")}
                onAdd={() => setEditingCustomPrompt({ name: "", prompt: "" })}
                items={customPrompts.map((prompt) => ({
                    id: prompt.id,
                    name: prompt.name,
                    active: selectedPrompt === prompt.id,
                }))}
                onView={setViewingPromptId}
                onEdit={(id) => {
                    const prompt = customPrompts.find((p) => p.id === id);
                    if (prompt) {
                        setEditingCustomPrompt({
                            id: prompt.id,
                            name: prompt.name,
                            prompt: prompt.prompt,
                        });
                    }
                }}
                onDelete={handleDeleteCustomPrompt}
            />

            {/* View prompt dialog */}
            {viewingPromptId && (
                <Dialog
                    open={!!viewingPromptId}
                    onOpenChange={(open) => !open && setViewingPromptId(null)}
                >
                    <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
                        <DialogTitle>{viewingName}</DialogTitle>
                        <DialogDescription>
                            {viewingDescription}
                        </DialogDescription>
                        <div className="mt-4">
                            <pre className="p-4 bg-muted rounded-md text-sm font-mono whitespace-pre-wrap overflow-x-auto">
                                {viewingText}
                            </pre>
                        </div>
                    </DialogContent>
                </Dialog>
            )}

            {/* Edit/create custom prompt dialog */}
            {editingCustomPrompt && (
                <Dialog
                    open={!!editingCustomPrompt}
                    onOpenChange={(open) =>
                        !open && setEditingCustomPrompt(null)
                    }
                >
                    <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
                        <DialogTitle>
                            {editingCustomPrompt.id
                                ? t("transcription.promptDialog.editTitle")
                                : t("transcription.promptDialog.createTitle")}
                        </DialogTitle>
                        <DialogDescription>
                            {t("transcription.summaryPrompts.dialogUse")}{" "}
                            <code className="px-1 py-0.5 bg-muted rounded">
                                {"{transcription}"}
                            </code>{" "}
                            {t(
                                "transcription.summaryPrompts.dialogAsPlaceholder",
                            )}{" "}
                            <code className="px-1 py-0.5 bg-muted rounded">
                                summary
                            </code>
                            ,{" "}
                            <code className="px-1 py-0.5 bg-muted rounded">
                                keyPoints
                            </code>
                            {t("transcription.summaryPrompts.dialogAnd")}{" "}
                            <code className="px-1 py-0.5 bg-muted rounded">
                                actionItems
                            </code>{" "}
                            {t("transcription.summaryPrompts.dialogFields")}
                        </DialogDescription>
                        <div className="space-y-4 mt-4">
                            <div className="space-y-2">
                                <Label htmlFor="custom-summary-prompt-name">
                                    {t("transcription.promptDialog.name")}
                                </Label>
                                <Input
                                    id="custom-summary-prompt-name"
                                    value={editingCustomPrompt.name}
                                    onChange={(e) =>
                                        setEditingCustomPrompt((prev) =>
                                            prev
                                                ? {
                                                      ...prev,
                                                      name: e.target.value,
                                                  }
                                                : prev,
                                        )
                                    }
                                    placeholder={t(
                                        "transcription.promptDialog.namePlaceholder",
                                    )}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="custom-summary-prompt-text">
                                    {t("transcription.promptDialog.prompt")}
                                </Label>
                                <textarea
                                    id="custom-summary-prompt-text"
                                    className="w-full min-h-[300px] px-3 py-2 text-sm border rounded-md resize-y font-mono"
                                    value={editingCustomPrompt.prompt}
                                    onChange={(e) =>
                                        setEditingCustomPrompt((prev) =>
                                            prev
                                                ? {
                                                      ...prev,
                                                      prompt: e.target.value,
                                                  }
                                                : prev,
                                        )
                                    }
                                    placeholder={`Detect the type of recording (meeting, lecture, personal note, interview) and summarize it accordingly.

Respond in the following JSON format (no markdown, no code fences):
{
  "summary": "A concise paragraph summarizing the transcription",
  "keyPoints": ["key point 1", "key point 2"],
  "actionItems": ["action item 1", "action item 2"]
}

If there are no key points or action items, return empty arrays.

Transcription:
{transcription}`}
                                />
                                {editingCustomPrompt.prompt &&
                                    !editingCustomPrompt.prompt.includes(
                                        "{transcription}",
                                    ) && (
                                        <p className="text-xs text-amber-600 dark:text-amber-500">
                                            {t(
                                                "transcription.summaryPrompts.missingPlaceholderLead",
                                            )}{" "}
                                            <code className="px-1 py-0.5 bg-muted rounded">
                                                {"{transcription}"}
                                            </code>{" "}
                                            {t(
                                                "transcription.summaryPrompts.missingPlaceholderTail",
                                            )}
                                        </p>
                                    )}
                            </div>
                            <div className="flex justify-end gap-2">
                                <Button
                                    variant="outline"
                                    onClick={() => setEditingCustomPrompt(null)}
                                >
                                    {t("transcription.promptDialog.cancel")}
                                </Button>
                                <Button
                                    onClick={() => {
                                        if (
                                            !editingCustomPrompt.name ||
                                            !editingCustomPrompt.prompt
                                        ) {
                                            toast.error(
                                                t(
                                                    "transcription.promptDialog.namePromptRequired",
                                                ),
                                            );
                                            return;
                                        }
                                        handleSaveCustomPrompt(
                                            editingCustomPrompt,
                                        );
                                    }}
                                    disabled={
                                        !editingCustomPrompt.name ||
                                        !editingCustomPrompt.prompt
                                    }
                                >
                                    {editingCustomPrompt.id
                                        ? t("transcription.promptDialog.save")
                                        : t(
                                              "transcription.promptDialog.create",
                                          )}
                                </Button>
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>
            )}
        </SettingsGroup>
    );
}
