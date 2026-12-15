import {
    differenceInDays,
    format,
    isThisYear,
    isToday,
    isYesterday,
} from "date-fns";
import { es as esDateLocale } from "date-fns/locale";
import type { RecordingTranscript } from "@/components/recording/types";
import {
    findPreset,
    isLocalPreset,
    PROVIDER_PRESETS,
} from "@/lib/ai/provider-presets";
import { translateMessage, type UiLocale } from "@/lib/i18n/messages";
import { splitAudioExtension } from "@/lib/recordings/filename";

/**
 * A recording name as shown in the app: without a trailing audio file
 * extension ("Call.m4a" reads "Call"). Names without one are unchanged,
 * and a name that is only an extension stays as stored.
 */
export function displayTitle(filename: string): string {
    const base = splitAudioExtension(filename).base.trimEnd();
    return base.trim() ? base : filename;
}

/** "Today, 09:12", "Yesterday, 18:40", "Monday, 09:12", "Nov 3, 09:12", in the UI locale. */
export function formatRecordedAt(
    date: Date | string,
    now: Date,
    locale: UiLocale = "en",
): string {
    const d = typeof date === "string" ? new Date(date) : date;
    const time = format(d, "HH:mm");
    const options = locale === "es" ? { locale: esDateLocale } : {};
    if (isToday(d)) {
        return translateMessage(locale, "recording.meta.today", { time });
    }
    if (isYesterday(d)) {
        return translateMessage(locale, "recording.meta.yesterday", { time });
    }
    const days = differenceInDays(now, d);
    if (days >= 0 && days < 7) {
        const weekday = format(d, "EEEE", options);
        return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}, ${time}`;
    }
    // Spanish reads the day before the month ("3 nov"); English the reverse.
    const monthDay = locale === "es" ? "d MMM" : "MMM d";
    return isThisYear(d)
        ? `${format(d, monthDay, options)}, ${time}`
        : `${format(d, `${monthDay}, yyyy`, options)}, ${time}`;
}

/** Duration as people say it: "45 s", "23 min", "1 h 08 min". */
export function formatSpokenDuration(ms: number): string {
    if (!Number.isFinite(ms) || ms <= 0) return "0 s";
    const totalSeconds = Math.round(ms / 1000);
    if (totalSeconds < 60) return `${totalSeconds} s`;
    const totalMinutes = Math.floor(totalSeconds / 60);
    if (totalMinutes < 60) return `${totalMinutes} min`;
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${hours} h ${minutes.toString().padStart(2, "0")} min`;
}

/**
 * Where a transcript came from, in plain words, or null when we can't
 * say. Never claims "your server" for a cloud provider: only the local
 * presets (Ollama, LM Studio) run next to the Riffado server.
 */
export function transcriptOriginLabel(
    transcript: RecordingTranscript | undefined,
    locale: UiLocale = "en",
): string | null {
    if (!transcript?.text) return null;
    if (transcript.source === "plaud") {
        return translateMessage(locale, "transcript.originPlaud");
    }
    if (transcript.source === "mixed") {
        return translateMessage(locale, "transcript.originEdited");
    }
    if (
        transcript.transcriptionType === "browser" ||
        transcript.provider === "browser"
    ) {
        return translateMessage(locale, "transcript.originBrowser");
    }
    const provider = transcript.provider;
    if (!provider) return null;
    if (provider === "mynah") {
        return translateMessage(locale, "transcript.originMynah");
    }
    if (isLocalPreset(provider)) {
        return translateMessage(locale, "transcript.originServer");
    }
    const preset = findPreset(provider);
    if (preset && preset.name !== "Custom") {
        return translateMessage(locale, "transcript.originProvider", {
            name: preset.name,
        });
    }
    return translateMessage(locale, "transcript.originCustom");
}

/** Short label for a transcript source in the source switcher. */
export function transcriptSourceLabel(
    source: string,
    locale: UiLocale = "en",
): string {
    if (source === "plaud")
        return translateMessage(locale, "transcript.sourcePlaud");
    if (source === "mixed")
        return translateMessage(locale, "transcript.sourceEdited");
    return translateMessage(locale, "transcript.sourceProvider");
}

/** "English" / "Inglés" for "en" in the UI locale; falls back to the code when unknown. */
export function languageName(code: string, locale: UiLocale = "en"): string {
    try {
        const names = new Intl.DisplayNames([locale], { type: "language" });
        const name = names.of(code);
        if (!name) return code;
        return name.charAt(0).toUpperCase() + name.slice(1);
    } catch {
        return code;
    }
}

/** Whitespace-separated word count. */
export function countWords(text: string): number {
    const trimmed = text.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
}

/**
 * A stored provider name as people know it: "groq" reads "Groq", the
 * same as in "Transcribed with Groq". Unknown names pass through.
 */
export function providerDisplayName(name: string): string {
    const lower = name.toLowerCase();
    if (lower === "mynah") return "Mynah";
    return (
        PROVIDER_PRESETS.find((p) => p.name.toLowerCase() === lower)?.name ??
        name
    );
}
