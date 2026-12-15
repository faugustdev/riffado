"use client";

import posthog from "posthog-js";
import { useEffect } from "react";
import { useI18n } from "@/components/i18n-provider";
import { MetalButton } from "@/components/metal-button";

/**
 * App Router error boundary. Catches render errors that `capture_exceptions`
 * autocapture misses (React error boundaries don't propagate to
 * `window.onerror`). No-ops when PostHog isn't initialized (self-host).
 */
export default function ErrorBoundary({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    const { t } = useI18n();
    useEffect(() => {
        if (posthog.__loaded) {
            posthog.captureException(error);
        }
    }, [error]);

    return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
            <h2 className="text-lg font-medium">
                {t("dashboard.error.title")}
            </h2>
            <p className="text-sm text-muted-foreground">
                {t("dashboard.error.body")}
            </p>
            <MetalButton onClick={() => reset()}>
                {t("overview.tryAgain")}
            </MetalButton>
        </div>
    );
}
