import {
    chunkTranscriptForRag,
    rankSemanticMatches,
    type SemanticMatch,
    type TranscriptChunk,
} from "@/lib/search/transcript-chunks";
import type {
    SpeakerNameMap,
    TranscriptSegment,
} from "@/lib/transcription/segments";

export interface SemanticIndexProgress {
    status: "loading-model" | "indexing";
    progress?: number;
    completed?: number;
    total?: number;
}

export interface IndexableRecordingInput {
    recordingId: string;
    recordingTitle: string;
    text: string;
    segments?: TranscriptSegment[] | null;
    speakerNames?: SpeakerNameMap | null;
}

interface IndexedEntry {
    fingerprint: string;
    items: Array<{ chunk: TranscriptChunk; vector: Float32Array }>;
}

interface WorkerProgressMsg {
    type: "progress";
    jobId: number;
    status: "loading-model" | "indexing";
    progress?: number;
    completed?: number;
    total?: number;
}

interface WorkerResultMsg {
    type: "result";
    jobId: number;
    vectors: Float32Array[];
}

interface WorkerErrorMsg {
    type: "error";
    jobId: number;
    message: string;
}

type WorkerMsg = WorkerProgressMsg | WorkerResultMsg | WorkerErrorMsg;

const indexCache = new Map<string, IndexedEntry>();
let sharedWorker: Worker | null = null;
let nextJobId = 1;
const pendingJobs = new Map<
    number,
    {
        resolve: (vectors: Float32Array[]) => void;
        reject: (err: Error) => void;
        onProgress?: (progress: SemanticIndexProgress) => void;
    }
>();

function computeFingerprint(input: IndexableRecordingInput): string {
    const segCount = input.segments?.length ?? 0;
    const speakerCount = input.speakerNames
        ? Object.keys(input.speakerNames).length
        : 0;
    return `${input.recordingTitle}:${input.text.length}:${segCount}:${speakerCount}:${input.text.slice(0, 40)}`;
}

function getWorker(): Worker {
    if (!sharedWorker) {
        sharedWorker = new Worker(
            new URL("./embed-worker.ts", import.meta.url),
            { type: "module" },
        );
        sharedWorker.addEventListener(
            "message",
            (event: MessageEvent<WorkerMsg>) => {
                const msg = event.data;
                const job = pendingJobs.get(msg.jobId);
                if (!job) return;

                if (msg.type === "progress") {
                    job.onProgress?.({
                        status: msg.status,
                        progress: msg.progress,
                        completed: msg.completed,
                        total: msg.total,
                    });
                    return;
                }

                pendingJobs.delete(msg.jobId);
                if (msg.type === "error") {
                    job.reject(new Error(msg.message));
                } else {
                    job.resolve(msg.vectors);
                }
            },
        );
        sharedWorker.addEventListener("error", (event) => {
            const err = new Error(event.message || "Embedding worker crashed");
            for (const job of pendingJobs.values()) {
                job.reject(err);
            }
            pendingJobs.clear();
            sharedWorker?.terminate();
            sharedWorker = null;
        });
    }
    return sharedWorker;
}

function embedTextsInWorker(
    texts: string[],
    onProgress?: (progress: SemanticIndexProgress) => void,
): Promise<Float32Array[]> {
    if (texts.length === 0) return Promise.resolve([]);
    const worker = getWorker();
    const jobId = nextJobId++;
    return new Promise<Float32Array[]>((resolve, reject) => {
        pendingJobs.set(jobId, { resolve, reject, onProgress });
        worker.postMessage({ type: "embed", jobId, texts });
    });
}

/** Index a single recording's transcript chunks locally and cache vectors in memory. */
export async function indexRecordingLocally(
    input: IndexableRecordingInput,
    onProgress?: (progress: SemanticIndexProgress) => void,
): Promise<number> {
    const fingerprint = computeFingerprint(input);
    const existing = indexCache.get(input.recordingId);
    if (existing && existing.fingerprint === fingerprint) {
        return existing.items.length;
    }

    const chunks = chunkTranscriptForRag(input);
    if (chunks.length === 0) {
        indexCache.set(input.recordingId, { fingerprint, items: [] });
        return 0;
    }

    const vectors = await embedTextsInWorker(
        chunks.map((c) => c.text),
        onProgress,
    );
    const items = chunks.map((chunk, idx) => ({
        chunk,
        vector: vectors[idx],
    }));
    indexCache.set(input.recordingId, { fingerprint, items });
    return items.length;
}

/** Return the cached chunk count for a recording, or 0 if not yet indexed. */
export function getIndexedChunkCount(recordingId: string): number {
    return indexCache.get(recordingId)?.items.length ?? 0;
}

/** Retrieve the top-K semantically relevant timestamped chunks from one recording. */
export async function searchRecordingLocally(
    input: IndexableRecordingInput,
    query: string,
    options: {
        topK?: number;
        minScore?: number;
        onProgress?: (progress: SemanticIndexProgress) => void;
    } = {},
): Promise<SemanticMatch[]> {
    const trimmed = query.trim();
    if (!trimmed) return [];

    await indexRecordingLocally(input, options.onProgress);
    const entry = indexCache.get(input.recordingId);
    if (!entry || entry.items.length === 0) return [];

    const [queryVector] = await embedTextsInWorker([trimmed]);
    return rankSemanticMatches(queryVector, entry.items, {
        queryText: trimmed,
        topK: options.topK ?? 8,
        minScore: options.minScore ?? 0.05,
    });
}

/** Index all transcribed library recordings incrementally and search semantically across them. */
export async function searchLibraryLocally(
    inputs: IndexableRecordingInput[],
    query: string,
    options: {
        topK?: number;
        minScore?: number;
        onProgress?: (progress: SemanticIndexProgress) => void;
    } = {},
): Promise<SemanticMatch[]> {
    const trimmed = query.trim();
    if (!trimmed || inputs.length === 0) return [];

    const unindexed: IndexableRecordingInput[] = [];
    for (const input of inputs) {
        const fp = computeFingerprint(input);
        const cached = indexCache.get(input.recordingId);
        if (!cached || cached.fingerprint !== fp) {
            unindexed.push(input);
        }
    }

    if (unindexed.length > 0) {
        const allPendingChunks: TranscriptChunk[] = [];
        const chunksByRecording = new Map<
            string,
            { fingerprint: string; chunks: TranscriptChunk[] }
        >();
        for (const input of unindexed) {
            const chunks = chunkTranscriptForRag(input);
            chunksByRecording.set(input.recordingId, {
                fingerprint: computeFingerprint(input),
                chunks,
            });
            allPendingChunks.push(...chunks);
        }

        if (allPendingChunks.length > 0) {
            const vectors = await embedTextsInWorker(
                allPendingChunks.map((c) => c.text),
                options.onProgress,
            );
            let cursor = 0;
            for (const [recordingId, data] of chunksByRecording.entries()) {
                const items = data.chunks.map((chunk) => ({
                    chunk,
                    vector: vectors[cursor++],
                }));
                indexCache.set(recordingId, {
                    fingerprint: data.fingerprint,
                    items,
                });
            }
        }
    }

    const pool: Array<{ chunk: TranscriptChunk; vector: Float32Array }> = [];
    for (const input of inputs) {
        const entry = indexCache.get(input.recordingId);
        if (entry) pool.push(...entry.items);
    }
    if (pool.length === 0) return [];

    const [queryVector] = await embedTextsInWorker([trimmed]);
    return rankSemanticMatches(queryVector, pool, {
        queryText: trimmed,
        topK: options.topK ?? 10,
        minScore: options.minScore ?? 0.16,
    });
}
