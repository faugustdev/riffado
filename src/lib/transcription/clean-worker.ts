/// <reference lib="webworker" />

import {
    type Context,
    type ProgressInfo,
    type Structure,
    type Styling,
    TranscriptCleaner,
} from "runonweb/clean";

let cachedCleaner: TranscriptCleaner | null = null;

function getCleaner(): TranscriptCleaner {
    if (cachedCleaner) return cachedCleaner;
    cachedCleaner = new TranscriptCleaner({
        device: "auto",
        onProgress: (info: ProgressInfo) => {
            if (
                info.status === "initiate" ||
                info.status === "download" ||
                info.status === "progress" ||
                info.status === "loading"
            ) {
                self.postMessage({
                    type: "progress",
                    status: "loading-model",
                    progress:
                        typeof info.progress === "number"
                            ? Math.round(info.progress)
                            : undefined,
                });
            }
        },
    });
    return cachedCleaner;
}

self.addEventListener("message", async (event: MessageEvent) => {
    const { type, chunks, styling, structure, context } = event.data ?? {};
    if (type !== "clean") return;

    try {
        const inputChunks = Array.isArray(chunks)
            ? chunks.filter(
                  (c): c is string => typeof c === "string" && c.trim() !== "",
              )
            : [];
        if (inputChunks.length === 0) {
            throw new Error("Nothing to clean");
        }

        const cleaner = getCleaner();
        await cleaner.load();

        const cleanedChunks: string[] = [];
        for (let i = 0; i < inputChunks.length; i++) {
            self.postMessage({
                type: "progress",
                status: "cleaning",
                currentChunk: i + 1,
                totalChunks: inputChunks.length,
                device: cleaner.device,
            });

            const { text } = await cleaner.clean(inputChunks[i], {
                styling: (styling as Styling) || "semi-formal",
                structure: (structure as Structure) || "prose",
                context: (context as Context) || "general",
                onPartial: (partial: string) => {
                    const combined = [...cleanedChunks, partial]
                        .filter(Boolean)
                        .join("\n\n");
                    self.postMessage({ type: "partial", text: combined });
                },
            });
            cleanedChunks.push(text.trim() || inputChunks[i].trim());
        }

        self.postMessage({
            type: "complete",
            cleanedChunks,
            device: cleaner.device,
        });
    } catch (error) {
        self.postMessage({
            type: "error",
            error:
                error instanceof Error
                    ? error.message
                    : "Browser transcript cleanup failed",
        });
    }
});

self.postMessage({ type: "ready" });
