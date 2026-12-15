"use client";

import { Info, KeyRound, Monitor, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useConfirm } from "@/components/confirm-dialog";
import { useI18n } from "@/components/i18n-provider";
import { AddProviderDialog } from "@/components/settings/add-provider-dialog";
import { EditProviderDialog } from "@/components/settings/edit-provider-dialog";
import { OptionCard, OptionCardGroup } from "@/components/settings/option-card";
import {
    credentialsInOrder,
    fetchProviders,
    isLocalProvider,
    providerSummaryLine,
    saveDefaultSummaries,
} from "@/components/settings/provider-actions";
import { SettingsGroup } from "@/components/settings/section-header";
import { SettingsCard } from "@/components/settings/settings-card";
import { Button } from "@/components/ui/button";
import { supportsEnhancement } from "@/lib/ai/provider-presets";
import { toast } from "@/lib/toast";

/** A row in the AI Providers list, as returned by `/api/settings/ai/providers`. */
export interface Provider {
    id: string;
    provider: string;
    baseUrl: string | null;
    defaultModel: string | null;
    transcriptionStyle?: string | null;
    transcriptionModel?: string | null;
    enhancementModel?: string | null;
    isDefaultTranscription: boolean;
    isDefaultEnhancement: boolean;
    createdAt: Date;
    managed?: boolean;
    includedSeconds?: number;
    available?: boolean;
}

interface ProvidersSectionProps {
    /** The provider list, or null while it is still loading. */
    providers: Provider[] | null;
    /** Receives the list re-read from the server after an add, edit, delete or default change. */
    onProvidersChange: (providers: Provider[]) => void;
    /** True when the list could not be loaded; shows an error with `onRetry`. */
    loadFailed?: boolean;
    /** Retries loading the list after `loadFailed`. */
    onRetry?: () => void;
    isHosted?: boolean;
}

/**
 * The provider that actually writes summaries and titles, matching
 * `generate-summary`: the flagged enhancement default if it can chat,
 * otherwise the oldest provider that can.
 */
function summariesProviderId(providers: Provider[]): string | undefined {
    const capable = credentialsInOrder(providers).filter((p) =>
        supportsEnhancement(p.provider),
    );
    return (capable.find((p) => p.isDefaultEnhancement) ?? capable[0])?.id;
}

/**
 * The user's own AI providers: one list shared by transcription and
 * summaries. Each provider is an option card; the selected one writes
 * summaries and titles. Adding, editing and deleting happen here; the
 * transcription choice lives on the Transcription page.
 *
 * Mynah (the managed provider) is transcription only and never appears
 * here.
 */
export function ProvidersSection({
    providers,
    onProvidersChange,
    loadFailed = false,
    onRetry,
    isHosted = false,
}: ProvidersSectionProps) {
    const { t } = useI18n();
    const confirm = useConfirm();
    const [isAddProviderOpen, setIsAddProviderOpen] = useState(false);
    const [isEditProviderOpen, setIsEditProviderOpen] = useState(false);
    const [editingProvider, setEditingProvider] = useState<Provider | null>(
        null,
    );
    const [deletingId, setDeletingId] = useState<string | null>(null);

    const refreshProviders = async () => {
        try {
            onProvidersChange(await fetchProviders());
        } catch {
            toast.error(t("providers.section.refreshFailed"));
        }
    };

    const handleEdit = (provider: Provider) => {
        setEditingProvider(provider);
        setIsEditProviderOpen(true);
    };

    const handleSelectForSummaries = (providerId: string) => {
        if (!providers) return;
        const provider = providers.find((p) => p.id === providerId);
        if (!provider) return;
        const previous = providers;
        onProvidersChange(
            providers.map((p) => ({
                ...p,
                isDefaultEnhancement: p.id === providerId,
            })),
        );
        void (async () => {
            try {
                await saveDefaultSummaries(provider);
                await refreshProviders();
            } catch (e) {
                onProvidersChange(previous);
                toast.error(
                    e instanceof Error
                        ? e.message
                        : t("providers.section.updateFailed"),
                );
            }
        })();
    };

    const handleDelete = (id: string) => {
        void confirm({
            title: t("providers.section.deleteTitle"),
            description: t("providers.section.deleteBody"),
            confirmLabel: t("providers.section.deleteConfirm"),
            pendingLabel: t("recording.delete.deleting"),
            destructive: true,
            onConfirm: async () => {
                setDeletingId(id);
                try {
                    const response = await fetch(
                        `/api/settings/ai/providers/${id}`,
                        { method: "DELETE" },
                    );
                    if (!response.ok) {
                        const error = (await response.json()) as {
                            error?: string;
                        };
                        throw new Error(
                            error.error || t("providers.section.deleteFailed"),
                        );
                    }
                    toast.success(t("providers.section.deleted"));
                    await refreshProviders();
                } finally {
                    setDeletingId(null);
                }
            },
        });
    };

    const credentials = providers ? credentialsInOrder(providers) : [];
    const selectedId = providers ? summariesProviderId(providers) : undefined;

    return (
        <>
            <SettingsGroup
                title={t("providers.section.title")}
                description={t("providers.section.description")}
                action={
                    <Button
                        variant="ink"
                        size="compact"
                        onClick={() => setIsAddProviderOpen(true)}
                    >
                        <Plus />
                        {t("providers.section.add")}
                    </Button>
                }
            >
                {providers === null &&
                    (loadFailed ? (
                        <SettingsCard
                            title={t("providers.section.loadFailed")}
                            action={
                                onRetry && (
                                    <Button
                                        variant="quiet"
                                        size="compact"
                                        onClick={onRetry}
                                    >
                                        {t("overview.tryAgain")}
                                    </Button>
                                )
                            }
                        />
                    ) : (
                        <ProvidersListSkeleton />
                    ))}

                {providers !== null && credentials.length === 0 && (
                    <SettingsCard
                        title={t("providers.section.emptyTitle")}
                        description={t("providers.section.emptyDescription")}
                    />
                )}

                {credentials.length > 0 && (
                    <OptionCardGroup
                        label={t("providers.section.groupLabel")}
                        value={selectedId}
                        onValueChange={handleSelectForSummaries}
                    >
                        {credentials.map((provider) => {
                            const canSummarize = supportsEnhancement(
                                provider.provider,
                            );
                            const details = [
                                providerSummaryLine(provider),
                                canSummarize
                                    ? null
                                    : t("providers.section.transcribesOnly"),
                                provider.isDefaultTranscription
                                    ? t(
                                          "providers.section.usedForTranscription",
                                      )
                                    : null,
                            ]
                                .filter(Boolean)
                                .join(" · ");
                            return (
                                <OptionCard
                                    key={provider.id}
                                    value={provider.id}
                                    selected={provider.id === selectedId}
                                    disabled={!canSummarize}
                                    icon={
                                        isLocalProvider(provider)
                                            ? Monitor
                                            : KeyRound
                                    }
                                    title={provider.provider}
                                    description={details || undefined}
                                    onSelect={handleSelectForSummaries}
                                    actions={
                                        <>
                                            <Button
                                                variant="ghost"
                                                size="icon-compact"
                                                onClick={() =>
                                                    handleEdit(provider)
                                                }
                                                aria-label={t(
                                                    "providers.section.editAria",
                                                    { name: provider.provider },
                                                )}
                                            >
                                                <Pencil />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon-compact"
                                                onClick={() =>
                                                    handleDelete(provider.id)
                                                }
                                                disabled={
                                                    deletingId === provider.id
                                                }
                                                aria-label={t(
                                                    "providers.section.deleteAria",
                                                    { name: provider.provider },
                                                )}
                                            >
                                                <Trash2 />
                                            </Button>
                                        </>
                                    }
                                />
                            );
                        })}
                    </OptionCardGroup>
                )}

                <div className="squircle flex gap-3.5 rounded-[var(--radius-card)] bg-quiet px-4.5 py-4">
                    <Info
                        className="mt-0.5 size-4.5 shrink-0 text-foreground"
                        aria-hidden="true"
                    />
                    <div className="flex flex-col gap-0.75">
                        <p className="text-ui font-semibold text-strong">
                            {t("providers.section.whatGetsSentTitle")}
                        </p>
                        <p className="text-ui leading-5 text-subtle">
                            {t("providers.section.whatGetsSentBody")}
                        </p>
                    </div>
                </div>
            </SettingsGroup>

            <AddProviderDialog
                open={isAddProviderOpen}
                onOpenChange={setIsAddProviderOpen}
                isHosted={isHosted}
                providers={providers ?? []}
                onSuccess={() => {
                    setIsAddProviderOpen(false);
                    refreshProviders();
                }}
            />

            <EditProviderDialog
                open={isEditProviderOpen}
                onOpenChange={setIsEditProviderOpen}
                provider={editingProvider}
                isHosted={isHosted}
                providers={providers ?? []}
                onSuccess={() => {
                    setIsEditProviderOpen(false);
                    refreshProviders();
                }}
            />
        </>
    );
}

function ProvidersListSkeleton() {
    const { t } = useI18n();
    return (
        <output
            className="flex flex-col gap-3"
            aria-busy="true"
            aria-label={t("providers.section.loadingAria")}
        >
            <div className="squircle h-21 animate-pulse rounded-[var(--radius-card)] border border-border bg-surface" />
            <div className="squircle h-21 animate-pulse rounded-[var(--radius-card)] border border-border bg-surface" />
        </output>
    );
}
