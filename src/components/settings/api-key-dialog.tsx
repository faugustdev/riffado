"use client";

import { addDays, format, startOfDay } from "date-fns";
import { es as esDateLocale } from "date-fns/locale";
import { Eye } from "lucide-react";
import { useId, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import {
    ChoiceChips,
    DialogHeading,
    dialogInputClass,
    InfoNote,
    ReadOnlyCode,
    SecretOnce,
    settingsDialogClass,
} from "@/components/settings/form-controls";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field, FieldError, FieldInput } from "@/components/ui/field";
import { parseApiError } from "@/lib/api-errors";
import type { UiLocale } from "@/lib/i18n/messages";

/** An API key as the settings list shows it (`/api/settings/api-keys`). */
export type ApiKey = {
    id: string;
    name: string;
    keyPrefix: string;
    source: "manual" | "device-flow";
    scopes: string[];
    lastUsedAt: string | null;
    expiresAt: string | null;
    revokedAt: string | null;
    createdAt: string;
};

export type ExpiryChoice = "30d" | "90d" | "1y" | "never" | "date";

/**
 * When a key made now stops working, or null for no expiry. Chips count
 * from `now`; a picked date (`yyyy-MM-dd`) ends at the start of that day
 * in the browser's time zone. An empty pick is `undefined` (not chosen).
 */
export function expiryDate(
    choice: ExpiryChoice,
    picked: string,
    now: Date,
): Date | null | undefined {
    switch (choice) {
        case "30d":
            return addDays(now, 30);
        case "90d":
            return addDays(now, 90);
        case "1y":
            return addDays(now, 365);
        case "never":
            return null;
        case "date": {
            if (!picked) return undefined;
            const [y, m, d] = picked.split("-").map(Number);
            if (!y || !m || !d) return undefined;
            return new Date(y, m - 1, d);
        }
    }
}

/** "Jan 15, 2024", or "15 ene 2024" in Spanish. */
function formatLongDate(date: Date, locale: UiLocale = "en"): string {
    if (locale === "es")
        return format(date, "d MMM yyyy", { locale: esDateLocale });
    return format(date, "MMM d, yyyy");
}

/**
 * Create an API key, then show it once. The key lives only in this
 * dialog's state and is dropped when the dialog closes, so reopening
 * starts a new key.
 */
export function ApiKeyDialog({
    open,
    onOpenChange,
    onCreated,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    /** Receives the new key's list entry (never the secret). */
    onCreated: (apiKey: ApiKey) => void;
}) {
    const { t, locale } = useI18n();
    const dateId = useId();
    const [name, setName] = useState("");
    const [choice, setChoice] = useState<ExpiryChoice>("90d");
    const [picked, setPicked] = useState("");
    const [errors, setErrors] = useState<{
        name?: string;
        date?: string;
        form?: string;
    }>({});
    const [creating, setCreating] = useState(false);
    const [created, setCreated] = useState<{
        key: string;
        apiKey: ApiKey;
    } | null>(null);

    const expiryOptions: readonly { value: ExpiryChoice; label: string }[] = [
        { value: "30d", label: t("api.expiry.days30") },
        { value: "90d", label: t("api.expiry.days90") },
        { value: "1y", label: t("api.expiry.year1") },
        { value: "never", label: t("api.expiry.never") },
        { value: "date", label: t("api.expiry.pickDate") },
    ];

    const reset = () => {
        setCreated(null);
        setName("");
        setChoice("90d");
        setPicked("");
        setErrors({});
    };

    const now = new Date();
    const expires = expiryDate(choice, picked, now);
    const tomorrow = format(addDays(startOfDay(now), 1), "yyyy-MM-dd");

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        const found: typeof errors = {};
        if (!name.trim()) {
            found.name = t("api.keyDialog.nameRequired");
        }
        if (choice === "date") {
            if (expires === undefined)
                found.date = t("api.keyDialog.dateRequired");
            else if (expires && expires <= new Date()) {
                found.date = t("api.keyDialog.datePast");
            }
        }
        if (found.name || found.date) {
            setErrors(found);
            return;
        }
        setCreating(true);
        setErrors({});
        try {
            const response = await fetch("/api/settings/api-keys", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: name.trim(),
                    expiresAt: expires ? expires.toISOString() : null,
                    scopes: ["read"],
                }),
            });
            if (!response.ok) {
                const body = await parseApiError(response);
                const field = body.details?.field;
                if (field === "name") setErrors({ name: body.error });
                else if (field === "expiresAt") setErrors({ date: body.error });
                else
                    setErrors({
                        form: body.error || t("api.keyDialog.createFailed"),
                    });
                return;
            }
            const data = (await response.json()) as {
                key?: string;
                apiKey?: ApiKey;
            };
            if (!data.key || !data.apiKey) {
                setErrors({ form: t("api.keyDialog.createFailed") });
                return;
            }
            setCreated({ key: data.key, apiKey: data.apiKey });
            onCreated(data.apiKey);
        } catch {
            setErrors({
                form: t("api.common.unreachable"),
            });
        } finally {
            setCreating(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className={`${settingsDialogClass} sm:max-w-120`}
                onCloseAutoFocus={reset}
            >
                {created ? (
                    <CopyKey
                        apiKeyValue={created.key}
                        apiKey={created.apiKey}
                        onDone={() => onOpenChange(false)}
                    />
                ) : (
                    <form
                        onSubmit={submit}
                        noValidate
                        className="flex flex-col gap-5"
                    >
                        <DialogHeading
                            title={t("api.keyDialog.title")}
                            description={t("api.keyDialog.description")}
                        />
                        <Field
                            label={t("api.keyDialog.nameLabel")}
                            error={errors.name}
                            hint={t("api.keyDialog.nameHint")}
                        >
                            <FieldInput
                                autoFocus
                                autoComplete="off"
                                maxLength={120}
                                placeholder={t("api.keyDialog.namePlaceholder")}
                                value={name}
                                disabled={creating}
                                onChange={(e) => {
                                    setName(e.target.value);
                                    setErrors((c) => ({
                                        ...c,
                                        name: undefined,
                                    }));
                                }}
                                className={dialogInputClass}
                            />
                        </Field>
                        <div className="flex flex-col gap-2">
                            <p className="text-sm leading-5 font-medium text-strong">
                                {t("api.keyDialog.expires")}
                            </p>
                            <ChoiceChips
                                label={t("api.keyDialog.expires")}
                                value={choice}
                                onValueChange={(value) => {
                                    setChoice(value);
                                    setErrors((e) => ({
                                        ...e,
                                        date: undefined,
                                    }));
                                }}
                                options={expiryOptions}
                                aria-describedby={`${dateId}-line`}
                            />
                            {choice === "date" && (
                                <FieldInput
                                    type="date"
                                    aria-label={t("api.keyDialog.stopsOnAria")}
                                    min={tomorrow}
                                    value={picked}
                                    disabled={creating}
                                    aria-invalid={
                                        errors.date ? true : undefined
                                    }
                                    onChange={(e) => {
                                        setPicked(e.target.value);
                                        setErrors((c) => ({
                                            ...c,
                                            date: undefined,
                                        }));
                                    }}
                                    className={`${dialogInputClass} w-48`}
                                />
                            )}
                            {errors.date ? (
                                <FieldError id={`${dateId}-line`}>
                                    {errors.date}
                                </FieldError>
                            ) : (
                                <p
                                    id={`${dateId}-line`}
                                    className="text-small text-muted-foreground"
                                >
                                    {expires === null
                                        ? t("api.keyDialog.worksUntilRevoke")
                                        : expires
                                          ? t("api.keyDialog.stopsWorkingOn", {
                                                date: formatLongDate(
                                                    expires,
                                                    locale,
                                                ),
                                            })
                                          : t("api.keyDialog.pickDay")}
                                </p>
                            )}
                        </div>
                        <InfoNote
                            title={t("api.keyDialog.readOnly")}
                            icon={Eye}
                        >
                            {t("api.keyDialog.readOnlyBody")}
                        </InfoNote>
                        {errors.form && (
                            <FieldError role="alert">{errors.form}</FieldError>
                        )}
                        <div className="flex justify-end gap-2 pt-1">
                            <Button
                                type="button"
                                variant="bordered"
                                size="dialog"
                                onClick={() => onOpenChange(false)}
                                disabled={creating}
                            >
                                {t("api.common.cancel")}
                            </Button>
                            <Button
                                type="submit"
                                variant="ink"
                                size="dialog"
                                disabled={creating}
                            >
                                {creating
                                    ? t("api.keyDialog.creating")
                                    : t("api.common.createKey")}
                            </Button>
                        </div>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}

function CopyKey({
    apiKeyValue,
    apiKey,
    onDone,
}: {
    apiKeyValue: string;
    apiKey: ApiKey;
    onDone: () => void;
}) {
    const { t, locale } = useI18n();
    const until = apiKey.expiresAt
        ? t("api.keyDialog.until", {
              date: formatLongDate(new Date(apiKey.expiresAt), locale),
          })
        : t("api.keyDialog.noExpiry");
    return (
        <div className="flex flex-col gap-5">
            <DialogHeading
                title={t("api.keyDialog.copyTitle")}
                description={`${apiKey.name} · ${t("api.keyDialog.readOnly")} · ${until}`}
            />
            <SecretOnce
                value={apiKeyValue}
                copiedMessage={t("api.keyDialog.copied")}
            />
            <div className="flex flex-col gap-1.5">
                <p className="text-sm leading-5 font-medium text-strong">
                    {t("api.keyDialog.sendWithRequest")}
                </p>
                <ReadOnlyCode>
                    Authorization: Bearer {apiKeyValue.slice(0, 7)}…
                </ReadOnlyCode>
                <p className="text-small text-muted-foreground">
                    {t("api.keyDialog.lostIt")}
                </p>
            </div>
            <div className="flex justify-end pt-1">
                <Button
                    type="button"
                    variant="bordered"
                    size="dialog"
                    onClick={onDone}
                >
                    {t("api.common.done")}
                </Button>
            </div>
        </div>
    );
}
