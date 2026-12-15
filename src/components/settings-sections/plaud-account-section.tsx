"use client";

import { format, formatDistanceToNow, isThisYear } from "date-fns";
import { es as esDateLocale } from "date-fns/locale";
import { useCallback, useEffect, useState } from "react";
import { useConfirm } from "@/components/confirm-dialog";
import { useI18n } from "@/components/i18n-provider";
import {
    PlaudConnectDialog,
    type PlaudConnectIntent,
    type PlaudConnectView,
} from "@/components/plaud-connect/connect-dialog";
import { plaudServerName } from "@/components/plaud-connect/server-label";
import { SettingsGroup } from "@/components/settings/section-header";
import { SettingsCard } from "@/components/settings/settings-card";
import { DetailRow } from "@/components/settings/toggle-row";
import { Button } from "@/components/ui/button";
import { StatusDot } from "@/components/ui/status-dot";
import { getApiErrorMessage } from "@/lib/api-errors";
import type { UiLocale } from "@/lib/i18n/messages";
import { plaudConnectionBannerState } from "@/lib/plaud/connection-expiry";
import type { PlaudServerKey } from "@/lib/plaud/servers";
import { toast } from "@/lib/toast";

interface ConnectionInfo {
    connected: boolean;
    server?: PlaudServerKey;
    plaudEmail?: string | null;
    needsReconnect?: boolean;
    accessExpiresAt?: string | null;
    sessionExpiresAt?: string | null;
    autoRenews?: boolean;
    createdAt?: string;
    updatedAt?: string;
    apiBase?: string;
}

function formatEndDate(iso: string, locale: UiLocale): string {
    const date = new Date(iso);
    const options = locale === "es" ? { locale: esDateLocale } : {};
    return format(date, isThisYear(date) ? "MMM d" : "MMM d, yyyy", options);
}

interface PlaudAccountSectionProps {
    /**
     * Called after a successful first connect, reconnect or account
     * switch, in addition to this component's own `fetchConnection()`.
     * The settings page uses it to refresh server data (so the Library
     * shows the new connection) and start a sync.
     */
    onReconnected?: () => void;
    /**
     * Called after the user disconnects Plaud, so server-rendered views
     * drop the connection without a reload.
     */
    onDisconnected?: () => void;
    /**
     * When the server last recorded a successful sync (ISO string), or
     * null when never or unknown. Shown as "Last sync".
     */
    lastSyncAt?: string | null;
}

/**
 * Settings > Recorders > Sources: the Plaud account card. Connect,
 * reconnect and switch all open the one Connect Plaud dialog.
 */
export function PlaudAccountSection({
    onReconnected,
    onDisconnected,
    lastSyncAt = null,
}: PlaudAccountSectionProps = {}) {
    const { t, locale } = useI18n();
    const confirm = useConfirm();
    const [info, setInfo] = useState<ConnectionInfo | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [dialogMode, setDialogMode] = useState<{
        intent: PlaudConnectIntent;
        view: PlaudConnectView;
    }>({ intent: "connect", view: "main" });
    const openDialog = (intent: PlaudConnectIntent, view: PlaudConnectView) => {
        setDialogMode({ intent, view });
        setDialogOpen(true);
    };

    const fetchConnection = useCallback(async () => {
        try {
            const res = await fetch("/api/plaud/connection");
            if (!res.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        res,
                        t("account.plaud.loadFailed"),
                    ),
                );
            }
            const data: ConnectionInfo = await res.json();
            setInfo(data);
        } catch (error) {
            console.error("Failed to load Plaud connection:", error);
            setInfo({ connected: false });
        } finally {
            setIsLoading(false);
        }
    }, [t]);

    useEffect(() => {
        fetchConnection();
    }, [fetchConnection]);

    const disconnect = useCallback(async () => {
        const res = await fetch("/api/plaud/connection", { method: "DELETE" });
        if (!res.ok) {
            throw new Error(
                await getApiErrorMessage(
                    res,
                    t("account.plaud.disconnectFailed"),
                ),
            );
        }
    }, [t]);

    const handleConnected = useCallback(async () => {
        setDialogOpen(false);
        await fetchConnection();
        onReconnected?.();
    }, [fetchConnection, onReconnected]);

    if (isLoading) {
        return (
            <SettingsGroup
                title={t("account.plaud.title")}
                description={t("account.plaud.desc")}
            >
                <div
                    className="squircle h-52 animate-pulse rounded-[var(--radius-card)] border border-border bg-surface"
                    aria-busy="true"
                >
                    <span className="sr-only">
                        {t("account.plaud.loading")}
                    </span>
                </div>
            </SettingsGroup>
        );
    }

    const currentEmail = info?.plaudEmail ?? null;
    const accountName = currentEmail ? (
        <span className="font-medium text-strong">{currentEmail}</span>
    ) : (
        t("account.plaud.currentAccount")
    );

    const askDisconnect = () =>
        confirm({
            title: t("account.plaud.disconnectTitle"),
            description: (
                <p>
                    {t("account.plaud.disconnectFrom")} {accountName}.{" "}
                    {t("account.plaud.disconnectKeeps")}
                </p>
            ),
            confirmLabel: t("account.plaud.disconnect"),
            pendingLabel: t("account.plaud.disconnecting"),
            destructive: true,
            onConfirm: async () => {
                await disconnect();
                toast.success(t("account.plaud.disconnected"));
                onDisconnected?.();
                await fetchConnection();
            },
        });

    /*
     * Switch deletes the connection and its device rows before the new
     * sign-in, so the old account's recorders don't linger until the next
     * sync. Recordings live in their own table and stay.
     */
    const askSwitch = async () => {
        const confirmed = await confirm({
            title: t("account.plaud.switchTitle"),
            description: (
                <p>
                    {t("account.plaud.switchUnlinks")} {accountName}{" "}
                    {t("account.plaud.switchSo")}
                </p>
            ),
            confirmLabel: t("account.plaud.switch"),
            pendingLabel: t("account.plaud.unlinking"),
            errorMessage: t("account.plaud.unlinkFailed"),
            onConfirm: disconnect,
        });
        if (!confirmed) return;
        openDialog("switch", "main");
        await fetchConnection();
    };

    const connectionState = info?.connected
        ? plaudConnectionBannerState({
              needsReconnect: info.needsReconnect === true,
              sessionExpiresAt: info.sessionExpiresAt,
              now: Date.now(),
          })
        : null;
    const sessionEndsOn = info?.sessionExpiresAt
        ? formatEndDate(info.sessionExpiresAt, locale)
        : null;

    let status: { tone: "ready" | "working" | "attention"; text: string };
    if (connectionState === "reconnect") {
        status = {
            tone: "attention",
            text: t("account.plaud.statusReconnect"),
        };
    } else if (connectionState === "ending-soon") {
        status = {
            tone: "working",
            text: t("account.plaud.statusEndingSoon", {
                date: String(sessionEndsOn),
            }),
        };
    } else if (sessionEndsOn) {
        status = {
            tone: "ready",
            text: t("account.plaud.statusConnectedUntil", {
                date: sessionEndsOn,
            }),
        };
    } else {
        status = { tone: "ready", text: t("account.plaud.statusConnected") };
    }

    return (
        <SettingsGroup
            title={t("account.plaud.title")}
            description={t("account.plaud.desc")}
        >
            {info?.connected ? (
                <SettingsCard
                    className="pb-2"
                    title={t("account.plaud.cardTitle")}
                    description={
                        <span className="flex items-start gap-2">
                            <StatusDot tone={status.tone} className="mt-1.5" />
                            <span>{status.text}</span>
                        </span>
                    }
                    action={
                        <>
                            <Button
                                variant={
                                    connectionState === null ? "quiet" : "ink"
                                }
                                size="compact"
                                onClick={() => openDialog("reconnect", "main")}
                            >
                                {t("account.plaud.reconnect")}
                            </Button>
                            <Button
                                variant="quiet"
                                size="compact"
                                onClick={askDisconnect}
                            >
                                {t("account.plaud.disconnect")}
                            </Button>
                        </>
                    }
                >
                    <div className="flex flex-col divide-y divide-hairline border-t border-hairline">
                        <div className="flex items-center justify-between gap-4 py-1.25 text-ui">
                            <span className="shrink-0 text-subtle">
                                {t("account.plaud.signedInAs")}
                            </span>
                            <span className="flex min-w-0 items-center gap-1">
                                <span className="min-w-0 truncate font-medium text-strong">
                                    {currentEmail ?? (
                                        <span className="font-normal text-subtle">
                                            {t("account.plaud.notKnown")}
                                        </span>
                                    )}
                                </span>
                                <Button
                                    variant="ghost"
                                    size="compact"
                                    onClick={() => void askSwitch()}
                                    className="-mr-3 shrink-0 text-subtle hover:text-strong"
                                >
                                    {t("account.plaud.switch")}
                                </Button>
                            </span>
                        </div>
                        <DetailRow
                            label={t("account.plaud.server")}
                            value={plaudServerName(
                                info.server,
                                info.apiBase,
                                locale,
                            )}
                        />
                        {lastSyncAt && (
                            <DetailRow
                                label={t("account.plaud.lastSync")}
                                value={formatDistanceToNow(
                                    new Date(lastSyncAt),
                                    {
                                        addSuffix: true,
                                        locale:
                                            locale === "es"
                                                ? esDateLocale
                                                : undefined,
                                    },
                                )}
                            />
                        )}
                    </div>
                </SettingsCard>
            ) : (
                <SettingsCard
                    title={t("account.plaud.cardTitle")}
                    description={t("account.plaud.notConnected")}
                    action={
                        <>
                            <Button
                                variant="ink"
                                size="compact"
                                onClick={() => openDialog("connect", "main")}
                            >
                                {t("account.plaud.signIn")}
                            </Button>
                            <Button
                                variant="quiet"
                                size="compact"
                                onClick={() => openDialog("connect", "email")}
                            >
                                {t("account.plaud.otherWays")}
                            </Button>
                        </>
                    }
                />
            )}

            {/* Reconnect never deletes the connection first: the connect
                routes upsert, so backing out of the dialog leaves the
                current sign-in as it was. */}
            <PlaudConnectDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                intent={dialogMode.intent}
                initialView={dialogMode.view}
                account={
                    info?.connected
                        ? {
                              email: currentEmail,
                              server: info.server,
                              apiBase: info.apiBase,
                          }
                        : null
                }
                reason={
                    connectionState === "reconnect"
                        ? "signed-out"
                        : connectionState === "ending-soon"
                          ? "ending-soon"
                          : null
                }
                endsOn={sessionEndsOn}
                onConnected={() => void handleConnected()}
            />
        </SettingsGroup>
    );
}
