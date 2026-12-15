"use client";

import { Lock, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useConfirm } from "@/components/confirm-dialog";
import { useI18n } from "@/components/i18n-provider";
import {
    DialogHeading,
    dialogInputClass,
    InfoNote,
    monoInputClass,
    settingsDialogClass,
} from "@/components/settings/form-controls";
import {
    AddressRow,
    EnhancementModelPicker,
    providerRemovalCopy,
    summariesProviderId,
    TranscriptionStyleSelect,
    UseItForRows,
    WhatGetsSentNote,
} from "@/components/settings/provider-form";
import { TranscriptionModelPicker } from "@/components/settings/transcription-model-picker";
import type { Provider } from "@/components/settings-sections/providers-section";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field, FieldError, FieldInput } from "@/components/ui/field";
import {
    findPreset,
    getTranscriptionStyle,
    isLocalPreset,
    supportsEnhancement,
    type TranscriptionStyle,
} from "@/lib/ai/provider-presets";
import { getApiErrorMessage, parseApiError } from "@/lib/api-errors";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

type EditableProvider = Pick<
    Provider,
    | "id"
    | "provider"
    | "baseUrl"
    | "defaultModel"
    | "transcriptionStyle"
    | "transcriptionModel"
    | "enhancementModel"
    | "isDefaultTranscription"
    | "isDefaultEnhancement"
>;

interface EditProviderDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    provider: EditableProvider | null;
    /** Called after a save or a delete, so the parent can re-read the list. */
    onSuccess: () => void;
    /**
     * When true, a saved LM Studio / Ollama provider gets a note that the
     * hosted app can't reach it. The server rejects loopback addresses.
     */
    isHosted?: boolean;
    /** The user's providers, to name defaults and what a delete changes. */
    providers?: Provider[];
}

interface FormErrors {
    apiKey?: string;
    baseUrl?: string;
    transcriptionStyle?: string;
    form?: string;
}

type Translate = ReturnType<typeof useI18n>["t"];

function roleLine(
    provider: EditableProvider,
    providers: Provider[],
    t: Translate,
): string {
    const transcribes = provider.isDefaultTranscription;
    const summarizes = summariesProviderId(providers) === provider.id;
    if (transcribes && summarizes) {
        return t("providers.edit.roleBoth");
    }
    if (transcribes) return t("providers.edit.roleTranscription");
    if (summarizes) return t("providers.edit.roleSummaries");
    return t("providers.edit.roleNone");
}

/**
 * Edit a saved provider: the key stays hidden ("Saved key, hidden") until
 * replaced, the address and model can change, and the defaults for
 * transcription and summaries are set here. Delete sits on the left and
 * asks first, saying what stops working.
 */
export function EditProviderDialog({
    open,
    onOpenChange,
    provider,
    onSuccess,
    isHosted = false,
    providers = [],
}: EditProviderDialogProps) {
    const { t, locale } = useI18n();
    const confirm = useConfirm();
    const [replacingKey, setReplacingKey] = useState(false);
    const [apiKey, setApiKey] = useState("");
    const [baseUrl, setBaseUrl] = useState("");
    const [transcriptionStyle, setTranscriptionStyle] =
        useState<TranscriptionStyle>("whisper");
    const [model, setModel] = useState("");
    const [enhancementModel, setEnhancementModel] = useState("");
    const [useTranscription, setUseTranscription] = useState(false);
    const [useSummaries, setUseSummaries] = useState(false);
    const [errors, setErrors] = useState<FormErrors>({});
    const [saving, setSaving] = useState(false);

    const known: Provider[] =
        providers.length > 0
            ? providers
            : provider
              ? [{ ...provider, createdAt: new Date(0) }]
              : [];

    // biome-ignore lint/correctness/useExhaustiveDependencies: seed once per open, not on every list refresh
    useEffect(() => {
        if (!open || !provider) return;
        setReplacingKey(false);
        setApiKey("");
        setBaseUrl(provider.baseUrl ?? "");
        setTranscriptionStyle(
            getTranscriptionStyle(
                provider.provider,
                provider.transcriptionStyle,
            ),
        );
        setModel(provider.transcriptionModel ?? provider.defaultModel ?? "");
        setEnhancementModel(provider.enhancementModel ?? "");
        setUseTranscription(provider.isDefaultTranscription);
        setUseSummaries(
            supportsEnhancement(provider.provider) &&
                summariesProviderId(known) === provider.id,
        );
        setErrors({});
    }, [open, provider]);

    if (!provider) return null;

    const name = provider.provider;
    const legacyLocal = isHosted && isLocalPreset(name);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (replacingKey && !apiKey.trim()) {
            setErrors({ apiKey: t("providers.edit.newKeyRequired") });
            return;
        }
        setSaving(true);
        setErrors({});
        try {
            const trimmedModel = model.trim() || null;
            const trimmedEnhancementModel = supportsEnhancement(name)
                ? enhancementModel.trim() || null
                : null;
            const response = await fetch(
                `/api/settings/ai/providers/${provider.id}`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        baseUrl: baseUrl.trim() || null,
                        defaultModel: trimmedModel,
                        transcriptionStyle,
                        transcriptionModel: trimmedModel,
                        enhancementModel: trimmedEnhancementModel,
                        isDefaultTranscription: useTranscription,
                        isDefaultEnhancement:
                            useSummaries && supportsEnhancement(name),
                        ...(replacingKey && apiKey.trim()
                            ? { apiKey: apiKey.trim() }
                            : {}),
                    }),
                },
            );
            if (!response.ok) {
                const body = await parseApiError(response);
                if (body.details?.field === "baseUrl") {
                    setErrors({ baseUrl: body.error });
                } else if (body.details?.field === "transcriptionStyle") {
                    setErrors({ transcriptionStyle: body.error });
                } else {
                    setErrors({
                        form: body.error || t("providers.edit.couldNotSave"),
                    });
                }
                return;
            }
            toast.success(t("providers.edit.saved"));
            onSuccess();
            onOpenChange(false);
        } catch {
            setErrors({
                form: t("providers.form.unreachable"),
            });
        } finally {
            setSaving(false);
        }
    };

    const remove = () => {
        void confirm({
            title: t("providers.edit.deleteTitle", { name }),
            description: (
                <>
                    <span className="font-medium text-strong">{name}</span>{" "}
                    {t("providers.edit.deleteBody")}{" "}
                    {providerRemovalCopy(
                        { ...provider, createdAt: new Date(0) },
                        known,
                        locale,
                    )}
                </>
            ),
            confirmLabel: t("providers.edit.deleteConfirm"),
            pendingLabel: t("recording.delete.deleting"),
            destructive: true,
            onConfirm: async () => {
                const response = await fetch(
                    `/api/settings/ai/providers/${provider.id}`,
                    { method: "DELETE" },
                );
                if (!response.ok) {
                    throw new Error(
                        await getApiErrorMessage(
                            response,
                            t("providers.edit.deleteFailed", { name }),
                        ),
                    );
                }
                toast.success(t("providers.edit.deleted", { name }));
                onOpenChange(false);
                onSuccess();
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className={settingsDialogClass}>
                <form
                    onSubmit={submit}
                    noValidate
                    className="flex flex-col gap-5"
                >
                    <DialogHeading
                        title={name}
                        description={roleLine(provider, known, t)}
                    />

                    {legacyLocal && (
                        <InfoNote title={t("providers.edit.hostedLocalTitle")}>
                            {t("providers.edit.hostedLocalBody", { name })}
                        </InfoNote>
                    )}

                    <Field
                        label={t("providers.form.apiKey")}
                        error={errors.apiKey}
                        hint={
                            replacingKey
                                ? undefined
                                : t("providers.edit.keyHint")
                        }
                    >
                        {replacingKey ? (
                            <div className="flex flex-col gap-1.5">
                                <FieldInput
                                    type="password"
                                    autoComplete="off"
                                    spellCheck={false}
                                    autoFocus
                                    placeholder={
                                        findPreset(name)?.placeholder ??
                                        t("providers.edit.newKeyPlaceholder")
                                    }
                                    value={apiKey}
                                    disabled={saving}
                                    onChange={(e) => setApiKey(e.target.value)}
                                    className={cn(
                                        dialogInputClass,
                                        monoInputClass,
                                    )}
                                />
                                <button
                                    type="button"
                                    className="w-fit text-small text-subtle underline-offset-2 outline-none hover:text-strong hover:underline focus-visible:underline"
                                    onClick={() => {
                                        setReplacingKey(false);
                                        setApiKey("");
                                        setErrors((current) => ({
                                            ...current,
                                            apiKey: undefined,
                                        }));
                                    }}
                                >
                                    {t("providers.edit.keepSavedKey")}
                                </button>
                            </div>
                        ) : (
                            <div className="squircle flex h-10 items-center gap-2 rounded-[var(--radius-inner)] border border-border bg-surface pr-1 pl-3 dark:bg-night">
                                <Lock
                                    aria-hidden="true"
                                    className="size-3.5 shrink-0 text-muted-foreground"
                                />
                                <span className="min-w-0 flex-1 text-ui text-subtle">
                                    {t("providers.edit.savedKeyHidden")}
                                </span>
                                <Button
                                    type="button"
                                    variant="quiet"
                                    size="compact"
                                    onClick={() => setReplacingKey(true)}
                                    disabled={saving}
                                >
                                    {t("providers.edit.replace")}
                                </Button>
                            </div>
                        )}
                    </Field>

                    <AddressRow
                        value={baseUrl}
                        onChange={(value) => {
                            setBaseUrl(value);
                            setErrors((c) => ({ ...c, baseUrl: undefined }));
                        }}
                        error={errors.baseUrl}
                        disabled={saving}
                    />

                    <TranscriptionStyleSelect
                        value={transcriptionStyle}
                        onChange={(next) => {
                            setTranscriptionStyle(next);
                            setErrors((c) => ({
                                ...c,
                                transcriptionStyle: undefined,
                            }));
                        }}
                        disabled={saving}
                        error={errors.transcriptionStyle}
                    />

                    <TranscriptionModelPicker
                        preset={findPreset(name)}
                        apiKey={apiKey}
                        baseUrl={baseUrl}
                        value={model}
                        onChange={setModel}
                        disabled={saving}
                        label={
                            supportsEnhancement(name)
                                ? t("providers.add.transcriptionModel")
                                : t("providers.form.model")
                        }
                    />

                    {supportsEnhancement(name) && (
                        <EnhancementModelPicker
                            preset={findPreset(name)}
                            value={enhancementModel}
                            onChange={setEnhancementModel}
                            disabled={saving}
                        />
                    )}

                    <UseItForRows
                        providerName={name}
                        providers={known}
                        providerId={provider.id}
                        transcription={useTranscription}
                        summaries={useSummaries}
                        onTranscriptionChange={setUseTranscription}
                        onSummariesChange={setUseSummaries}
                        disabled={saving}
                    />

                    <WhatGetsSentNote
                        providerName={name}
                        transcription={useTranscription}
                        summaries={useSummaries && supportsEnhancement(name)}
                    />

                    {errors.form && (
                        <FieldError role="alert">{errors.form}</FieldError>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <Button
                            type="button"
                            variant="ghost"
                            size="dialog"
                            className="-ml-3 px-3"
                            onClick={remove}
                            disabled={saving}
                        >
                            <Trash2 />
                            {t("providers.edit.deleteConfirm")}
                        </Button>
                        <div className="flex gap-2">
                            <Button
                                type="button"
                                variant="bordered"
                                size="dialog"
                                onClick={() => onOpenChange(false)}
                                disabled={saving}
                            >
                                {t("providers.form.cancel")}
                            </Button>
                            <Button
                                type="submit"
                                variant="ink"
                                size="dialog"
                                disabled={saving}
                            >
                                {saving
                                    ? t("providers.edit.saving")
                                    : t("providers.edit.saveChanges")}
                            </Button>
                        </div>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
