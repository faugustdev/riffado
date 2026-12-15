"use client";

import { nanoid } from "nanoid";
import { useEffect, useState } from "react";
import { useConfirm } from "@/components/confirm-dialog";
import { useI18n } from "@/components/i18n-provider";
import { PromptList } from "@/components/settings/prompt-list";
import { SettingsGroup } from "@/components/settings/section-header";
import { SettingsSelectTrigger } from "@/components/settings/settings-select";
import {
    SettingsRow,
    SettingsRows,
    SettingsRowsSkeleton,
} from "@/components/settings/toggle-row";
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
    PROMPT_PRESETS,
    titlePresetDescription,
    titlePresetName,
} from "@/lib/ai/prompt-presets";
import { toast } from "@/lib/toast";

interface CustomPrompt {
    id: string;
    name: string;
    prompt: string;
    createdAt: string;
}

type EditingPrompt = {
    id?: string;
    name: string;
    prompt: string;
};

/**
 * Title-generation prompt management. Owns:
 *  - Active prompt selector (chooses among presets + user customs).
 *  - Preset prompt list (read-only view of the shipped PROMPT_PRESETS).
 *  - Custom prompt CRUD with confirm-delete.
 *  - View dialog (read the full prompt text) and edit dialog
 *    (create / edit a custom prompt).
 *
 * Hoisted out of ProvidersSection because the AI providers list and
 * the prompt manager only share a tab bar; their data, dialogs, and
 * persistence calls are otherwise independent. Keeping them in one
 * 710-line component meant useState calls + effects + dialogs
 * cross-pollinating that didn't need to.
 *
 * Persists via PUT /api/settings/user, `titleGenerationPrompt` field.
 */
export function PromptManager() {
    const { t, locale } = useI18n();
    const confirm = useConfirm();
    const { isLoadingSettings, isSavingSettings, setIsLoadingSettings } =
        useSettings();
    const [selectedPromptId, setSelectedPromptId] = useState<string>("default");
    const [customPrompts, setCustomPrompts] = useState<CustomPrompt[]>([]);
    const [editingCustomPrompt, setEditingCustomPrompt] =
        useState<EditingPrompt | null>(null);
    const [viewingPromptId, setViewingPromptId] = useState<string | null>(null);

    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const response = await fetch("/api/settings/user");
                if (response.ok) {
                    const data = await response.json();
                    if (data.titleGenerationPrompt) {
                        const promptConfig = data.titleGenerationPrompt as {
                            selectedPrompt?: string;
                            customPrompts?: CustomPrompt[];
                        };
                        setSelectedPromptId(
                            promptConfig.selectedPrompt || "default",
                        );
                        setCustomPrompts(promptConfig.customPrompts || []);
                    } else {
                        setSelectedPromptId("default");
                        setCustomPrompts([]);
                    }
                }
            } catch (error) {
                console.error("Failed to fetch settings:", error);
            } finally {
                setIsLoadingSettings(false);
            }
        };
        fetchSettings();
    }, [setIsLoadingSettings]);

    const handlePromptSettingChange = async (config: {
        selectedPrompt: string;
        customPrompts: CustomPrompt[];
    }) => {
        try {
            const response = await fetch("/api/settings/user", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ titleGenerationPrompt: config }),
            });
            if (!response.ok) {
                throw new Error("Failed to save prompt settings");
            }
            toast.success(t("transcription.titlePrompts.saved"));
        } catch {
            toast.error(t("transcription.titlePrompts.saveFailed"));
        }
    };

    const handleSaveCustomPrompt = async (prompt: EditingPrompt) => {
        const isEdit = !!prompt.id;
        const newPrompt: CustomPrompt = {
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

        await handlePromptSettingChange({
            selectedPrompt: selectedPromptId,
            customPrompts: updatedPrompts,
        });
    };

    const handleDeleteCustomPrompt = (id: string) => {
        void confirm({
            title: t("transcription.promptDialog.deleteTitle"),
            description: t("transcription.promptDialog.deleteBody"),
            confirmLabel: t("transcription.promptDialog.deleteConfirm"),
            destructive: true,
            onConfirm: async () => {
                const updatedPrompts = customPrompts.filter((p) => p.id !== id);
                setCustomPrompts(updatedPrompts);
                const newSelectedPrompt =
                    selectedPromptId === id ? "default" : selectedPromptId;
                setSelectedPromptId(newSelectedPrompt);
                await handlePromptSettingChange({
                    selectedPrompt: newSelectedPrompt,
                    customPrompts: updatedPrompts,
                });
            },
        });
    };

    const viewingPreset = viewingPromptId
        ? PROMPT_PRESETS[viewingPromptId as keyof typeof PROMPT_PRESETS]
        : undefined;
    const viewingCustom = customPrompts.find((p) => p.id === viewingPromptId);

    const viewingText = viewingPreset?.prompt || viewingCustom?.prompt || "";

    const viewingName =
        (viewingPreset
            ? titlePresetName(viewingPreset.id, locale)
            : viewingCustom?.name) || t("transcription.promptDialog.prompt");

    const viewingDescription = viewingPreset
        ? titlePresetDescription(viewingPreset.id, locale)
        : t("transcription.promptDialog.customDescription");

    return (
        <SettingsGroup
            title={t("transcription.titlePrompts.title")}
            description={t("transcription.titlePrompts.description")}
        >
            {isLoadingSettings ? (
                <SettingsRowsSkeleton rows={1} />
            ) : (
                <SettingsRows>
                    <SettingsRow
                        label={t("transcription.titlePrompts.selectLabel")}
                        description={t(
                            "transcription.titlePrompts.selectDescription",
                        )}
                        controlId="selected-prompt"
                        control={
                            <Select
                                value={selectedPromptId}
                                onValueChange={(value) => {
                                    setSelectedPromptId(value);
                                    handlePromptSettingChange({
                                        selectedPrompt: value,
                                        customPrompts,
                                    });
                                }}
                                disabled={isSavingSettings}
                            >
                                <SettingsSelectTrigger id="selected-prompt">
                                    <SelectValue />
                                </SettingsSelectTrigger>
                                <SelectContent align="end">
                                    {Object.values(PROMPT_PRESETS).map(
                                        (preset) => (
                                            <SelectItem
                                                key={preset.id}
                                                value={preset.id}
                                            >
                                                {titlePresetName(
                                                    preset.id,
                                                    locale,
                                                )}
                                            </SelectItem>
                                        ),
                                    )}
                                    {customPrompts.map((prompt) => (
                                        <SelectItem
                                            key={prompt.id}
                                            value={prompt.id}
                                        >
                                            {t(
                                                "transcription.titlePrompts.customSuffix",
                                                { name: prompt.name },
                                            )}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        }
                    />
                </SettingsRows>
            )}

            <PromptList
                title={t("transcription.titlePrompts.builtInTitle")}
                items={Object.values(PROMPT_PRESETS).map((preset) => ({
                    id: preset.id,
                    name: titlePresetName(preset.id, locale),
                    description: titlePresetDescription(preset.id, locale),
                    active: selectedPromptId === preset.id,
                }))}
                onView={setViewingPromptId}
            />

            <PromptList
                title={t("transcription.titlePrompts.yoursTitle")}
                emptyText={t("transcription.titlePrompts.empty")}
                addLabel={t("transcription.promptList.newPrompt")}
                onAdd={() => setEditingCustomPrompt({ name: "", prompt: "" })}
                items={customPrompts.map((prompt) => ({
                    id: prompt.id,
                    name: prompt.name,
                    active: selectedPromptId === prompt.id,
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
                            {t("transcription.titlePrompts.dialogUse")}{" "}
                            <code className="px-1 py-0.5 bg-muted rounded">
                                {"{transcription}"}
                            </code>{" "}
                            {t(
                                "transcription.titlePrompts.dialogAsPlaceholder",
                            )}
                        </DialogDescription>
                        <div className="space-y-4 mt-4">
                            <div className="space-y-2">
                                <Label htmlFor="custom-prompt-name">
                                    {t("transcription.promptDialog.name")}
                                </Label>
                                <Input
                                    id="custom-prompt-name"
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
                                <Label htmlFor="custom-prompt-text">
                                    {t("transcription.promptDialog.prompt")}
                                </Label>
                                <textarea
                                    id="custom-prompt-text"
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
                                    placeholder={`You are a title generator for audio recordings. Generate a concise, descriptive title based on the transcription provided.

RULES (MUST FOLLOW):
1. Maximum 60 characters (strict limit)
2. No quotes, colons, semicolons, or special punctuation marks
3. Use title case (capitalize important words)
4. Focus on the main topic, subject, or action discussed
5. Remove filler words, greetings, and conversational fluff
6. Be specific and descriptive, not generic
7. If the transcription is very short or unclear, create a meaningful title based on context
8. Do not include timestamps, dates, or metadata
9. Do not use phrases like "Recording about" or "Discussion of"
10. Return ONLY the title text, nothing else

Transcription:
{transcription}

Generate the title now:`}
                                />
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
