"use client";

import { formatDistanceToNow } from "date-fns";
import { es as esDateLocale } from "date-fns/locale";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useConfirm } from "@/components/confirm-dialog";
import { useI18n } from "@/components/i18n-provider";
import { SettingsGroup } from "@/components/settings/section-header";
import { SettingsRowsSkeleton } from "@/components/settings/toggle-row";
import { webhookEventLabel } from "@/components/settings/webhook-events";
import { Button } from "@/components/ui/button";
import { StatusDot } from "@/components/ui/status-dot";
import { translateMessage, type UiLocale } from "@/lib/i18n/messages";
import { toast } from "@/lib/toast";
import { WebhookDeliveriesDialog } from "./webhook-deliveries-dialog";
import { WebhookEditorDialog } from "./webhook-editor-dialog";
import { DEFAULT_WEBHOOK_EVENTS, type WebhookEndpoint } from "./webhook-types";

export function WebhooksSection() {
    const { t } = useI18n();
    const confirm = useConfirm();
    const [webhooks, setWebhooks] = useState<WebhookEndpoint[]>([]);
    const [events, setEvents] = useState<string[]>(DEFAULT_WEBHOOK_EVENTS);
    const [isLoading, setIsLoading] = useState(true);
    const [isEditorOpen, setIsEditorOpen] = useState(false);
    const [editingWebhook, setEditingWebhook] =
        useState<WebhookEndpoint | null>(null);
    const [deliveryWebhook, setDeliveryWebhook] =
        useState<WebhookEndpoint | null>(null);

    const refreshWebhooks = useCallback(async () => {
        try {
            const response = await fetch("/api/settings/webhooks");
            if (!response.ok) throw new Error(t("api.webhooks.fetchFailed"));
            const data = (await response.json()) as {
                webhooks: WebhookEndpoint[];
                events: string[];
            };
            setWebhooks(data.webhooks);
            setEvents(data.events);
        } catch {
            toast.error(t("api.webhooks.loadFailed"));
        } finally {
            setIsLoading(false);
        }
    }, [t]);

    useEffect(() => {
        refreshWebhooks();
    }, [refreshWebhooks]);

    const openEditor = (webhook: WebhookEndpoint | null) => {
        setEditingWebhook(webhook);
        setIsEditorOpen(true);
    };

    const handleDelete = (webhookId: string) => {
        void confirm({
            title: t("api.webhooks.deleteTitle"),
            description: t("api.webhooks.deleteBody"),
            confirmLabel: t("api.webhooks.deleteConfirm"),
            pendingLabel: t("api.webhooks.deletePending"),
            destructive: true,
            onConfirm: async () => {
                const response = await fetch(
                    `/api/settings/webhooks/${webhookId}`,
                    { method: "DELETE" },
                );
                if (!response.ok) {
                    throw new Error(t("api.webhooks.deleteFailed"));
                }
                toast.success(t("api.webhooks.deleted"));
                await refreshWebhooks();
            },
            errorMessage: t("api.webhooks.deleteFailed"),
        });
    };

    return (
        <SettingsGroup
            title={t("api.webhooks.title")}
            description={t("api.webhooks.description")}
            action={
                <Button
                    variant="quiet"
                    size="compact"
                    onClick={() => openEditor(null)}
                >
                    <Plus />
                    {t("api.editor.addTitle")}
                </Button>
            }
        >
            {isLoading ? (
                <SettingsRowsSkeleton rows={1} />
            ) : webhooks.length === 0 ? (
                <p className="border-y border-hairline py-4 text-ui text-subtle">
                    {t("api.webhooks.empty")}
                </p>
            ) : (
                <ul className="flex flex-col divide-y divide-hairline border-y border-hairline">
                    {webhooks.map((webhook) => (
                        <WebhookRow
                            key={webhook.id}
                            webhook={webhook}
                            onEdit={openEditor}
                            onDelete={handleDelete}
                            onShowDeliveries={setDeliveryWebhook}
                        />
                    ))}
                </ul>
            )}

            <WebhookEditorDialog
                open={isEditorOpen}
                onOpenChange={setIsEditorOpen}
                editingWebhook={editingWebhook}
                events={events}
                onSaved={refreshWebhooks}
            />

            <WebhookDeliveriesDialog
                webhook={deliveryWebhook}
                onClose={() => setDeliveryWebhook(null)}
            />
        </SettingsGroup>
    );
}

/** "A transcript is ready · A summary is ready and 2 more". */
function eventsSummary(events: string[], locale: UiLocale): string {
    const labels = events.map((event) => webhookEventLabel(event, locale));
    if (labels.length <= 3) return labels.join(" · ");
    return translateMessage(locale, "api.webhooks.andMore", {
        events: labels.slice(0, 2).join(" · "),
        count: labels.length - 2,
    });
}

function deliveryLine(webhook: WebhookEndpoint, locale: UiLocale): string {
    if (!webhook.lastDeliveryAt) {
        return translateMessage(locale, "api.webhooks.neverDelivered");
    }
    const when = formatDistanceToNow(new Date(webhook.lastDeliveryAt), {
        addSuffix: true,
        ...(locale === "es" ? { locale: esDateLocale } : {}),
    });
    return translateMessage(
        locale,
        webhook.lastDeliveryStatus === "failed"
            ? "api.webhooks.lastDeliveryFailed"
            : "api.webhooks.lastDelivered",
        { when },
    );
}

/**
 * One row in the webhook list. Pure presentation -- all mutation goes
 * through the callbacks the parent owns.
 */
function WebhookRow({
    webhook,
    onEdit,
    onDelete,
    onShowDeliveries,
}: {
    webhook: WebhookEndpoint;
    onEdit: (webhook: WebhookEndpoint) => void;
    onDelete: (webhookId: string) => void;
    onShowDeliveries: (webhook: WebhookEndpoint) => void;
}) {
    const { t, locale } = useI18n();
    const tone = !webhook.enabled
        ? "idle"
        : webhook.lastDeliveryStatus === "failed"
          ? "attention"
          : "ready";
    return (
        <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5">
            <div className="flex min-w-0 flex-1 basis-64 items-center gap-4">
                <StatusDot tone={tone} />
                <div className="flex min-w-0 flex-col gap-0.5">
                    {webhook.description && (
                        <span className="truncate text-row font-semibold text-strong">
                            {webhook.description}
                        </span>
                    )}
                    <span className="truncate font-mono text-small leading-4 text-strong">
                        {webhook.url}
                    </span>
                    <span className="text-small leading-4 text-subtle">
                        {webhook.enabled ? "" : t("api.webhooks.pausedPrefix")}
                        {eventsSummary(webhook.events, locale)}
                    </span>
                </div>
            </div>
            <span className="text-small leading-4 text-subtle">
                {deliveryLine(webhook, locale)}
            </span>
            <div className="flex shrink-0 items-center gap-1">
                <Button
                    variant="ghost"
                    size="compact"
                    onClick={() => onShowDeliveries(webhook)}
                >
                    {t("api.deliveries.title")}
                </Button>
                <Button
                    variant="ghost"
                    size="icon-compact"
                    onClick={() => onEdit(webhook)}
                    aria-label={t("api.webhooks.editAria")}
                >
                    <Pencil />
                </Button>
                <Button
                    variant="ghost"
                    size="icon-compact"
                    onClick={() => onDelete(webhook.id)}
                    aria-label={t("api.webhooks.deleteConfirm")}
                >
                    <Trash2 />
                </Button>
            </div>
        </li>
    );
}
