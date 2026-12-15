"use client";

import posthog from "posthog-js";
import { useEffect } from "react";
import { I18nProvider, useI18n } from "@/components/i18n-provider";

/**
 * Root-layout-level error boundary -- catches errors that occur in
 * `layout.tsx` itself, where the regular `error.tsx` boundary can't help
 * because it renders inside the layout it would need to replace. Must
 * render its own <html>/<body>; Next.js swaps the whole document in.
 * The provider inside is what lets the message follow the UI locale.
 */
export default function GlobalError({
    error,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    return (
        <html lang="en">
            <body>
                <I18nProvider>
                    <GlobalErrorMessage error={error} />
                </I18nProvider>
            </body>
        </html>
    );
}

function GlobalErrorMessage({ error }: { error: Error }) {
    const { t } = useI18n();
    useEffect(() => {
        if (posthog.__loaded) {
            posthog.captureException(error);
        }
    }, [error]);

    return (
        <div
            style={{
                display: "flex",
                minHeight: "100vh",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "1rem",
                padding: "1rem",
                textAlign: "center",
                fontFamily: "system-ui, sans-serif",
            }}
        >
            <h2>{t("dashboard.error.title")}</h2>
            <p>{t("dashboard.error.reload")}</p>
        </div>
    );
}
