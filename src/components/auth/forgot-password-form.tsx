"use client";

import { type FormEvent, useRef, useState } from "react";
import { AuthHeading, AuthLink } from "@/components/auth/auth-shell";
import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldInput } from "@/components/ui/field";
import { requestPasswordReset } from "@/lib/auth-client";

/**
 * The env vars `isSmtpConfigured()` (`src/lib/smtp.ts`) checks. Shown to
 * whoever runs the server when reset email can't be sent.
 */
export const SMTP_ENV_VARS = ["SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD"];

interface ForgotPasswordFormProps {
    /**
     * Whether SMTP is configured on this instance. When false the form is
     * replaced by an explanation: ask whoever runs the server, plus a
     * separate block for them naming the env vars to set.
     */
    smtpConfigured: boolean;
}

/** Reset-password request: form, "Check your email", or no-email notice. */
export function ForgotPasswordForm({
    smtpConfigured,
}: ForgotPasswordFormProps) {
    const { t } = useI18n();
    const [email, setEmail] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [emailError, setEmailError] = useState<string | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const emailRef = useRef<HTMLInputElement>(null);

    if (!smtpConfigured) {
        return <EmailNotSetUp />;
    }

    if (submitted) {
        return (
            <>
                <AuthHeading title={t("connect.auth.checkYourEmail")}>
                    {t("connect.forgot.ifAccountFor")}{" "}
                    <span className="font-medium text-strong">{email}</span>
                    {t("connect.forgot.onItsWay")}
                </AuthHeading>
                <div className="flex">
                    <AuthLink href="/login">
                        {t("connect.auth.backToSignIn")}
                    </AuthLink>
                </div>
            </>
        );
    }

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!email.trim()) {
            setEmailError(t("connect.auth.emailRequired"));
            emailRef.current?.focus();
            return;
        }
        setEmailError(null);
        setFormError(null);
        setIsLoading(true);

        try {
            // The response is deliberately ignored apart from rate limits:
            // every request shows the same "Check your email" so this page
            // can't be used to find out which emails have accounts.
            const result = await requestPasswordReset({
                email,
                redirectTo: "/reset-password",
            });
            // A 429 is a request-volume signal, not an account-existence
            // signal, so saying so leaks nothing.
            if (result?.error?.status === 429) {
                setFormError(t("connect.auth.rateLimited"));
                return;
            }
            setSubmitted(true);
        } catch {
            setFormError(t("connect.auth.network"));
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <>
            <AuthHeading title={t("connect.forgot.title")} tone="quiet">
                {t("connect.forgot.subtitle")}
            </AuthHeading>
            <form
                onSubmit={handleSubmit}
                noValidate
                className="flex flex-col gap-4"
            >
                <Field label={t("connect.auth.emailLabel")} error={emailError}>
                    <FieldInput
                        ref={emailRef}
                        type="email"
                        name="email"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => {
                            setEmail(e.target.value);
                            setEmailError(null);
                            setFormError(null);
                        }}
                        required
                        autoComplete="email"
                        autoCapitalize="none"
                        spellCheck={false}
                    />
                </Field>
                <div className="flex flex-col gap-3 pt-2">
                    {formError ? (
                        <FieldError role="alert">{formError}</FieldError>
                    ) : null}
                    <Button
                        type="submit"
                        variant="ink"
                        size="control"
                        className="w-full"
                        disabled={isLoading}
                    >
                        {isLoading
                            ? t("connect.auth.sending")
                            : t("connect.forgot.send")}
                    </Button>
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

/** Self-host without SMTP: who to ask, and what the operator sets. */
function EmailNotSetUp() {
    const { t } = useI18n();
    return (
        <>
            <AuthHeading title={t("connect.forgot.title")}>
                {t("connect.forgot.noSmtpBody")}
            </AuthHeading>
            <section
                aria-labelledby="smtp-operator-heading"
                className="squircle flex flex-col gap-3 rounded-[var(--radius-item)] border border-hairline bg-surface p-5"
            >
                <div className="flex flex-col gap-1">
                    <h2
                        id="smtp-operator-heading"
                        className="text-sm leading-5 font-medium text-strong"
                    >
                        {t("connect.forgot.operatorHeading")}
                    </h2>
                    <p className="text-dialog-body text-subtle">
                        {t("connect.forgot.operatorBody")}
                    </p>
                </div>
                <ul className="flex flex-wrap gap-1.5">
                    {SMTP_ENV_VARS.map((name) => (
                        <li key={name}>
                            <code className="flex h-7 items-center rounded-lg border border-hairline bg-reader px-2 font-mono text-small text-strong dark:bg-night-raised">
                                {name}
                            </code>
                        </li>
                    ))}
                </ul>
            </section>
            <div className="flex">
                <AuthLink href="/login">
                    {t("connect.auth.backToSignIn")}
                </AuthLink>
            </div>
        </>
    );
}
