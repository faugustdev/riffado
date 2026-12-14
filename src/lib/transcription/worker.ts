/// <reference lib="webworker" />

import { type ProgressInfo, SpeechToText } from "runonweb/stt";

const engines = new Map<string, SpeechToText>();

function getEngine(model: string, language?: string): SpeechToText {
    const key = `${model}:${language ?? "auto"}`;
    const cached = engines.get(key);
    if (cached) {
        return cached;
    }

    const stt = new SpeechToText({
        model,
        device: "auto",
        ...(language ? { language } : {}),
        onProgress: (info: ProgressInfo) => {
            if (info.status === "transcribing") {
                self.postMessage({
                    type: "progress",
                    status: "transcribing",
                });
            } else if (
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
    engines.set(key, stt);
    return stt;
}

self.addEventListener("message", async (event: MessageEvent) => {
    const { type, samples, model, language } = event.data ?? {};

    if (type !== "transcribe") {
        return;
    }

    try {
        const stt = getEngine(
            String(model || "onnx-community/whisper-base"),
            typeof language === "string" && language.trim()
                ? language.trim()
                : undefined,
        );

        await stt.load();
        self.postMessage({
            type: "progress",
            status: "transcribing",
            device: stt.device,
        });

        const result = await stt.transcribe(samples as Float32Array, {
            timestamps: "segment",
            task: "transcribe",
            onPartial: (partial: string) => {
                self.postMessage({ type: "partial", text: partial });
            },
        });

        const segments = result.chunks
            .map((chunk) => ({
                start: chunk.start,
                end: chunk.end,
                text: chunk.text.trim(),
            }))
            .filter((seg) => seg.text.length > 0);

        self.postMessage({
            type: "complete",
            text: result.text.trim(),
            segments,
            detectedLanguage:
                typeof language === "string" && language.trim()
                    ? language.trim()
                    : null,
            device: stt.device,
        });
    } catch (error) {
        self.postMessage({
            type: "error",
            error:
                error instanceof Error ? error.message : "Transcription failed",
        });
    }
});

self.postMessage({ type: "ready" });
