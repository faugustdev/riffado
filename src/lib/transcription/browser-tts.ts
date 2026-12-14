import { float32ToWavBlob, type TTSSize } from "runonweb/tts";

export interface LocalTtsVoicePreset {
    id: string;
    label: string;
    size: TTSSize;
    voice: string;
    language: string;
}

export const LOCAL_TTS_VOICE_PRESETS: readonly LocalTtsVoicePreset[] = [
    {
        id: "supertonic-es-f1",
        label: "Spanish · Supertonic F1 (HD)",
        size: "multi",
        voice: "st_f1",
        language: "es",
    },
    {
        id: "supertonic-es-m1",
        label: "Spanish · Supertonic M1 (HD)",
        size: "multi",
        voice: "st_m1",
        language: "es",
    },
    {
        id: "kokoro-en-heart",
        label: "English · Kokoro Heart (Fast)",
        size: "small",
        voice: "af_heart",
        language: "en",
    },
    {
        id: "kokoro-en-michael",
        label: "English · Kokoro Michael (Fast)",
        size: "small",
        voice: "am_michael",
        language: "en",
    },
    {
        id: "supertonic-en-f1",
        label: "English · Supertonic F1 (HD)",
        size: "multi",
        voice: "st_f1",
        language: "en",
    },
    {
        id: "supertonic-pt-f1",
        label: "Portuguese · Supertonic F1 (HD)",
        size: "multi",
        voice: "st_f1",
        language: "pt",
    },
    {
        id: "supertonic-fr-f1",
        label: "French · Supertonic F1 (HD)",
        size: "multi",
        voice: "st_f1",
        language: "fr",
    },
    {
        id: "kokoro-es-dora",
        label: "Spanish · Kokoro Dora (Light)",
        size: "small",
        voice: "ef_dora",
        language: "es",
    },
] as const;

export type LocalTtsStatus =
    | "idle"
    | "loading-model"
    | "synthesizing"
    | "playing"
    | "paused";

export interface LocalTtsState {
    status: LocalTtsStatus;
    progress?: number;
    currentSentence?: string;
    chunksReady: number;
    canDownloadWav: boolean;
}

interface WorkerChunkMessage {
    type: "chunk";
    jobId: number;
    chunkIndex: number;
    text: string;
    samplingRate: number;
    audio: Float32Array;
}

interface WorkerProgressMessage {
    type: "progress";
    jobId: number;
    status: "loading-model";
    progress?: number;
}

interface WorkerDoneMessage {
    type: "done";
    jobId: number;
}

interface WorkerErrorMessage {
    type: "error";
    jobId: number;
    message: string;
}

type WorkerResponse =
    | WorkerChunkMessage
    | WorkerProgressMessage
    | WorkerDoneMessage
    | WorkerErrorMessage;

/** Pick the best default local TTS voice preset for a language code or text hint. */
export function pickDefaultTtsVoicePreset(
    languageHint?: string | null,
): LocalTtsVoicePreset {
    const code = languageHint?.trim().toLowerCase().split(/[-_]/)[0] ?? "";
    if (code === "en") return LOCAL_TTS_VOICE_PRESETS[2];
    if (code === "pt") return LOCAL_TTS_VOICE_PRESETS[5];
    if (code === "fr") return LOCAL_TTS_VOICE_PRESETS[6];
    return LOCAL_TTS_VOICE_PRESETS[0];
}

/**
 * Convert a Markdown summary (plus optional key points and action items) into
 * clean, natural prose for speech synthesis without reading Markdown symbols.
 */
export function markdownToSpeechText(
    markdown: string,
    keyPoints?: string[] | null,
    actionItems?: string[] | null,
): string {
    const cleanedLines: string[] = [];
    const lines = markdown.replace(/\r\n/g, "\n").split("\n");

    for (const raw of lines) {
        const trimmed = raw.trim();
        if (!trimmed) continue;
        if (/^([-*_])\1{2,}$/.test(trimmed)) continue;
        if (/^\|?\s*:?-{3,}:?(?:\s*\|\s*:?-{3,}:?)*\s*\|?$/.test(trimmed)) {
            continue;
        }
        if (/^```/.test(trimmed)) continue;
        if (/^!\[[^\]]*\]\([^)]+\)$/.test(trimmed)) continue;

        let line = trimmed;
        if (line.startsWith("|") && line.includes("|")) {
            const cells = line
                .replace(/^\|/, "")
                .replace(/\|$/, "")
                .split("|")
                .map((c) => c.trim())
                .filter(Boolean);
            line = cells.join(", ");
        }

        line = line
            .replace(/^#{1,6}\s+/, "")
            .replace(/^>\s?/, "")
            .replace(/^[-*]\s+\[[ xX]\]\s+/, "")
            .replace(/^[-*]\s+/, "")
            .replace(/^\d+[.)]\s+/, "")
            .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
            .replace(/\[\d{1,2}(?::\d{2}){1,2}\]/g, "")
            .replace(/\*\*([^*]+)\*\*/g, "$1")
            .replace(/~~([^~]+)~~/g, "$1")
            .replace(/`([^`]+)`/g, "$1")
            .replace(/\*([^*]+)\*/g, "$1")
            .replace(/\s+/g, " ")
            .trim();

        if (!line) continue;
        if (!/[.!?…:;]$/.test(line)) {
            line = `${line}.`;
        }
        cleanedLines.push(line);
    }

    if (keyPoints && keyPoints.length > 0) {
        cleanedLines.push(
            ...keyPoints
                .map((p) => p.replace(/\[\d{1,2}(?::\d{2}){1,2}\]/g, "").trim())
                .filter(Boolean)
                .map((p) => (/[.!?…]$/.test(p) ? p : `${p}.`)),
        );
    }

    if (actionItems && actionItems.length > 0) {
        cleanedLines.push(
            ...actionItems
                .map((a) => a.replace(/\[\d{1,2}(?::\d{2}){1,2}\]/g, "").trim())
                .filter(Boolean)
                .map((a) => (/[.!?…]$/.test(a) ? a : `${a}.`)),
        );
    }

    return cleanedLines.join(" ").replace(/\s+/g, " ").trim();
}

function concatSamples(chunks: Float32Array[]): Float32Array {
    const total = chunks.reduce((sum, c) => sum + c.length, 0);
    const out = new Float32Array(total);
    let offset = 0;
    for (const chunk of chunks) {
        out.set(chunk, offset);
        offset += chunk.length;
    }
    return out;
}

/**
 * Browser-side streaming TTS player backed by a dedicated `runonweb/tts`
 * Web Worker and Web Audio API gapless scheduling.
 */
export class BrowserTtsPlayer {
    #worker: Worker | null = null;
    #audioCtx: AudioContext | null = null;
    #activeSources: AudioBufferSourceNode[] = [];
    #nextStartTime = 0;
    #jobId = 0;
    #synthesizedChunks: Float32Array[] = [];
    #samplingRate = 24_000;
    #streamComplete = false;
    #state: LocalTtsState = {
        status: "idle",
        chunksReady: 0,
        canDownloadWav: false,
    };
    #onStateChange?: (state: LocalTtsState) => void;
    #onError?: (message: string) => void;

    constructor(callbacks?: {
        onStateChange?: (state: LocalTtsState) => void;
        onError?: (message: string) => void;
    }) {
        this.#onStateChange = callbacks?.onStateChange;
        this.#onError = callbacks?.onError;
    }

    #emit(patch: Partial<LocalTtsState>) {
        this.#state = { ...this.#state, ...patch };
        this.#onStateChange?.(this.#state);
    }

    #ensureWorker(): Worker {
        if (!this.#worker) {
            this.#worker = new Worker(
                new URL("./tts-worker.ts", import.meta.url),
                { type: "module" },
            );
            this.#worker.addEventListener(
                "message",
                (event: MessageEvent<WorkerResponse>) => {
                    this.#handleMessage(event.data);
                },
            );
            this.#worker.addEventListener("error", (event) => {
                this.#onError?.(event.message || "Local TTS worker crashed");
                this.stop();
            });
        }
        return this.#worker;
    }

    #ensureAudioContext(): AudioContext {
        if (!this.#audioCtx || this.#audioCtx.state === "closed") {
            this.#audioCtx = new AudioContext();
        }
        return this.#audioCtx;
    }

    #handleMessage(msg: WorkerResponse) {
        if (msg.jobId !== this.#jobId) return;

        if (msg.type === "progress") {
            this.#emit({
                status: "loading-model",
                progress: msg.progress,
            });
            return;
        }

        if (msg.type === "error") {
            this.#onError?.(msg.message);
            this.stop();
            return;
        }

        if (msg.type === "chunk") {
            this.#synthesizedChunks.push(msg.audio);
            this.#samplingRate = msg.samplingRate;
            this.#scheduleChunk(msg.audio, msg.samplingRate, msg.text);
            this.#emit({
                status: this.#state.status === "paused" ? "paused" : "playing",
                currentSentence: msg.text,
                chunksReady: this.#synthesizedChunks.length,
                canDownloadWav: true,
            });
            return;
        }

        if (msg.type === "done") {
            this.#streamComplete = true;
            this.#checkFinished();
        }
    }

    #scheduleChunk(
        samples: Float32Array,
        samplingRate: number,
        sentence: string,
    ) {
        const ctx = this.#ensureAudioContext();
        if (ctx.state === "suspended" && this.#state.status !== "paused") {
            void ctx.resume();
        }

        const buffer = ctx.createBuffer(1, samples.length, samplingRate);
        buffer.getChannelData(0).set(samples);

        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);

        const startAt = Math.max(ctx.currentTime + 0.03, this.#nextStartTime);
        this.#nextStartTime = startAt + buffer.duration;
        this.#activeSources.push(source);

        source.onended = () => {
            this.#activeSources = this.#activeSources.filter(
                (s) => s !== source,
            );
            this.#checkFinished();
        };

        source.start(startAt);
        this.#emit({ currentSentence: sentence });
    }

    #checkFinished() {
        if (this.#streamComplete && this.#activeSources.length === 0) {
            this.#emit({
                status: "idle",
                currentSentence: undefined,
                canDownloadWav: this.#synthesizedChunks.length > 0,
            });
        }
    }

    /** Start synthesizing and playing `text` sentence-by-sentence in the browser. */
    async play(options: {
        text: string;
        preset: LocalTtsVoicePreset;
        speed?: number;
    }): Promise<void> {
        const spokenText = options.text.trim();
        if (!spokenText) {
            this.#onError?.("Nothing to read aloud.");
            return;
        }

        this.#stopPlaybackOnly();
        const jobId = ++this.#jobId;
        this.#synthesizedChunks = [];
        this.#streamComplete = false;
        this.#nextStartTime = 0;

        const ctx = this.#ensureAudioContext();
        if (ctx.state === "suspended") {
            await ctx.resume();
        }

        this.#emit({
            status: "loading-model",
            progress: 0,
            currentSentence: undefined,
            chunksReady: 0,
            canDownloadWav: false,
        });

        const worker = this.#ensureWorker();
        worker.postMessage({
            type: "speak",
            jobId,
            text: spokenText,
            size: options.preset.size,
            voice: options.preset.voice,
            language: options.preset.language,
            speed: options.speed ?? 1.0,
        });
    }

    async pause(): Promise<void> {
        if (this.#audioCtx && this.#audioCtx.state === "running") {
            await this.#audioCtx.suspend();
            this.#emit({ status: "paused" });
        }
    }

    async resume(): Promise<void> {
        if (this.#audioCtx && this.#audioCtx.state === "suspended") {
            await this.#audioCtx.resume();
            this.#emit({ status: "playing" });
        }
    }

    #stopPlaybackOnly() {
        for (const source of this.#activeSources) {
            try {
                source.onended = null;
                source.stop();
                source.disconnect();
            } catch {
                // Source may have already finished.
            }
        }
        this.#activeSources = [];
        this.#nextStartTime = 0;
    }

    stop(): void {
        const prevJob = this.#jobId;
        this.#jobId += 1;
        this.#worker?.postMessage({ type: "cancel", jobId: prevJob });
        this.#stopPlaybackOnly();
        if (this.#audioCtx && this.#audioCtx.state === "suspended") {
            void this.#audioCtx.resume();
        }
        this.#emit({
            status: "idle",
            progress: undefined,
            currentSentence: undefined,
            canDownloadWav: this.#synthesizedChunks.length > 0,
        });
    }

    /** Export all synthesized PCM chunks so far as a downloadable WAV Blob. */
    getWavBlob(): Blob | null {
        if (this.#synthesizedChunks.length === 0) return null;
        return float32ToWavBlob(
            concatSamples(this.#synthesizedChunks),
            this.#samplingRate,
        );
    }

    dispose(): void {
        this.stop();
        this.#worker?.terminate();
        this.#worker = null;
        if (this.#audioCtx && this.#audioCtx.state !== "closed") {
            void this.#audioCtx.close();
        }
        this.#audioCtx = null;
    }
}
