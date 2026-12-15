"use client";

import { format, isSameDay } from "date-fns";
import { es as esDateLocale } from "date-fns/locale";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import type { UiLocale } from "@/lib/i18n/messages";

interface Props {
    /** Date object or anything `new Date(...)` accepts (ISO string, ms). */
    value: Date | string | number;
    /**
     * Variant: \`datetime\` -> toLocaleString(); \`date\` -> toLocaleDateString().
     * Defaults to \`datetime\` which mirrors the prior `new Date(x).toLocaleString()`
     * call sites.
     */
    variant?: "datetime" | "date";
    className?: string;
}

/**
 * Renders a timestamp using the user's locale, but only after the
 * client takes over. SSR emits a stable, locale-neutral ISO form so
 * the server and the first client render produce identical HTML --
 * otherwise hydration mismatches surface as a visible flash plus a
 * console warning (and, on strict React modes, a re-mount).
 *
 * Why not just `<time suppressHydrationWarning>`? Because we'd still
 * have to pay the SSR -> CSR text swap; this is the same swap done
 * deliberately and visibly only after we know the client locale.
 */
export function LocalTime({ value, variant = "datetime", className }: Props) {
    const { locale } = useI18n();
    const date = value instanceof Date ? value : new Date(value);
    const iso = date.toISOString();
    const [text, setText] = useState<string>(iso);

    useEffect(() => {
        setText(
            variant === "date"
                ? date.toLocaleDateString(locale)
                : date.toLocaleString(locale),
        );
    }, [date, variant, locale]);

    return (
        <time dateTime={iso} className={className}>
            {text}
        </time>
    );
}

interface LocalTimeRangeProps {
    start: Date | string | number;
    durationMs: number;
    className?: string;
}

/** Absolute local date and start–end time, in the UI locale. */
function formatDateTimeRange(
    start: Date,
    durationMs: number,
    locale: UiLocale,
): string {
    const end = new Date(start.getTime() + durationMs);
    const options = locale === "es" ? { locale: esDateLocale } : {};
    const dayTime =
        locale === "es" ? "d MMM yyyy · H:mm" : "MMM d, yyyy · h:mm a";
    const time = locale === "es" ? "H:mm" : "h:mm a";
    return isSameDay(start, end)
        ? `${format(start, dayTime, options)}–${format(end, time, options)}`
        : `${format(start, dayTime, options)}–${format(end, dayTime, options)}`;
}

/** Render a recording's absolute local date and start–end time. */
export function LocalTimeRange({
    start,
    durationMs,
    className,
}: LocalTimeRangeProps) {
    const { locale } = useI18n();
    const startMs =
        start instanceof Date ? start.getTime() : new Date(start).getTime();
    const startDate = new Date(startMs);
    const endDate = new Date(startDate.getTime() + durationMs);
    const [text, setText] = useState(
        `${startDate.toISOString()}–${endDate.toISOString()}`,
    );

    useEffect(() => {
        setText(formatDateTimeRange(new Date(startMs), durationMs, locale));
    }, [startMs, durationMs, locale]);

    return (
        <time dateTime={startDate.toISOString()} className={className}>
            {text}
        </time>
    );
}
