import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";
import {
    extractStreamingSummaryPreview,
    formatSseEvent,
    readSummarySseStream,
    SSE_HEARTBEAT,
    type SummaryStreamEvent,
} from "@/lib/summary/stream-events";

vi.mock("@/db", () => ({
    db: {
        select: vi.fn(),
    },
}));

vi.mock("@/lib/auth-server", () => ({
    requireApiSession: vi.fn(async () => ({ user: { id: "user-1" } })),
}));

vi.mock("@/lib/encryption", () => ({
    decrypt: vi.fn().mockReturnValue("fake-api-key"),
}));

vi.mock("@/lib/encryption/fields", () => ({
    decryptJsonField: vi.fn().mockReturnValue(null),
    decryptText: vi.fn((value: string) => value),
}));

vi.mock("@/lib/posthog-server", () => ({
    captureServerEvent: vi.fn().mockResolvedValue(undefined),
    captureServerException: vi.fn(),
}));

vi.mock("@/lib/transcription/persist", () => ({
    upsertEnhancement: vi
        .fn()
        .mockResolvedValue({ committed: true, id: "note-stream-1" }),
}));

const { chatCompletionsCreate } = vi.hoisted(() => ({
    chatCompletionsCreate: vi.fn(),
}));

vi.mock("openai", async (importOriginal) => {
    const actual = await importOriginal<typeof import("openai")>();
    // biome-ignore lint/complexity/useArrowFunction: mock must be constructable
    const MockOpenAI = vi.fn(function () {
        return {
            chat: { completions: { create: chatCompletionsCreate } },
        };
    });
    return { ...actual, OpenAI: MockOpenAI };
});

import { POST } from "@/app/api/recordings/[id]/summary/route";
import { db } from "@/db";
import { generateSummaryForRecording } from "@/lib/summary/generate-summary";
import { upsertEnhancement } from "@/lib/transcription/persist";

function mockDbForSummary(model = "MiniMax-M4") {
    (db.select as Mock)
        .mockReturnValueOnce({
            from: vi.fn().mockReturnValue({
                where: vi.fn().mockReturnValue({
                    limit: vi.fn().mockResolvedValue([
                        {
                            id: "rec-1",
                            userId: "user-1",
                            filename: "meeting.m4a",
                            liveContext: null,
                        },
                    ]),
                }),
            }),
        })
        .mockReturnValueOnce({
            from: vi.fn().mockReturnValue({
                where: vi.fn().mockReturnValue({
                    limit: vi.fn().mockResolvedValue([
                        {
                            text: "Team reviewed Phase 8 streaming keep-alive.",
                            segments: null,
                            speakerNames: null,
                        },
                    ]),
                }),
            }),
        })
        .mockReturnValueOnce({
            from: vi.fn().mockReturnValue({
                where: vi.fn().mockReturnValue({
                    limit: vi.fn().mockResolvedValue([]),
                }),
            }),
        })
        .mockReturnValueOnce({
            from: vi.fn().mockReturnValue({
                where: vi.fn().mockReturnValue({
                    orderBy: vi.fn().mockResolvedValue([
                        {
                            id: "cred-1",
                            provider: "OpenAI",
                            apiKey: "enc-key",
                            baseUrl: "https://api.minimax.io/v1",
                            defaultModel: model,
                            isDefaultEnhancement: true,
                            createdAt: new Date("2026-01-01"),
                        },
                    ]),
                }),
            }),
        });
}

async function* fakeChunkStream(
    chunks: Array<{
        reasoning_content?: string;
        content?: string;
        finish_reason?: string | null;
    }>,
) {
    for (const chunk of chunks) {
        yield {
            choices: [
                {
                    delta: {
                        ...(chunk.reasoning_content !== undefined
                            ? { reasoning_content: chunk.reasoning_content }
                            : {}),
                        ...(chunk.content !== undefined
                            ? { content: chunk.content }
                            : {}),
                    },
                    finish_reason: chunk.finish_reason ?? null,
                },
            ],
        };
    }
}

describe("stream-events helpers", () => {
    it("hides open <think> tags and incrementally extracts partial JSON summary strings", () => {
        expect(
            extractStreamingSummaryPreview("<think>analyzing transcript"),
        ).toBe("");

        expect(
            extractStreamingSummaryPreview(
                '<think>done</think>{"summary": "## Overview\\nFirst point\\n\\u0041',
            ),
        ).toBe("## Overview\nFirst point\nA");

        expect(
            extractStreamingSummaryPreview(
                '{"summary":"Complete line","keyPoints":["a"]}',
            ),
        ).toBe("Complete line");
    });

    it("parses chunked SSE frames and ignores keep-alive heartbeats", async () => {
        const encoder = new TextEncoder();
        const wire =
            formatSseEvent({ type: "status", phase: "preparing" }) +
            SSE_HEARTBEAT +
            formatSseEvent({
                type: "delta",
                preview: "Hello streaming",
                outputChars: 15,
            }) +
            formatSseEvent({
                type: "done",
                result: {
                    id: "note-1",
                    summary: "Hello streaming",
                    keyPoints: ["k1"],
                    actionItems: [],
                    provider: "OpenAI",
                    model: "MiniMax-M4",
                    promptId: "general",
                    title: "General Summary",
                    promptFallback: false,
                },
            });

        const midpoint = Math.floor(wire.length / 2);
        const stream = new ReadableStream<Uint8Array>({
            start(controller) {
                controller.enqueue(encoder.encode(wire.slice(0, midpoint)));
                controller.enqueue(encoder.encode(wire.slice(midpoint)));
                controller.close();
            },
        });

        const events: SummaryStreamEvent[] = [];
        await readSummarySseStream(
            new Response(stream, {
                headers: { "Content-Type": "text/event-stream" },
            }),
            (ev) => events.push(ev),
        );

        expect(events.map((e) => e.type)).toEqual(["status", "delta", "done"]);
        expect(events[1]).toMatchObject({
            type: "delta",
            preview: "Hello streaming",
        });
    });
});

describe("generateSummaryForRecording streaming mode", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("streams reasoning + content deltas, emits preview events, and persists final JSON", async () => {
        mockDbForSummary("MiniMax-M4");
        chatCompletionsCreate.mockResolvedValueOnce(
            fakeChunkStream([
                { reasoning_content: "Thinking through chapters..." },
                { content: '{"summary": "## Chapters\\n' },
                { content: '[00:10] Kickoff",' },
                {
                    content:
                        '"keyPoints": ["Streaming works"],"actionItems": []}',
                    finish_reason: "stop",
                },
            ]),
        );

        const events: SummaryStreamEvent[] = [];
        const result = await generateSummaryForRecording("user-1", "rec-1", {
            presetId: "chapters-timeline",
            stream: true,
            onEvent: (ev) => events.push(ev),
        });

        expect(chatCompletionsCreate).toHaveBeenCalledWith(
            expect.objectContaining({ stream: true, max_tokens: 16_000 }),
            undefined,
        );
        expect(
            events.some((e) => e.type === "status" && e.phase === "thinking"),
        ).toBe(true);
        expect(events.some((e) => e.type === "delta")).toBe(true);
        expect(
            events.some((e) => e.type === "status" && e.phase === "saving"),
        ).toBe(true);
        expect(result.summary).toBe("## Chapters\n[00:10] Kickoff");
        expect(result.keyPoints).toEqual(["Streaming works"]);
        expect(upsertEnhancement).toHaveBeenCalledTimes(1);
    });
});

describe("POST /api/recordings/[id]/summary SSE endpoint", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("returns text/event-stream with X-Accel-Buffering: no and emits done payload", async () => {
        mockDbForSummary("MiniMax-M4");
        chatCompletionsCreate.mockResolvedValueOnce(
            fakeChunkStream([
                { reasoning_content: "Reasoning..." },
                {
                    content: JSON.stringify({
                        summary: "Streamed final summary",
                        keyPoints: ["Point 1"],
                        actionItems: ["Action 1"],
                    }),
                    finish_reason: "stop",
                },
            ]),
        );

        const request = new Request(
            "http://localhost/api/recordings/rec-1/summary",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "text/event-stream",
                },
                body: JSON.stringify({ preset: "general", stream: true }),
            },
        );

        const response = await POST(request, {
            params: Promise.resolve({ id: "rec-1" }),
        });

        expect(response.status).toBe(200);
        expect(response.headers.get("content-type")).toContain(
            "text/event-stream",
        );
        expect(response.headers.get("x-accel-buffering")).toBe("no");

        const events: SummaryStreamEvent[] = [];
        await readSummarySseStream(response, (ev) => events.push(ev));

        const doneEvent = events.find((e) => e.type === "done");
        expect(doneEvent).toBeDefined();
        if (doneEvent && doneEvent.type === "done") {
            expect(doneEvent.result.summary).toBe("Streamed final summary");
            expect(doneEvent.result.keyPoints).toEqual(["Point 1"]);
        }
    });

    it("emits an error SSE event when generation fails mid-stream", async () => {
        mockDbForSummary("MiniMax-M4");
        chatCompletionsCreate.mockRejectedValueOnce(new Error("Upstream boom"));

        const request = new Request(
            "http://localhost/api/recordings/rec-1/summary",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "text/event-stream",
                },
                body: JSON.stringify({ preset: "general", stream: true }),
            },
        );

        const response = await POST(request, {
            params: Promise.resolve({ id: "rec-1" }),
        });

        const events: SummaryStreamEvent[] = [];
        await readSummarySseStream(response, (ev) => events.push(ev));

        const errorEvent = events.find((e) => e.type === "error");
        expect(errorEvent).toBeDefined();
    });
});
