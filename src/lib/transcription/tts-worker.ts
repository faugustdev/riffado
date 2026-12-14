import { type ProgressInfo, TextToSpeech, type TTSSize } from "runonweb/tts";

interface SpeakRequest {
    type: "speak";
    jobId: number;
    text: string;
    size: TTSSize;
    voice: string;
    language: string;
    speed: number;
}

interface CancelRequest {
    type: "cancel";
    jobId: number;
}

type WorkerRequest = SpeakRequest | CancelRequest;

let activeTts: TextToSpeech | null = null;
let activeSize: TTSSize | null = null;
let currentJobId = 0;

function ensureTts(
    size: TTSSize,
    voice: string,
    language: string,
): TextToSpeech {
    if (activeTts && activeSize === size) {
        return activeTts;
    }
    if (activeTts) {
        activeTts.dispose();
        activeTts = null;
        activeSize = null;
    }
    activeSize = size;
    activeTts = new TextToSpeech({
        size,
        voice,
        language,
        device: "auto",
        onProgress: (info: ProgressInfo) => {
            if (info.status === "synthesizing" || info.status === "done") {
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
    return activeTts;
}

self.addEventListener("message", async (event: MessageEvent<WorkerRequest>) => {
    const msg = event.data;
    if (msg.type === "cancel") {
        if (msg.jobId === currentJobId) {
            currentJobId += 1;
        }
        return;
    }

    const jobId = msg.jobId;
    currentJobId = jobId;

    try {
        const tts = ensureTts(msg.size, msg.voice, msg.language);
        self.postMessage({
            type: "progress",
            jobId,
            status: "loading-model",
            progress: 0,
        });
        await tts.load();
        if (currentJobId !== jobId) return;

        let chunkIndex = 0;
        for await (const chunk of tts.speakStream(msg.text, {
            voice: msg.voice,
            language: msg.language,
            speed: msg.speed,
        })) {
            if (currentJobId !== jobId) return;
            chunkIndex += 1;
            const copy = new Float32Array(chunk.audio);
            self.postMessage(
                {
                    type: "chunk",
                    jobId,
                    chunkIndex,
                    text: chunk.text,
                    samplingRate: chunk.samplingRate,
                    audio: copy,
                },
                [copy.buffer],
            );
        }

        if (currentJobId === jobId) {
            self.postMessage({ type: "done", jobId });
        }
    } catch (err) {
        if (currentJobId === jobId) {
            self.postMessage({
                type: "error",
                jobId,
                message:
                    err instanceof Error ? err.message : "Local TTS failed",
            });
        }
    }
});
