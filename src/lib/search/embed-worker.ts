import { type ProgressInfo, TextEmbedder } from "runonweb/embed";

interface EmbedRequest {
    type: "embed";
    jobId: number;
    texts: string[];
}

const BATCH_SIZE = 16;

let embedder: TextEmbedder | null = null;
let currentJobId = 0;

function ensureEmbedder(): TextEmbedder {
    if (!embedder) {
        embedder = new TextEmbedder({
            device: "auto",
            onProgress: (info: ProgressInfo) => {
                if (info.status === "embedding" || info.status === "done") {
                    return;
                }
                const pct =
                    typeof info.progress === "number"
                        ? Math.max(0, Math.min(100, Math.round(info.progress)))
                        : undefined;
                self.postMessage({
                    type: "progress",
                    jobId: currentJobId,
                    status: "loading-model",
                    progress: pct,
                });
            },
        });
    }
    return embedder;
}

self.addEventListener("message", async (event: MessageEvent<EmbedRequest>) => {
    const { jobId, texts } = event.data;
    currentJobId = jobId;

    try {
        const instance = ensureEmbedder();
        self.postMessage({
            type: "progress",
            jobId,
            status: "loading-model",
            progress: 0,
        });
        await instance.load();

        const vectors: Float32Array[] = [];
        const total = texts.length;
        for (let offset = 0; offset < total; offset += BATCH_SIZE) {
            const batch = texts.slice(offset, offset + BATCH_SIZE);
            const { embeddings } = await instance.embed(batch);
            for (const vec of embeddings) {
                vectors.push(new Float32Array(vec));
            }
            self.postMessage({
                type: "progress",
                jobId,
                status: "indexing",
                completed: Math.min(offset + batch.length, total),
                total,
            });
        }

        const transfers = vectors.map((v) => v.buffer);
        self.postMessage(
            {
                type: "result",
                jobId,
                vectors,
            },
            transfers,
        );
    } catch (err) {
        self.postMessage({
            type: "error",
            jobId,
            message:
                err instanceof Error ? err.message : "Local embedding failed",
        });
    }
});
