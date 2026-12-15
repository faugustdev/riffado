"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, useRef, useState } from "react";
import {
    MIN_PASSWORD_LENGTH,
    mapAuthError,
} from "@/components/auth/auth-errors";
import { AuthHeading, AuthLink } from "@/components/auth/auth-shell";
import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldInput } from "@/components/ui/field";
import { resetPassword } from "@/lib/auth-client";
import { toast } from "@/lib/toast";

interface ResetPasswordFormProps {
    /**
     * `set` when the link carried a valid token, `invalid` when it is
     * missing or Better Auth flagged it (from `resetPasswordMode()` in
     * `@/lib/auth/reset-password-mode`).
     */
    mode: "set" | "invalid";
    /**
     * Reset token from the email link. Better Auth's GET
     * `/reset-password/:token` validates it, then redirects here with
     * `?token=VALID_TOKEN` or `?error=INVALID_TOKEN` (expired or used).
     */
    token?: string;
    error?: string;
}

interface ResetErrors {
    password?: ReactNode;
    confirmPassword?: ReactNode;
    form?: ReactNode;
}

/** New-password form, or the expired-link state with "Send a new link". */
export function ResetPasswordForm({
    mode,
    token,
    error,
}: ResetPasswordFormProps) {
    const { t } = useI18n();
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [errors, setErrors] = useState<ResetErrors>({});
    const [tokenRejected, setTokenRejected] = useState(false);
    const passwordRef = useRef<HTMLInputElement>(null);
    const confirmRef = useRef<HTMLInputElement>(null);
    const { push } = useRouter();

    if (mode === "invalid" || !token || tokenRejected) {
        const expired =
            tokenRejected || error?.toUpperCase() === "INVALID_TOKEN";
        return <LinkNotUsable expired={expired} />;
    }

    const passwordTooShort = (length: number) =>
        t("connect.auth.passwordTooShort", {
            min: MIN_PASSWORD_LENGTH,
            length,
        });

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (password.length < MIN_PASSWORD_LENGTH) {
            setErrors({ password: passwordTooShort(password.length) });
            passwordRef.current?.focus();
            return;
        }
        if (password !== confirmPassword) {
            setErrors({
                confirmPassword: t("connect.auth.passwordsDontMatch"),
            });
            confirmRef.current?.focus();
            return;
        }
        setErrors({});
        setIsLoading(true);

        try {
            const result = await resetPassword({
                newPassword: password,
                token,
            });

            if (result.error) {
                const { kind } = mapAuthError(result.error);
                if (kind === "invalid-token") {
                    setTokenRejected(true);
                } else if (kind === "password-too-short") {
                    setErrors({
                        password: passwordTooShort(password.length),
                    });
                    passwordRef.current?.focus();
                } else if (kind === "password-too-long") {
                    setErrors({ password: t("connect.auth.passwordTooLong") });
                    passwordRef.current?.focus();
                } else if (kind === "rate-limited") {
                    setErrors({ form: t("connect.auth.rateLimited") });
                } else {
                    setErrors({
                        form:
                            result.error.message ||
                            t("connect.reset.saveFailed"),
                    });
                }
                return;
            }

            toast.success(t("connect.reset.changedToast"));
            push("/login");
        } catch {
            setErrors({ form: t("connect.auth.network") });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <>
            <AuthHeading title={t("connect.reset.title")} tone="quiet">
                {t("connect.reset.subtitle")}
            </AuthHeading>
            <form
                onSubmit={handleSubmit}
                noValidate
                className="flex flex-col gap-4"
            >
                <Field
                    label={t("connect.reset.newPasswordLabel")}
                    hint={t("connect.auth.passwordHint", {
                        min: MIN_PASSWORD_LENGTH,
                    })}
                    error={errors.password}
                >
                    <FieldInput
                        ref={passwordRef}
                        type="password"
                        name="password"
                        value={password}
                        onChange={(e) => {
                            setPassword(e.target.value);
                            if (errors.password || errors.form) setErrors({});
                        }}
                        required
                        minLength={MIN_PASSWORD_LENGTH}
                        autoComplete="new-password"
                    />
                </Field>
                <Field
                    label={t("connect.auth.confirmPasswordLabel")}
                    error={errors.confirmPassword}
                >
                    <FieldInput
                        ref={confirmRef}
                        type="password"
                        name="confirmPassword"
                        value={confirmPassword}
                        onChange={(e) => {
                            setConfirmPassword(e.target.value);
                            if (errors.confirmPassword || errors.form) {
                                setErrors({});
                            }
                        }}
                        required
                        autoComplete="new-password"
                    />
                </Field>
                <div className="flex flex-col gap-3 pt-2">
                    {errors.form ? (
                        <FieldError role="alert">{errors.form}</FieldError>
                    ) : null}
                    <Button
                        type="submit"
                        variant="ink"
                        size="control"
                        className="w-full"
                        disabled={isLoading}
                    >
                        {isLoading
                            ? t("connect.auth.saving")
                            : t("connect.reset.save")}
                    </Button>
                    <p className="text-center text-small text-muted-foreground">
                        {t("connect.reset.otherDevicesNote")}
                    </p>
                </div>
            </form>
            <div className="flex justify-center">
                <AuthLink href="/login">
                    {t("connect.auth.backToSignIn")}
                </AuthLink>
            </div>
        </>
    );
}

/** An expired, used or incomplete reset link. */
function LinkNotUsable({ expired }: { expired: boolean }) {
    const { t } = useI18n();
    return (
        <>
            <AuthHeading
                title={
                    expired
                        ? t("connect.reset.linkExpiredTitle")
                        : t("connect.reset.linkIncompleteTitle")
                }
            >
                {expired
                    ? t("connect.reset.linkExpiredBody")
                    : t("connect.reset.linkIncompleteBody")}
            </AuthHeading>
            <Button asChild variant="ink" size="control" className="w-full">
                <Link href="/forgot-password">
                    {t("connect.reset.sendNewLink")}
                </Link>
            </Button>
            <div className="flex justify-center">
                <AuthLink href="/login">
                    {t("connect.auth.backToSignIn")}
                </AuthLink>
            </div>
        </>
    );
}
