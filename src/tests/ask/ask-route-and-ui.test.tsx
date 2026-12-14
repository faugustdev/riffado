// @vitest-environment jsdom

import {
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor,
} from "@testing-library/react";
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    type Mock,
    vi,
} from "vitest";

const { chatCompletionsCreate, searchRecordingLocally } = vi.hoisted(() => ({
    chatCompletionsCreate: vi.fn(),
    searchRecordingLocally: vi.fn(),
}));

vi.mock("@/lib/posthog-server", () => ({
    captureServerEvent: vi.fn().mockResolvedValue(undefined),
    captureServerException: vi.fn(),
}));

vi.mock("@/lib/auth-server", () => ({
    requireApiSession: vi.fn().mockResolvedValue({
        user: { id: "user-1", email: "u@example.com" },
    }),
}));

vi.mock("@/db", () => ({
    db: {
        select: vi.fn(),
    },
}));

vi.mock("@/lib/encryption", () => ({
    decrypt: vi.fn().mockReturnValue("fake-key"),
}));

vi.mock("@/lib/encryption/fields", () => ({
    decryptText: vi.fn((v: string) => v),
    decryptJsonField: vi.fn().mockReturnValue(null),
}));

vi.mock("openai", () => {
    // biome-ignore lint/complexity/useArrowFunction: mock must be constructable
    const MockOpenAI = vi.fn(function () {
        return {
            chat: { completions: { create: chatCompletionsCreate } },
        };
    });
    return { OpenAI: MockOpenAI };
});

vi.mock("@/lib/search/browser-semantic-index", () => ({
    getIndexedChunkCount: vi.fn().mockReturnValue(12),
    searchRecordingLocally,
}));

import { POST } from "@/app/api/recordings/[id]/ask/route";
import { RecordingAskAiTab } from "@/components/recording/recording-ask-ai";
import { db } from "@/db";

function mockAskDbLookups() {
    (db.select as Mock)
        // recording
        .mockReturnValueOnce({
            from: vi.fn().mockReturnValue({
                where: vi.fn().mockReturnValue({
                    limit: vi
                        .fn()
                        .mockResolvedValue([
                            { id: "rec-1", filename: "Multimodalidad.m4a" },
                        ]),
                }),
            }),
        })
        // apiCredentials
        .mockReturnValueOnce({
            from: vi.fn().mockReturnValue({
                where: vi.fn().mockReturnValue({
                    orderBy: vi.fn().mockResolvedValue([
                        {
                            id: "cred-1",
                            provider: "OpenAI",
                            apiKey: "enc-key",
                            baseUrl: "https://api.minimax.io/v1",
                            defaultModel: "MiniMax-M4",
                            isDefaultEnhancement: true,
                            createdAt: new Date("2026-01-01"),
                        },
                    ]),
                }),
            }),
        })
        // userSettings
        .mockReturnValueOnce({
            from: vi.fn().mockReturnValue({
                where: vi.fn().mockReturnValue({
                    limit: vi
                        .fn()
                        .mockResolvedValue([{ aiOutputLanguage: null }]),
                }),
            }),
        });
}

beforeEach(() => {
    vi.clearAllMocks();
});

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

describe("POST /api/recordings/[id]/ask", () => {
    it("answers using local RAG passages and strips reasoning tags", async () => {
        mockAskDbLookups();
        chatCompletionsCreate.mockResolvedValueOnce({
            choices: [
                {
                    finish_reason: "stop",
                    message: {
                        content:
                            "<think>checking excerpts</think>La andragogia promueve autonomia [04:15].",
                    },
                },
            ],
        });

        const req = new Request("http://localhost/api/recordings/rec-1/ask", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                question: "Que dijo sobre andragogia?",
                passages: [
                    {
                        timestamp: "04:15",
                        speaker: "Yasmin",
                        text: "La andragogia promueve el aprendizaje autonomo.",
                    },
                ],
            }),
        });

        const res = await POST(req, {
            params: Promise.resolve({ id: "rec-1" }),
        });
        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body).toEqual({
            answer: "La andragogia promueve autonomia [04:15].",
            provider: "OpenAI",
            model: "MiniMax-M4",
            usedRag: true,
            passagesCount: 1,
        });

        const callArgs = chatCompletionsCreate.mock.calls[0][0] as {
            max_tokens?: number;
        };
        expect(callArgs.max_tokens).toBe(8_000);
    });

    it("rejects empty questions with 400", async () => {
        const req = new Request("http://localhost/api/recordings/rec-1/ask", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ question: "   " }),
        });
        const res = await POST(req, {
            params: Promise.resolve({ id: "rec-1" }),
        });
        expect(res.status).toBe(400);
    });
});

describe("RecordingAskAiTab", () => {
    it("retrieves local RAG sources, renders clickable [mm:ss] citations, and expands sources", async () => {
        searchRecordingLocally.mockResolvedValueOnce([
            {
                chunk: {
                    id: "rec-1#0",
                    recordingId: "rec-1",
                    recordingTitle: "Multimodalidad",
                    startSeconds: 255,
                    timestamp: "04:15",
                    speaker: "Yasmin",
                    text: "La andragogia promueve el aprendizaje autonomo.",
                },
                score: 0.89,
            },
        ]);

        vi.stubGlobal(
            "fetch",
            vi.fn().mockResolvedValue(
                new Response(
                    JSON.stringify({
                        answer: "Se explico la autonomia del estudiante adulto [04:15].",
                        provider: "OpenAI",
                        model: "MiniMax-M4",
                        usedRag: true,
                        passagesCount: 1,
                    }),
                    {
                        status: 200,
                        headers: { "content-type": "application/json" },
                    },
                ),
            ),
        );

        const onPlayFrom = vi.fn();
        render(
            <RecordingAskAiTab
                recordingId="rec-1"
                recordingTitle="Multimodalidad"
                transcript={{
                    source: "riffado",
                    text: "[04:15] La andragogia promueve el aprendizaje autonomo.",
                }}
                providerState="ready"
                onPlayFrom={onPlayFrom}
                transcribe={{
                    isTranscribing: false,
                    browserPhase: "idle",
                    browserBusy: false,
                    providerState: "ready",
                    onTranscribe: vi.fn(),
                    onTranscribeInBrowser: vi.fn(),
                }}
            />,
        );

        const input = screen.getByLabelText("Ask AI question");
        fireEvent.change(input, {
            target: { value: "Que se dijo sobre autonomia?" },
        });
        fireEvent.click(screen.getByRole("button", { name: "Send question" }));

        const citeBtn = await screen.findByRole("button", {
            name: "Play from 04:15",
        });
        fireEvent.click(citeBtn);
        expect(onPlayFrom).toHaveBeenCalledWith(255);

        fireEvent.click(screen.getByRole("button", { name: /Sources \(1\)/ }));
        await waitFor(() => {
            expect(
                screen.getByText(/La andragogia promueve el aprendizaje/),
            ).toBeTruthy();
        });
    });
});
