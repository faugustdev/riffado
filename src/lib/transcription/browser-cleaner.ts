/**
 * Browser-local transcript cleaner powered by `runonweb/clean` (S1-mini ONNX).
 * Removes filler words, fixes punctuation and self-corrections with zero API cost.
 */

import {
    formatSegmentsAsText,
    groupSegmentsIntoTurns,
    type SpeakerNameMap,
    type TranscriptSegment,
} from "@/lib/transcription/segments";

const DEFAULT_MAX_CHUNK_CHARS = 1200;

export type CleanPhase = "idle" | "loading-model" | "cleaning";

export interface BrowserCleanProgress {
    status: Exclude<CleanPhase, "idle">;
    progress?: number;
    currentChunk?: number;
    totalChunks?: number;
}

export interface BrowserCleanOptions {
    text: string;
    segments?: TranscriptSegment[] | null;
    speakerNames?: SpeakerNameMap | null;
    styling?: "casual" | "semi-casual" | "semi-formal" | "formal";
    structure?: "prose" | "lists";
    context?: "general" | "email";
    onProgress?: (info: BrowserCleanProgress) => void;
    onPartial?: (text: string) => void;
}

export interface BrowserCleanResult {
    text: string;
    segments?: TranscriptSegment[];
}

/** Split long text into <= maxChars chunks along paragraph or sentence boundaries. */
export function chunkTextForCleaning(
    text: string,
    maxChars = DEFAULT_MAX_CHUNK_CHARS,
): string[] {
    const normalized = text.replace(/\r\n/g, "\n").trim();
    if (!normalized) return [];
    if (normalized.length <= maxChars) return [normalized];

    const paragraphs = normalized
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean);
    const chunks: string[] = [];
    let current = "";

    const flush = () => {
        if (current.trim()) {
            chunks.push(current.trim());
            current = "";
        }
    };

    for (const para of paragraphs) {
        if (para.length <= maxChars) {
            const candidate = current ? `${current}\n\n${para}` : para;
            if (candidate.length <= maxChars) {
                current = candidate;
            } else {
                flush();
                current = para;
            }
            continue;
        }

        flush();
        const sentences = para.split(/(?<=[.!?])\s+/);
        for (const sentence of sentences) {
            if (sentence.length > maxChars) {
                flush();
                for (let i = 0; i < sentence.length; i += maxChars) {
                    chunks.push(sentence.slice(i, i + maxChars).trim());
                }
                continue;
            }
            const candidate = current ? `${current} ${sentence}` : sentence;
            if (candidate.length <= maxChars) {
                current = candidate;
            } else {
                flush();
                current = sentence;
            }
        }
        flush();
    }
    flush();

    return chunks;
}

function runCleanWorker(
    chunks: string[],
    options: Pick<
        BrowserCleanOptions,
        "styling" | "structure" | "context" | "onProgress" | "onPartial"
    >,
): Promise<string[]> {
    return new Promise((resolve, reject) => {
        const worker = new Worker(
            new URL("./clean-worker.ts", import.meta.url),
            { type: "module" },
        );

        const cleanup = () => {
            worker.terminate();
        };

        worker.addEventListener("error", (event) => {
            cleanup();
            reject(
                new Error(
                    `Clean worker failed: ${event.message || "unknown error"}`,
                ),
            );
        });

        worker.addEventListener("message", (event: MessageEvent) => {
            const data = event.data ?? {};
            if (data.type === "ready") {
                worker.postMessage({
                    type: "clean",
                    chunks,
                    styling: options.styling ?? "semi-formal",
                    structure: options.structure ?? "prose",
                    context: options.context ?? "general",
                });
                return;
            }
            if (data.type === "progress") {
                options.onProgress?.({
                    status: data.status,
                    progress: data.progress,
                    currentChunk: data.currentChunk,
                    totalChunks: data.totalChunks,
                });
                return;
            }
            if (data.type === "partial" && typeof data.text === "string") {
                options.onPartial?.(data.text);
                return;
            }
            if (data.type === "complete") {
                cleanup();
                resolve(
                    Array.isArray(data.cleanedChunks)
                        ? (data.cleanedChunks as string[])
                        : [],
                );
                return;
            }
            if (data.type === "error") {
                cleanup();
                reject(
                    new Error(
                        typeof data.error === "string"
                            ? data.error
                            : "Browser cleanup failed",
                    ),
                );
            }
        });
    });
}

/**
 * Clean a transcript locally in the browser using S1-mini (`runonweb/clean`).
 * Preserves speaker turns and timestamps when structured `segments` exist.
 */
export async function cleanTranscriptInBrowser(
    options: BrowserCleanOptions,
): Promise<BrowserCleanResult> {
    const { text, segments, speakerNames } = options;

    if (segments && segments.length > 0) {
        const turns = groupSegmentsIntoTurns(segments);
        const turnTexts = turns.map((turn) => turn.text);
        const cleanedTexts = await runCleanWorker(turnTexts, options);
        const cleanedSegments: TranscriptSegment[] = turns.map(
            (turn, index) => ({
                ...turn,
                text: cleanedTexts[index]?.trim() || turn.text,
            }),
        );
        return {
            text: formatSegmentsAsText(cleanedSegments, speakerNames),
            segments: cleanedSegments,
        };
    }

    const chunks = chunkTextForCleaning(text);
    const cleanedChunks = await runCleanWorker(chunks, options);
    return {
        text: cleanedChunks.join("\n\n").trim() || text.trim(),
    };
}
