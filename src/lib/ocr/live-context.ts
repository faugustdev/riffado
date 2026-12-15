import { formatSegmentTimestamp } from "@/lib/transcription/segments";

export interface RecordingHighlight {
    id: string;
    timestampSeconds: number;
    text: string;
    createdAt: string;
}

export interface RecordingSlideCapture {
    id: string;
    timestampSeconds: number;
    label: string;
    ocrText: string;
    confidence?: number;
    createdAt: string;
}

export interface RecordingLiveContext {
    highlights: RecordingHighlight[];
    slides: RecordingSlideCapture[];
}

const MAX_HIGHLIGHTS = 100;
const MAX_SLIDES = 40;
const MAX_TEXT_CHARS = 8_000;

/** Validate and clamp untrusted live-context input before encrypting to Postgres. */
export function sanitizeLiveContext(raw: unknown): RecordingLiveContext | null {
    if (!raw || typeof raw !== "object") return null;
    const obj = raw as Record<string, unknown>;

    const highlights: RecordingHighlight[] = [];
    if (Array.isArray(obj.highlights)) {
        for (const item of obj.highlights) {
            if (highlights.length >= MAX_HIGHLIGHTS) break;
            if (!item || typeof item !== "object") continue;
            const h = item as Record<string, unknown>;
            const text = typeof h.text === "string" ? h.text.trim() : "";
            if (!text) continue;
            const ts =
                typeof h.timestampSeconds === "number" &&
                Number.isFinite(h.timestampSeconds) &&
                h.timestampSeconds >= 0
                    ? Math.round(h.timestampSeconds)
                    : 0;
            highlights.push({
                id:
                    typeof h.id === "string" && h.id.trim()
                        ? h.id.trim().slice(0, 64)
                        : `h-${highlights.length + 1}`,
                timestampSeconds: ts,
                text: text.slice(0, 1_500),
                createdAt:
                    typeof h.createdAt === "string" && h.createdAt.trim()
                        ? h.createdAt
                        : new Date().toISOString(),
            });
        }
    }

    const slides: RecordingSlideCapture[] = [];
    if (Array.isArray(obj.slides)) {
        for (const item of obj.slides) {
            if (slides.length >= MAX_SLIDES) break;
            if (!item || typeof item !== "object") continue;
            const s = item as Record<string, unknown>;
            const ocrText =
                typeof s.ocrText === "string" ? s.ocrText.trim() : "";
            if (!ocrText) continue;
            const ts =
                typeof s.timestampSeconds === "number" &&
                Number.isFinite(s.timestampSeconds) &&
                s.timestampSeconds >= 0
                    ? Math.round(s.timestampSeconds)
                    : 0;
            const label =
                typeof s.label === "string" && s.label.trim()
                    ? s.label.trim().slice(0, 120)
                    : `Slide ${slides.length + 1}`;
            const confidence =
                typeof s.confidence === "number" &&
                Number.isFinite(s.confidence)
                    ? Math.max(0, Math.min(1, s.confidence))
                    : undefined;
            slides.push({
                id:
                    typeof s.id === "string" && s.id.trim()
                        ? s.id.trim().slice(0, 64)
                        : `s-${slides.length + 1}`,
                timestampSeconds: ts,
                label,
                ocrText: ocrText.slice(0, MAX_TEXT_CHARS),
                ...(confidence !== undefined ? { confidence } : {}),
                createdAt:
                    typeof s.createdAt === "string" && s.createdAt.trim()
                        ? s.createdAt
                        : new Date().toISOString(),
            });
        }
    }

    if (highlights.length === 0 && slides.length === 0) return null;
    return { highlights, slides };
}

/** Format highlights and OCR slide captures as an LLM context section with `[mm:ss]` stamps. */
export function formatLiveContextForPrompt(
    ctx: RecordingLiveContext | null | undefined,
): string {
    if (!ctx) return "";
    const sections: string[] = [];

    if (ctx.highlights.length > 0) {
        const lines = ctx.highlights.map(
            (h) =>
                `- [${formatSegmentTimestamp(h.timestampSeconds)}] ${h.text}`,
        );
        sections.push(`User Highlights & Live Notes:\n${lines.join("\n")}`);
    }

    if (ctx.slides.length > 0) {
        const blocks = ctx.slides.map(
            (s) =>
                `[${formatSegmentTimestamp(s.timestampSeconds)}] ${s.label}:\n${s.ocrText}`,
        );
        sections.push(
            `Captured Slides / Whiteboard (OCR):\n${blocks.join("\n\n")}`,
        );
    }

    return sections.join("\n\n");
}
