import { beforeEach, describe, expect, it, vi } from "vitest";

const { splitAudioSegments, fetchTranscription } = vi.hoisted(() => ({
    splitAudioSegments: vi.fn(),
    fetchTranscription: vi.fn(),
}));

vi.mock("@/lib/transcription/ffmpeg", () => ({
    splitAudioSegments,
}));

vi.mock("@/lib/transcription/fetch", () => ({
    fetchTranscription,
}));

import {
    minimaxTranscribe,
    resolveMiniMaxAsrUrl,
} from "@/lib/transcription/minimax-transcribe";

describe("minimaxTranscribe", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("normalizes MiniMax speech_to_text endpoint URLs", () => {
        expect(resolveMiniMaxAsrUrl(null)).toBe(
            "https://api.minimax.io/v1/speech_to_text",
        );
        expect(resolveMiniMaxAsrUrl("https://api.minimax.io")).toBe(
            "https://api.minimax.io/v1/speech_to_text",
        );
        expect(resolveMiniMaxAsrUrl("https://api.minimax.io/v1/")).toBe(
            "https://api.minimax.io/v1/speech_to_text",
        );
        expect(
            resolveMiniMaxAsrUrl("https://api.minimax.io/v1/speech_to_text"),
        ).toBe("https://api.minimax.io/v1/speech_to_text");
    });

    it("chunks audio, sends language header, and merges text + offset segments", async () => {
        splitAudioSegments.mockResolvedValue([
            {
                buffer: Buffer.from("chunk-1"),
                index: 0,
                count: 2,
                startSeconds: 0,
                durationSeconds: 420,
                contentType: "audio/mpeg",
                extension: "mp3",
            },
            {
                buffer: Buffer.from("chunk-2"),
                index: 1,
                count: 2,
                startSeconds: 420,
                durationSeconds: 95,
                contentType: "audio/mpeg",
                extension: "mp3",
            },
        ]);

        fetchTranscription
            .mockResolvedValueOnce(
                new Response(
                    JSON.stringify({
                        text: "First part transcript.",
                        duration: 419.5,
                        language: "es",
                        segments: [
                            {
                                start: 1.0,
                                end: 4.5,
                                text: "First part transcript.",
                                speaker: "SPEAKER_00",
                            },
                        ],
                    }),
                    { status: 200 },
                ),
            )
            .mockResolvedValueOnce(
                new Response(
                    JSON.stringify({
                        text: "Second part transcript.",
                        duration: 95.0,
                        segments: [
                            {
                                start: 2.0,
                                end: 5.0,
                                text: "Second part transcript.",
                                speaker: "SPEAKER_01",
                            },
                        ],
                    }),
                    { status: 200 },
                ),
            );

        const result = await minimaxTranscribe({
            apiKey: "sk-api-test",
            model: "asr-1.0",
            audioBuffer: Buffer.from("raw-m4a"),
            filename: "meeting.m4a",
            baseUrl: "https://api.minimax.io/v1",
            language: "es",
            timeoutMs: 60_000,
        });

        expect(splitAudioSegments).toHaveBeenCalledWith(
            Buffer.from("raw-m4a"),
            { segmentSeconds: 420, bitrateKbps: 32 },
        );
        expect(fetchTranscription).toHaveBeenCalledTimes(2);
        const [firstUrl, firstInit] = fetchTranscription.mock.calls[0] as [
            string,
            RequestInit,
        ];
        expect(firstUrl).toBe("https://api.minimax.io/v1/speech_to_text");
        expect(firstInit.headers).toEqual({
            Authorization: "Bearer sk-api-test",
            language: "es",
        });
        expect(result.text).toBe(
            "First part transcript.\n\nSecond part transcript.",
        );
        expect(result.detectedLanguage).toBe("es");
        expect(result.segments).toEqual([
            {
                start: 1.0,
                end: 4.5,
                text: "First part transcript.",
                speaker: "SPEAKER_00",
            },
            {
                start: 421.5,
                end: 424.5,
                text: "Second part transcript.",
                speaker: "SPEAKER_01",
            },
        ]);
    });

    it("throws a status-tagged error on non-OK MiniMax responses", async () => {
        splitAudioSegments.mockResolvedValue([
            {
                buffer: Buffer.from("chunk-1"),
                index: 0,
                count: 1,
                startSeconds: 0,
                durationSeconds: 10,
                contentType: "audio/mpeg",
                extension: "mp3",
            },
        ]);

        fetchTranscription.mockResolvedValue(
            new Response(
                JSON.stringify({
                    base_resp: {
                        status_code: 1004,
                        status_msg: "invalid api key",
                    },
                }),
                { status: 401 },
            ),
        );

        await expect(
            minimaxTranscribe({
                apiKey: "bad-key",
                model: "asr-1.0",
                audioBuffer: Buffer.from("raw"),
                filename: "clip.mp3",
                timeoutMs: 10_000,
            }),
        ).rejects.toMatchObject({
            status: 401,
            message: expect.stringContaining("invalid api key"),
        });
    });
});
