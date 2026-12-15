"use client";

import { ArrowRight, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import type * as React from "react";
import { useId, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { rowInputClass } from "@/components/settings/form-controls";
import { SettingsGroup } from "@/components/settings/section-header";
import { SettingsSwitch } from "@/components/settings/settings-switch";
import { SettingsRow, SettingsRows } from "@/components/settings/toggle-row";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldInput } from "@/components/ui/field";
import { authClient } from "@/lib/auth-client";
import { translateMessage, type UiLocale } from "@/lib/i18n/messages";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { SettingsPage } from "@/types/settings";

/** The signed-in user, as the settings page read it on the server. */
export interface AccountInfo {
    name: string;
    email: string;
}

/** Shortest password Better Auth accepts (its `minPasswordLength` default). */
export const MIN_PASSWORD_LENGTH = 8;

interface AuthClientError {
    code?: string;
    message?: string;
    status?: number;
}

type Translate = ReturnType<typeof useI18n>["t"];

function errorMessage(
    error: AuthClientError,
    fallback: string,
    t: Translate,
): string {
    if (error.status === 429) {
        return t("account.common.rateLimited");
    }
    return error.message || fallback;
}

/** Client-side check before asking the server, worded for the field. */
export function newPasswordError(
    value: string,
    locale: UiLocale = "en",
): string | null {
    if (value.length === 0) {
        return translateMessage(locale, "account.password.newMissing");
    }
    if (value.length < MIN_PASSWORD_LENGTH) {
        return translateMessage(locale, "account.password.tooShort", {
            min: MIN_PASSWORD_LENGTH,
            count: value.length,
        });
    }
    return null;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Settings › Account: name, sign-in email, password and other devices,
 * plus (hosted) the way to the delete-account flow in Plan & usage.
 *
 * Everything goes through the Better Auth client. Email can only change
 * where the server can send the confirmation (`canChangeEmail`, computed
 * on the server from the same condition that turns on email
 * verification); elsewhere it is read-only.
 */
export function AccountSection({
    account,
    canChangeEmail,
    isHosted,
    onNavigate,
}: {
    account: AccountInfo;
    canChangeEmail: boolean;
    isHosted: boolean;
    /** Opens another settings page (Delete account lives in Plan & usage). */
    onNavigate?: (page: SettingsPage) => void;
}) {
    const { t } = useI18n();
    return (
        <>
            <SettingsGroup title={t("account.profile.title")}>
                <SettingsRows>
                    <NameRow initialName={account.name} />
                    <EmailRow
                        email={account.email}
                        canChange={canChangeEmail}
                    />
                </SettingsRows>
            </SettingsGroup>

            <SettingsGroup title={t("account.password.group")}>
                <SettingsRows>
                    <PasswordRow />
                    <OtherDevicesRow />
                </SettingsRows>
            </SettingsGroup>

            {isHosted && (
                <SettingsGroup title={t("account.delete.group")}>
                    <SettingsRows>
                        <SettingsRow
                            label={t("account.delete.label")}
                            description={t("account.delete.desc")}
                            control={
                                <Button
                                    variant="quiet"
                                    size="compact"
                                    onClick={() => onNavigate?.("plan")}
                                >
                                    <ArrowRight />
                                    {t("account.delete.open")}
                                </Button>
                            }
                        />
                    </SettingsRows>
                </SettingsGroup>
            )}
        </>
    );
}

function NameRow({ initialName }: { initialName: string }) {
    const { t } = useI18n();
    const router = useRouter();
    const inputId = useId();
    const [saved, setSaved] = useState(initialName);
    const [name, setName] = useState(initialName);
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    const save = async () => {
        const next = name.trim();
        if (next === saved) {
            setName(saved);
            setError(null);
            return;
        }
        if (!next) {
            setError(t("account.name.empty"));
            return;
        }
        setSaving(true);
        setError(null);
        const { error: authError } = await authClient.updateUser({
            name: next,
        });
        setSaving(false);
        if (authError) {
            setError(errorMessage(authError, t("account.name.saveFailed"), t));
            return;
        }
        setSaved(next);
        setName(next);
        toast.success(t("account.name.saved"));
        router.refresh();
    };

    const messageId = `${inputId}-message`;
    return (
        <SettingsRow
            label={t("account.name.label")}
            description={t("account.name.desc")}
            controlId={inputId}
            control={
                <FieldInput
                    id={inputId}
                    className={cn(rowInputClass, "w-64 max-sm:w-full")}
                    value={name}
                    autoComplete="name"
                    maxLength={120}
                    disabled={saving}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? messageId : undefined}
                    onChange={(e) => setName(e.target.value)}
                    onBlur={() => void save()}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") {
                            e.preventDefault();
                            void save();
                        }
                        if (e.key === "Escape" && name !== saved) {
                            e.preventDefault();
                            setName(saved);
                            setError(null);
                        }
                    }}
                />
            }
        >
            {error && <FieldError id={messageId}>{error}</FieldError>}
        </SettingsRow>
    );
}

function EmailRow({ email, canChange }: { email: string; canChange: boolean }) {
    const { t } = useI18n();
    const [editing, setEditing] = useState(false);
    const [newEmail, setNewEmail] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [pending, setPending] = useState<string | null>(null);
    const [sending, setSending] = useState(false);

    const close = () => {
        setEditing(false);
        setNewEmail("");
        setError(null);
    };

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        const next = newEmail.trim().toLowerCase();
        if (!EMAIL_PATTERN.test(next)) {
            setError(t("account.email.invalid"));
            return;
        }
        if (next === email.toLowerCase()) {
            setError(t("account.email.same"));
            return;
        }
        setSending(true);
        setError(null);
        const { error: authError } = await authClient.changeEmail({
            newEmail: next,
            callbackURL: new URL(
                "/settings#account",
                window.location.origin,
            ).toString(),
        });
        setSending(false);
        if (authError) {
            setError(
                errorMessage(authError, t("account.email.startFailed"), t),
            );
            return;
        }
        setPending(next);
        close();
        toast.success(t("account.email.checkToApprove", { email }));
    };

    return (
        <SettingsRow
            label={t("account.email.label")}
            description={
                canChange
                    ? t("account.email.descCanChange")
                    : t("account.email.desc")
            }
            control={
                <>
                    <span className="max-w-72 truncate text-ui font-medium text-strong">
                        {email}
                    </span>
                    {canChange && !editing && (
                        <Button
                            variant="quiet"
                            size="compact"
                            onClick={() => setEditing(true)}
                        >
                            {t("account.email.change")}
                        </Button>
                    )}
                </>
            }
        >
            {pending && !editing && (
                <p className="text-small text-muted-foreground">
                    {t("account.email.pending", { email, pending })}
                </p>
            )}
            {editing && (
                <form
                    onSubmit={submit}
                    noValidate
                    className="squircle flex flex-col gap-4 rounded-[var(--radius-item)] bg-background p-4 dark:bg-night-deep/40"
                >
                    <Field
                        label={t("account.email.newLabel")}
                        error={error}
                        hint={t("account.email.hint", { email })}
                        className="max-w-80"
                    >
                        <FieldInput
                            type="email"
                            className={rowInputClass}
                            autoComplete="email"
                            autoFocus
                            value={newEmail}
                            disabled={sending}
                            onChange={(e) => {
                                setNewEmail(e.target.value);
                                setError(null);
                            }}
                        />
                    </Field>
                    <div className="flex justify-end gap-2">
                        <Button
                            type="button"
                            variant="bordered"
                            size="compact"
                            onClick={close}
                            disabled={sending}
                        >
                            {t("account.common.cancel")}
                        </Button>
                        <Button
                            type="submit"
                            variant="ink"
                            size="compact"
                            disabled={sending}
                        >
                            {sending
                                ? t("account.common.sending")
                                : t("account.email.send")}
                        </Button>
                    </div>
                </form>
            )}
        </SettingsRow>
    );
}

function PasswordRow() {
    const { t, locale } = useI18n();
    const switchId = useId();
    const [open, setOpen] = useState(false);
    const [current, setCurrent] = useState("");
    const [next, setNext] = useState("");
    const [signOutOthers, setSignOutOthers] = useState(true);
    const [errors, setErrors] = useState<{
        current?: string;
        next?: string;
        form?: string;
    }>({});
    const [saving, setSaving] = useState(false);

    const close = () => {
        setOpen(false);
        setCurrent("");
        setNext("");
        setSignOutOthers(true);
        setErrors({});
    };

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        const found = {
            current: current ? undefined : t("account.password.currentMissing"),
            next: newPasswordError(next, locale) ?? undefined,
        };
        if (found.current || found.next) {
            setErrors(found);
            return;
        }
        setSaving(true);
        setErrors({});
        const { error } = await authClient.changePassword({
            currentPassword: current,
            newPassword: next,
            revokeOtherSessions: signOutOthers,
        });
        setSaving(false);
        if (error) {
            if (error.code === "INVALID_PASSWORD") {
                setErrors({ current: t("account.password.wrongCurrent") });
            } else if (
                error.code === "PASSWORD_TOO_SHORT" ||
                error.code === "PASSWORD_TOO_LONG"
            ) {
                setErrors({
                    next: errorMessage(
                        error,
                        t("account.password.chooseOther"),
                        t,
                    ),
                });
            } else {
                setErrors({
                    form: errorMessage(
                        error,
                        t("account.password.changeFailed"),
                        t,
                    ),
                });
            }
            return;
        }
        close();
        toast.success(
            signOutOthers
                ? t("account.password.changedSignedOut")
                : t("account.password.changed"),
        );
    };

    return (
        <SettingsRow
            label={t("account.password.label")}
            description={t("account.password.desc")}
            control={
                open ? null : (
                    <Button
                        variant="quiet"
                        size="compact"
                        onClick={() => setOpen(true)}
                    >
                        {t("account.password.change")}
                    </Button>
                )
            }
        >
            {open && (
                <form
                    onSubmit={submit}
                    noValidate
                    className="squircle flex flex-col gap-4 rounded-[var(--radius-item)] bg-background p-4 dark:bg-night-deep/40"
                >
                    <div className="grid items-start gap-4 sm:grid-cols-2 lg:pr-24">
                        <Field
                            label={t("account.password.current")}
                            error={errors.current}
                        >
                            <FieldInput
                                type="password"
                                className={rowInputClass}
                                autoComplete="current-password"
                                autoFocus
                                value={current}
                                disabled={saving}
                                onChange={(e) => {
                                    setCurrent(e.target.value);
                                    setErrors((c) => ({
                                        ...c,
                                        current: undefined,
                                    }));
                                }}
                            />
                        </Field>
                        <Field
                            label={t("account.password.new")}
                            error={errors.next}
                        >
                            <FieldInput
                                type="password"
                                className={rowInputClass}
                                autoComplete="new-password"
                                placeholder={t("account.password.placeholder", {
                                    min: MIN_PASSWORD_LENGTH,
                                })}
                                value={next}
                                disabled={saving}
                                onChange={(e) => {
                                    setNext(e.target.value);
                                    setErrors((c) => ({
                                        ...c,
                                        next: undefined,
                                    }));
                                }}
                            />
                        </Field>
                    </div>
                    <label
                        htmlFor={switchId}
                        className="flex w-fit cursor-pointer items-center gap-2.5 text-ui text-foreground select-none"
                    >
                        <SettingsSwitch
                            id={switchId}
                            checked={signOutOthers}
                            onCheckedChange={setSignOutOthers}
                            disabled={saving}
                        />
                        {t("account.password.signOutOthers")}
                    </label>
                    {errors.form && (
                        <FieldError role="alert">{errors.form}</FieldError>
                    )}
                    <div className="flex justify-end gap-2">
                        <Button
                            type="button"
                            variant="bordered"
                            size="compact"
                            onClick={close}
                            disabled={saving}
                        >
                            {t("account.common.cancel")}
                        </Button>
                        <Button
                            type="submit"
                            variant="ink"
                            size="compact"
                            disabled={saving}
                        >
                            {saving
                                ? t("recorder.saving")
                                : t("account.password.save")}
                        </Button>
                    </div>
                </form>
            )}
        </SettingsRow>
    );
}

function OtherDevicesRow() {
    const { t } = useI18n();
    const [pending, setPending] = useState(false);
    const signOutOthers = async () => {
        setPending(true);
        const { error } = await authClient.revokeOtherSessions();
        setPending(false);
        if (error) {
            toast.error(
                errorMessage(error, t("account.devices.signOutFailed"), t),
            );
            return;
        }
        toast.success(t("account.devices.signedOut"));
    };
    return (
        <SettingsRow
            label={t("account.devices.label")}
            description={t("account.devices.desc")}
            control={
                <Button
                    variant="quiet"
                    size="compact"
                    onClick={() => void signOutOthers()}
                    disabled={pending}
                >
                    <LogOut />
                    {pending
                        ? t("account.devices.signingOut")
                        : t("account.devices.signOut")}
                </Button>
            }
        />
    );
}
