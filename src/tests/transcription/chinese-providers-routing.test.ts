import type { OpenAI } from "openai";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { splitAudioSegments, transcodeToMp3 } = vi.hoisted(() => ({
    splitAudioSegments: vi.fn(),
    transcodeToMp3: vi.fn(),
}));

vi.mock("@/lib/transcription/ffmpeg", () => ({
    splitAudioSegments,
    transcodeToMp3,
}));

vi.mock("@/lib/env", () => ({
    env: {
        WHISPER_REQUEST_TIMEOUT_MS: 60_000,
    },
}));

import { chatTranscribe } from "@/lib/transcription/chat-transcribe";
import { getResponseFormat } from "@/lib/transcription/format";

describe("Chinese providers transcription support", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("chunks long audio in chatTranscribe and wraps data URI when useAudioDataUrl is true (Xiaomi MiMo)", async () => {
        splitAudioSegments.mockResolvedValue([
            {
                buffer: Buffer.from("mp3-part-1"),
                index: 0,
                count: 2,
                startSeconds: 0,
                durationSeconds: 240,
                contentType: "audio/mpeg",
                extension: "mp3",
            },
            {
                buffer: Buffer.from("mp3-part-2"),
                index: 1,
                count: 2,
                startSeconds: 240,
                durationSeconds: 120,
                contentType: "audio/mpeg",
                extension: "mp3",
            },
        ]);

        const create = vi
            .fn()
            .mockResolvedValueOnce({
                choices: [
                    {
                        message: {
                            content:
                                "<think>transcribing chunk 1</think>\nHola parte uno.",
                        },
                    },
                ],
            })
            .mockResolvedValueOnce({
                choices: [
                    {
                        message: {
                            content: "Hola parte dos.",
                        },
                    },
                ],
            });

        const client = {
            chat: { completions: { create } },
        } as unknown as OpenAI;

        const result = await chatTranscribe({
            client,
            model: "mimo-v2.5-asr",
            audioBuffer: Buffer.from("long-m4a"),
            contentType: "audio/mp4",
            language: "es",
            maxChunkSeconds: 240,
            chunkBitrateKbps: 48,
            durationMs: 360_000,
            useAudioDataUrl: true,
        });

        expect(splitAudioSegments).toHaveBeenCalledWith(
            Buffer.from("long-m4a"),
            { segmentSeconds: 240, bitrateKbps: 48 },
        );
        expect(create).toHaveBeenCalledTimes(2);
        const firstAudio = create.mock.calls[0]?.[0]?.messages?.[0]
            ?.content?.[1]?.input_audio as { data: string; format: string };
        expect(firstAudio.format).toBe("mp3");
        expect(firstAudio.data).toBe(
            `data:audio/mp3;base64,${Buffer.from("mp3-part-1").toString("base64")}`,
        );
        expect(result.text).toBe("Hola parte uno.\n\nHola parte dos.");
    });

    it("uses json response format for glm-asr models", () => {
        expect(getResponseFormat("glm-asr-2512")).toBe("json");
        expect(getResponseFormat("whisper-1")).toBe("verbose_json");
    });
});
