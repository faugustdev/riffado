"use client";

import { useCallback, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { SettingsSelectTrigger } from "@/components/settings/settings-select";
import { Button } from "@/components/ui/button";
import { Field, FieldInput } from "@/components/ui/field";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectValue,
} from "@/components/ui/select";
import {
    DEFAULT_SERVER_KEY,
    PLAUD_SERVERS,
    type PlaudServerKey,
    plaudServerLabel,
} from "@/lib/plaud/servers";
import {
    announceConnected,
    type ConnectFailure,
    failureFromError,
    failureFromResponse,
    postJson,
} from "./connect-request";
import { ConnectErrorNotice, inlineLinkClass } from "./dialog-parts";

const WHY_ISSUE_URL = "https://github.com/riffado/riffado/issues/65";

function pasteGuideHosts(serverKey: PlaudServerKey): {
    webHost: string;
    webOrigin: string;
    apiHint: string;
} {
    if (serverKey === "cn") {
        return {
            webHost: "web.plaud.cn",
            webOrigin: "https://web.plaud.cn",
            apiHint: "api*.plaud.cn",
        };
    }
    return {
        webHost: "web.plaud.ai",
        webOrigin: "https://web.plaud.ai",
        apiHint: "api*.plaud.ai",
    };
}

interface PasteTokenViewProps {
    onConnected: () => void;
    onUseConnector: () => void;
    onUseEmail: () => void;
    /** Preselects the region, e.g. the stored account's server on reconnect. */
    defaultServer?: PlaudServerKey;
    defaultCustomApiBase?: string;
}

/**
 * Manual fallback: paste the `pld_ut` cookie from a signed-in Plaud web
 * session. The connect route rejects workspace tokens and explains why,
 * and its message shows above the button.
 */
export function PasteTokenView({
    onConnected,
    onUseConnector,
    onUseEmail,
    defaultServer = DEFAULT_SERVER_KEY,
    defaultCustomApiBase = "",
}: PasteTokenViewProps) {
    const { t, locale } = useI18n();
    const [token, setToken] = useState("");
    const [serverKey, setServerKey] = useState<PlaudServerKey>(defaultServer);
    const [customApiBase, setCustomApiBase] = useState(defaultCustomApiBase);
    const [isLoading, setIsLoading] = useState(false);
    const [tokenError, setTokenError] = useState<string | null>(null);
    const [customError, setCustomError] = useState<string | null>(null);
    const [failure, setFailure] = useState<ConnectFailure | null>(null);

    const apiBase =
        serverKey === "custom"
            ? customApiBase.trim()
            : PLAUD_SERVERS[serverKey].apiBase;
    const { webHost, webOrigin, apiHint } = pasteGuideHosts(serverKey);
    const isChina = serverKey === "cn";

    const submit = useCallback(async () => {
        const trimmed = token.trim().replace(/^Bearer\s+/i, "");
        const missingToken = !trimmed;
        const missingCustom = serverKey === "custom" && !apiBase;
        setTokenError(missingToken ? t("connect.token.tokenRequired") : null);
        setCustomError(
            missingCustom ? t("connect.token.customUrlRequired") : null,
        );
        if (missingToken || missingCustom) return;
        setFailure(null);
        setIsLoading(true);
        try {
            const res = await postJson("/api/plaud/auth/connect-token", {
                accessToken: trimmed,
                apiBase,
                source: "paste",
            });
            if (!res.ok) {
                setFailure(
                    await failureFromResponse(
                        res,
                        t("connect.token.connectFailed"),
                        "connect Plaud via pasted access token",
                    ),
                );
                return;
            }
            await announceConnected(res, locale);
            onConnected();
        } catch (err) {
            setFailure(failureFromError(err, t("connect.token.connectFailed")));
        } finally {
            setIsLoading(false);
        }
    }, [token, apiBase, serverKey, onConnected, t, locale]);

    return (
        <form
            noValidate
            className="flex flex-col gap-5 px-6 pt-6 pb-6"
            onSubmit={(e) => {
                e.preventDefault();
                void submit();
            }}
        >
            {isChina ? (
                <p className="text-small text-subtle">
                    {t("connect.token.chinaNotice", { webHost })}
                </p>
            ) : (
                <div className="squircle flex flex-col gap-1 rounded-[var(--radius-inner)] bg-quiet px-3.5 py-3">
                    <p className="text-small font-medium text-strong">
                        {t("connect.token.longerTitle")}
                    </p>
                    <p className="text-small text-subtle">
                        {t("connect.token.longerBody")}{" "}
                        <button
                            type="button"
                            onClick={onUseConnector}
                            className={inlineLinkClass}
                        >
                            {t("connect.token.useSignIn")}
                        </button>{" "}
                        {t("connect.token.or")}{" "}
                        <button
                            type="button"
                            onClick={onUseEmail}
                            className={inlineLinkClass}
                        >
                            {t("connect.token.useEmailCode")}
                        </button>
                    </p>
                </div>
            )}

            <div className="flex flex-col gap-2">
                <Field
                    id="plaud-region"
                    label={t("connect.token.regionLabel")}
                    hint={
                        <>
                            {t("connect.token.regionHintBefore")}{" "}
                            <span className="font-mono">{apiHint}</span>{" "}
                            {t("connect.token.regionHintAfter")}
                        </>
                    }
                >
                    <Select
                        value={serverKey}
                        onValueChange={(value) => {
                            setServerKey(value as PlaudServerKey);
                            setCustomError(null);
                        }}
                        disabled={isLoading}
                    >
                        <SettingsSelectTrigger
                            id="plaud-region"
                            className="h-11 w-full data-[size=default]:h-11"
                            aria-describedby="plaud-region-message"
                        >
                            <SelectValue />
                        </SettingsSelectTrigger>
                        <SelectContent>
                            {(
                                Object.keys(PLAUD_SERVERS) as PlaudServerKey[]
                            ).map((key) => (
                                <SelectItem key={key} value={key}>
                                    {plaudServerLabel(key, locale)}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </Field>
                {serverKey === "custom" && (
                    <Field
                        id="plaud-custom-api"
                        label={t("connect.token.customApiLabel")}
                        error={customError}
                    >
                        <FieldInput
                            type="url"
                            placeholder="https://api-xxx.plaud.ai"
                            value={customApiBase}
                            onChange={(e) => {
                                setCustomApiBase(e.target.value);
                                setCustomError(null);
                            }}
                            disabled={isLoading}
                            className="font-mono sm:text-small"
                        />
                    </Field>
                )}
            </div>

            <Field
                id="plaud-access-token"
                label={t("connect.token.accessTokenLabel")}
                hint={
                    isChina
                        ? t("connect.token.copyFromSession", { webHost })
                        : t("connect.token.copyFromSessionEncrypted", {
                              webHost,
                          })
                }
                error={tokenError}
            >
                <textarea
                    id="plaud-access-token"
                    placeholder="eyJhbGciOi…"
                    value={token}
                    onChange={(e) => {
                        setToken(e.target.value);
                        setTokenError(null);
                    }}
                    disabled={isLoading}
                    rows={4}
                    spellCheck={false}
                    autoCorrect="off"
                    autoCapitalize="off"
                    className="squircle w-full resize-y rounded-[var(--radius-inner)] border border-input bg-field px-3.5 py-3 font-mono text-small break-all text-strong outline-none transition-[border-color,box-shadow] duration-(--duration-press) ease-[ease] placeholder:text-muted-foreground focus:border-strong focus:ring-[3px] focus:ring-strong/10 disabled:opacity-50 aria-invalid:border-terracotta aria-invalid:ring-[3px] aria-invalid:ring-terracotta/16"
                    aria-describedby="plaud-access-token-message"
                    aria-invalid={tokenError ? true : undefined}
                />
            </Field>

            <details className="group text-small text-subtle">
                <summary className="w-fit cursor-pointer rounded-sm outline-none select-none hover:text-strong focus-visible:ring-[3px] focus-visible:ring-ring/50">
                    {t("connect.guide.title")}
                </summary>
                <div className="mt-3 flex flex-col gap-3">
                    <ol className="ml-4 flex list-decimal flex-col gap-1">
                        <li>
                            {t("connect.guide.open")}{" "}
                            <a
                                href={webOrigin}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={inlineLinkClass}
                            >
                                {webHost}
                            </a>{" "}
                            {t("connect.guide.signIn")}
                        </li>
                        <li>
                            {t("connect.guide.devtools")}{" "}
                            <span className="font-medium">
                                {t("connect.guide.application")}
                            </span>
                            {", "}
                            <span className="font-medium">
                                {t("connect.guide.cookies")}
                            </span>
                            {", "}
                            <span className="font-mono">{webOrigin}</span>.
                        </li>
                        <li>
                            {t("connect.guide.copyValueOf")}{" "}
                            <span className="font-mono">pld_ut</span>{" "}
                            {t("connect.guide.startsWith")}{" "}
                            <span className="font-mono">eyJ</span>{" "}
                            {t("connect.guide.andPaste")}{" "}
                            <span className="font-mono">{apiHint}</span>{" "}
                            {t("connect.guide.hostInNetworkTab")}
                        </li>
                    </ol>
                    {isChina ? (
                        <p>{t("connect.guide.chinaUnverified", { webHost })}</p>
                    ) : (
                        <p>{t("connect.guide.lasts24h")}</p>
                    )}
                    <p>
                        {t("connect.guide.dontCopy")}{" "}
                        <span className="font-mono">/device/list</span>{" "}
                        {t("connect.token.or")}{" "}
                        <span className="font-mono">/file/simple/web</span>{" "}
                        {t("connect.guide.request")}{" "}
                        <a
                            href={WHY_ISSUE_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={inlineLinkClass}
                        >
                            {t("connect.guide.why")}
                        </a>
                    </p>
                </div>
            </details>

            <div className="flex flex-col gap-3">
                <ConnectErrorNotice failure={failure} />
                <Button
                    type="submit"
                    variant="ink"
                    size="control"
                    disabled={isLoading}
                    className="w-full"
                >
                    {isLoading
                        ? t("connect.token.checking")
                        : t("connect.token.connect")}
                </Button>
            </div>
        </form>
    );
}
