import { hasPair, type ProgressInfo, Translator } from "runonweb/translate";
import type { UiLocale } from "@/lib/i18n/messages";

export interface LocalTranslationLanguage {
    code: string;
    label: string;
}

export const LOCAL_TRANSLATION_LANGUAGES: readonly LocalTranslationLanguage[] =
    [
        { code: "es", label: "Spanish" },
        { code: "en", label: "English" },
        { code: "pt", label: "Portuguese" },
        { code: "fr", label: "French" },
        { code: "de", label: "German" },
        { code: "it", label: "Italian" },
        { code: "nl", label: "Dutch" },
        { code: "ca", label: "Catalan" },
        { code: "pl", label: "Polish" },
        { code: "ru", label: "Russian" },
        { code: "uk", label: "Ukrainian" },
        { code: "ja", label: "Japanese" },
        { code: "ko", label: "Korean" },
        { code: "zh", label: "Chinese" },
        { code: "ar", label: "Arabic" },
        { code: "tr", label: "Turkish" },
        { code: "hi", label: "Hindi" },
        { code: "sv", label: "Swedish" },
        { code: "vi", label: "Vietnamese" },
        { code: "id", label: "Indonesian" },
    ] as const;

const SUPPORTED_CODES = new Set(LOCAL_TRANSLATION_LANGUAGES.map((l) => l.code));

export interface BrowserTranslateProgress {
    status: "loading-model" | "translating";
    progress?: number;
    currentChunk?: number;
    totalChunks?: number;
}

type TranslateSegmentFn = (
    text: string,
    from: string,
    to: string,
) => Promise<string>;

let sharedTranslator: Translator | null = null;
let activeProgressListener: ((info: ProgressInfo) => void) | null = null;

function getSharedTranslator(from: string, to: string): Translator {
    if (!sharedTranslator) {
        sharedTranslator = new Translator({
            from,
            to,
            onProgress: (info) => {
                activeProgressListener?.(info);
            },
        });
    }
    return sharedTranslator;
}

/** Normalize an ISO/BCP-47 language tag to a supported local translation code. */
export function normalizeTranslationLanguage(
    code: string | null | undefined,
): string | null {
    if (!code) return null;
    const cleaned = code.trim().toLowerCase();
    if (!cleaned) return null;
    if (cleaned.startsWith("zh")) return "zh";
    const base = cleaned.split(/[-_]/)[0] ?? cleaned;
    return SUPPORTED_CODES.has(base) ? base : null;
}

/** Pick a sensible default `(from, to)` translation pair from a detected transcript language. */
export function detectDefaultTranslationPair(
    detectedLanguage?: string | null,
): { from: string; to: string } {
    const normalized = normalizeTranslationLanguage(detectedLanguage);
    if (normalized && normalized !== "en") {
        return { from: normalized, to: "en" };
    }
    if (normalized === "en") {
        return { from: "en", to: "es" };
    }
    return { from: "es", to: "en" };
}

/** True when `from -> to` is supported locally by Firefox Translations (direct or via English). */
export function canTranslatePairLocally(from: string, to: string): boolean {
    if (from === to) return false;
    return hasPair(from, to);
}

/** Return the display label for a translation language code in the UI locale. */
export function translationLanguageLabel(
    code: string,
    locale: UiLocale = "en",
): string {
    const known = LOCAL_TRANSLATION_LANGUAGES.find((l) => l.code === code);
    if (!known) return code.toUpperCase();
    if (locale === "en") return known.label;
    try {
        const name = new Intl.DisplayNames([locale], { type: "language" }).of(
            code,
        );
        return name
            ? name.charAt(0).toUpperCase() + name.slice(1)
            : known.label;
    } catch {
        return known.label;
    }
}

const HR_RE = /^\s*([-*_])\1{2,}\s*$/;
const TABLE_SEP_RE = /^\s*\|?\s*:?-{3,}:?(?:\s*\|\s*:?-{3,}:?)*\s*\|?\s*$/;
const PREFIX_RE =
    /^(\s*(?:#{1,6}\s+|>\s?|[-*]\s+\[[ xX]\]\s+|[-*]\s+|\d+[.)]\s+))(.*)$/;
const TIMESTAMP_TOKEN_RE = /\[(\d{1,2}(?::\d{2}){1,2})\]/g;

function splitTableCells(line: string): {
    leadingPipe: boolean;
    trailingPipe: boolean;
    cells: string[];
} {
    const trimmed = line.trim();
    const leadingPipe = trimmed.startsWith("|");
    const trailingPipe = trimmed.endsWith("|");
    let body = trimmed;
    if (leadingPipe) body = body.slice(1);
    if (trailingPipe) body = body.slice(0, -1);
    const cells = body.split("|").map((c) => c.trim());
    return { leadingPipe, trailingPipe, cells };
}

async function translatePreservingTimestamps(
    text: string,
    from: string,
    to: string,
    translateSegment: TranslateSegmentFn,
): Promise<string> {
    if (!text.trim()) return text;
    const matches = [...text.matchAll(TIMESTAMP_TOKEN_RE)];
    if (matches.length === 0) {
        return translateSegment(text, from, to);
    }

    // Split around `[mm:ss]` tokens so each natural-language slice translates
    // cleanly without neural MT mangling or dropping timestamp brackets.
    const parts: string[] = [];
    let cursor = 0;
    for (const match of matches) {
        const index = match.index ?? 0;
        if (index > cursor) {
            const slice = text.slice(cursor, index);
            if (slice.trim()) {
                const leadingSpace = slice.match(/^\s*/)?.[0] ?? "";
                const trailingSpace = slice.match(/\s*$/)?.[0] ?? "";
                const translated = await translateSegment(
                    slice.trim(),
                    from,
                    to,
                );
                parts.push(`${leadingSpace}${translated}${trailingSpace}`);
            } else {
                parts.push(slice);
            }
        }
        parts.push(match[0]);
        cursor = index + match[0].length;
    }
    if (cursor < text.length) {
        const tail = text.slice(cursor);
        if (tail.trim()) {
            const leadingSpace = tail.match(/^\s*/)?.[0] ?? "";
            const trailingSpace = tail.match(/\s*$/)?.[0] ?? "";
            const translated = await translateSegment(tail.trim(), from, to);
            parts.push(`${leadingSpace}${translated}${trailingSpace}`);
        } else {
            parts.push(tail);
        }
    }
    return parts.join("");
}

function createBergamotSegmentTranslator(
    from: string,
    to: string,
    onProgress?: (progress: BrowserTranslateProgress) => void,
): {
    prepare: () => Promise<void>;
    translate: TranslateSegmentFn;
    cleanup: () => void;
} {
    if (!canTranslatePairLocally(from, to)) {
        throw new Error(
            `Local translation pair ${from} -> ${to} is not supported.`,
        );
    }

    const translator = getSharedTranslator(from, to);
    const listener = (info: ProgressInfo) => {
        if (
            info.status === "ready" ||
            info.status === "done" ||
            info.status === "translating"
        ) {
            return;
        }
        const pct =
            typeof info.progress === "number"
                ? Math.max(0, Math.min(100, Math.round(info.progress)))
                : undefined;
        onProgress?.({ status: "loading-model", progress: pct });
    };

    return {
        async prepare() {
            activeProgressListener = listener;
            onProgress?.({ status: "loading-model", progress: 0 });
            await translator.load();
        },
        async translate(text: string, src: string, tgt: string) {
            const { text: out } = await translator.translate(text, {
                from: src,
                to: tgt,
            });
            return out;
        },
        cleanup() {
            if (activeProgressListener === listener) {
                activeProgressListener = null;
            }
        },
    };
}

/**
 * Translate Markdown content locally in the browser while preserving headings,
 * lists, blockquotes, GFM pipe tables, horizontal rules, and `[mm:ss]` timestamps.
 */
export async function translateMarkdownInBrowser(options: {
    markdown: string;
    from: string;
    to: string;
    onProgress?: (progress: BrowserTranslateProgress) => void;
    /** Optional override for deterministic unit tests. */
    translateSegment?: TranslateSegmentFn;
}): Promise<string> {
    const { markdown, from, to, onProgress, translateSegment } = options;
    if (!markdown.trim() || from === to) return markdown;

    let segmentFn = translateSegment;
    let cleanup: (() => void) | undefined;

    if (!segmentFn) {
        const engine = createBergamotSegmentTranslator(from, to, onProgress);
        cleanup = engine.cleanup;
        await engine.prepare();
        segmentFn = engine.translate;
    }

    try {
        const lines = markdown.replace(/\r\n/g, "\n").split("\n");
        const translatableIndices = lines.reduce<number[]>((acc, line, idx) => {
            const trimmed = line.trim();
            if (trimmed && !HR_RE.test(line) && !TABLE_SEP_RE.test(line)) {
                acc.push(idx);
            }
            return acc;
        }, []);

        const total = Math.max(translatableIndices.length, 1);
        let completed = 0;
        const output = [...lines];

        for (const idx of translatableIndices) {
            completed += 1;
            onProgress?.({
                status: "translating",
                currentChunk: completed,
                totalChunks: total,
            });
            const line = lines[idx];

            if (line.includes("|") && line.trim().startsWith("|")) {
                const { leadingPipe, trailingPipe, cells } =
                    splitTableCells(line);
                const translatedCells: string[] = [];
                for (const cell of cells) {
                    translatedCells.push(
                        await translatePreservingTimestamps(
                            cell,
                            from,
                            to,
                            segmentFn,
                        ),
                    );
                }
                const inner = translatedCells.join(" | ");
                output[idx] =
                    `${leadingPipe ? "| " : ""}${inner}${trailingPipe ? " |" : ""}`;
                continue;
            }

            const prefixMatch = line.match(PREFIX_RE);
            if (prefixMatch) {
                const [, prefix, rest] = prefixMatch;
                const translatedRest = await translatePreservingTimestamps(
                    rest,
                    from,
                    to,
                    segmentFn,
                );
                output[idx] = `${prefix}${translatedRest}`;
                continue;
            }

            output[idx] = await translatePreservingTimestamps(
                line,
                from,
                to,
                segmentFn,
            );
        }

        return output.join("\n");
    } finally {
        cleanup?.();
    }
}

/** Translate a full summary note (Markdown summary + keyPoints + actionItems) offline in the browser. */
export async function translateSummaryNoteInBrowser(options: {
    summary: string;
    keyPoints: string[];
    actionItems: string[];
    from: string;
    to: string;
    onProgress?: (progress: BrowserTranslateProgress) => void;
    translateSegment?: TranslateSegmentFn;
}): Promise<{
    summary: string;
    keyPoints: string[];
    actionItems: string[];
}> {
    const {
        summary,
        keyPoints,
        actionItems,
        from,
        to,
        onProgress,
        translateSegment,
    } = options;

    let segmentFn = translateSegment;
    let cleanup: (() => void) | undefined;

    if (!segmentFn) {
        const engine = createBergamotSegmentTranslator(from, to, onProgress);
        cleanup = engine.cleanup;
        await engine.prepare();
        segmentFn = engine.translate;
    }

    try {
        const translatedSummary = await translateMarkdownInBrowser({
            markdown: summary,
            from,
            to,
            onProgress,
            translateSegment: segmentFn,
        });

        const listTotal = keyPoints.length + actionItems.length;
        let listDone = 0;

        const translatedKeyPoints: string[] = [];
        for (const point of keyPoints) {
            listDone += 1;
            if (listTotal > 0) {
                onProgress?.({
                    status: "translating",
                    currentChunk: listDone,
                    totalChunks: listTotal,
                });
            }
            translatedKeyPoints.push(
                await translatePreservingTimestamps(point, from, to, segmentFn),
            );
        }

        const translatedActionItems: string[] = [];
        for (const item of actionItems) {
            listDone += 1;
            if (listTotal > 0) {
                onProgress?.({
                    status: "translating",
                    currentChunk: listDone,
                    totalChunks: listTotal,
                });
            }
            translatedActionItems.push(
                await translatePreservingTimestamps(item, from, to, segmentFn),
            );
        }

        return {
            summary: translatedSummary,
            keyPoints: translatedKeyPoints,
            actionItems: translatedActionItems,
        };
    } finally {
        cleanup?.();
    }
}

/** Translate an ordered list of transcript blocks locally in the browser, preserving indices. */
export async function translateTextsInBrowser(options: {
    texts: string[];
    from: string;
    to: string;
    onProgress?: (progress: BrowserTranslateProgress) => void;
    translateSegment?: TranslateSegmentFn;
}): Promise<string[]> {
    const { texts, from, to, onProgress, translateSegment } = options;
    if (texts.length === 0 || from === to) return texts;

    let segmentFn = translateSegment;
    let cleanup: (() => void) | undefined;

    if (!segmentFn) {
        const engine = createBergamotSegmentTranslator(from, to, onProgress);
        cleanup = engine.cleanup;
        await engine.prepare();
        segmentFn = engine.translate;
    }

    try {
        const results: string[] = [];
        const total = texts.length;
        for (let i = 0; i < total; i++) {
            onProgress?.({
                status: "translating",
                currentChunk: i + 1,
                totalChunks: total,
            });
            const text = texts[i];
            if (!text.trim()) {
                results.push(text);
                continue;
            }
            results.push(await segmentFn(text, from, to));
        }
        return results;
    } finally {
        cleanup?.();
    }
}
