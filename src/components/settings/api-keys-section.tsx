"use client";

import { formatDistanceToNow } from "date-fns";
import { es as esDateLocale } from "date-fns/locale";
import { Plus } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import {
    type ApiKey,
    ApiKeyDialog,
} from "@/components/settings/api-key-dialog";
import { SettingsGroup } from "@/components/settings/section-header";
import { SettingsRowsSkeleton } from "@/components/settings/toggle-row";
import { Button } from "@/components/ui/button";
import { getApiErrorMessage } from "@/lib/api-errors";
import type { MessageKey, UiLocale } from "@/lib/i18n/messages";
import { toast } from "@/lib/toast";

type Translate = ReturnType<typeof useI18n>["t"];

const SCOPE_KEYS: Record<string, MessageKey> = {
    read: "api.keys.scopeRead",
};

function formatDate(value: string, locale: UiLocale): string {
    return new Date(value).toLocaleDateString(locale, {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}

function formatRelative(value: string, locale: UiLocale): string {
    return formatDistanceToNow(new Date(value), {
        addSuffix: true,
        ...(locale === "es" ? { locale: esDateLocale } : {}),
    });
}

/** "read" -> "Read"; several scopes join with "and". */
function formatScopes(scopes: string[], t: Translate): string {
    if (scopes.length === 0) return t("api.keys.noAccess");
    const labels = scopes.map((s) => {
        const key = SCOPE_KEYS[s];
        return key ? t(key) : s.charAt(0).toUpperCase() + s.slice(1);
    });
    return labels.join(t("api.keys.scopeJoin"));
}

export function ApiKeysSection() {
    const { t, locale } = useI18n();
    const [apiKeys, setApiKeys] = useState<ApiKey[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isCreateOpen, setIsCreateOpen] = useState(false);

    const refreshApiKeys = useCallback(async () => {
        try {
            const response = await fetch("/api/settings/api-keys");
            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        t("api.keys.fetchFailed"),
                    ),
                );
            }
            const data = (await response.json()) as { apiKeys: ApiKey[] };
            setApiKeys(data.apiKeys);
        } catch {
            toast.error(t("api.keys.loadFailed"));
        } finally {
            setIsLoading(false);
        }
    }, [t]);

    useEffect(() => {
        refreshApiKeys();
    }, [refreshApiKeys]);

    const handleRevoke = async (apiKeyId: string) => {
        try {
            const response = await fetch(`/api/settings/api-keys/${apiKeyId}`, {
                method: "DELETE",
            });
            if (!response.ok) {
                throw new Error(
                    await getApiErrorMessage(
                        response,
                        t("api.keys.revokeFailed"),
                    ),
                );
            }
            toast.success(t("api.keys.revokedToast"));
            await refreshApiKeys();
        } catch (error) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : t("api.keys.revokeFailed"),
            );
        }
    };

    return (
        <SettingsGroup
            title={t("api.keys.title")}
            description={t("api.keys.description")}
            action={
                <Button
                    variant="ink"
                    size="compact"
                    onClick={() => setIsCreateOpen(true)}
                >
                    <Plus />
                    {t("api.common.createKey")}
                </Button>
            }
        >
            {isLoading ? (
                <SettingsRowsSkeleton rows={2} />
            ) : apiKeys.length === 0 ? (
                <p className="border-y border-hairline py-4 text-ui text-subtle">
                    {t("api.keys.empty")}
                </p>
            ) : (
                <ul className="flex flex-col divide-y divide-hairline border-y border-hairline">
                    {apiKeys.map((apiKey) => (
                        <li
                            key={apiKey.id}
                            className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3.5"
                        >
                            <div className="flex min-w-0 flex-1 basis-48 flex-col gap-0.5">
                                <span className="truncate text-row font-semibold text-strong">
                                    {apiKey.name}
                                </span>
                                <span className="text-small leading-4 text-subtle">
                                    {formatScopes(apiKey.scopes, t)} ·{" "}
                                    <span className="font-mono">
                                        {apiKey.keyPrefix}
                                    </span>
                                </span>
                            </div>
                            <div className="flex w-44 shrink-0 flex-col gap-0.5 text-small leading-4 text-subtle">
                                <span>
                                    {apiKey.lastUsedAt
                                        ? t("api.keys.usedAgo", {
                                              when: formatRelative(
                                                  apiKey.lastUsedAt,
                                                  locale,
                                              ),
                                          })
                                        : t("api.keys.neverUsed")}
                                </span>
                                <span>
                                    {apiKey.expiresAt
                                        ? t("api.keys.expiresOn", {
                                              date: formatDate(
                                                  apiKey.expiresAt,
                                                  locale,
                                              ),
                                          })
                                        : t("api.keys.createdOn", {
                                              date: formatDate(
                                                  apiKey.createdAt,
                                                  locale,
                                              ),
                                          })}
                                </span>
                            </div>
                            <div className="ml-auto flex w-20 shrink-0 justify-end">
                                {apiKey.revokedAt ? (
                                    <span className="text-small leading-4 text-subtle">
                                        {t("api.keys.revoked")}
                                    </span>
                                ) : (
                                    <Button
                                        variant="ghost"
                                        size="compact"
                                        onClick={() => handleRevoke(apiKey.id)}
                                        aria-label={t("api.keys.revokeAria", {
                                            name: apiKey.name,
                                        })}
                                    >
                                        {t("api.keys.revoke")}
                                    </Button>
                                )}
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            <ApiKeyDialog
                open={isCreateOpen}
                onOpenChange={setIsCreateOpen}
                onCreated={(apiKey) =>
                    setApiKeys((current) => [apiKey, ...current])
                }
            />
        </SettingsGroup>
    );
}
