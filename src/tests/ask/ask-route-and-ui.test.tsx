// @vitest-environment jsdom

import {
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor,
    within,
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
import { ConfirmDialogProvider } from "@/components/confirm-dialog";
import { RecordingAskAiTab } from "@/components/recording/recording-ask-ai";
import { db } from "@/db";
import {
    ASK_EPHEMERAL_STORAGE_PREFIX,
    type StoredAskMessage,
} from "@/lib/ask/history";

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
    // jsdom keeps localStorage across tests in a file; the ephemeral
    // preference must not leak from one test into the next.
    window.localStorage.clear();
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

const SAVED_HISTORY: StoredAskMessage[] = [
    {
        id: "u-1",
        role: "user",
        content: "Que se dijo sobre andragogia?",
        createdAt: "2026-12-15T12:00:00.000Z",
    },
    {
        id: "a-1",
        role: "assistant",
        content: "La andragogia promueve la autonomia [04:15].",
        provider: "OpenAI",
        model: "MiniMax-M4",
        usedRag: true,
        createdAt: "2026-12-15T12:00:05.000Z",
        sources: [
            {
                startSeconds: 255,
                timestamp: "04:15",
                speaker: "Yasmin",
                text: "La andragogia promueve el aprendizaje autonomo.",
                score: 0.89,
            },
        ],
    },
];

interface FetchCall {
    url: string;
    method: string;
    body: { messages?: StoredAskMessage[]; question?: string } | undefined;
}

/** Routes `/ask` and `/ask-history` calls and records every request. */
function installFetchRouter(options: { history?: StoredAskMessage[] } = {}) {
    const calls: FetchCall[] = [];
    const fn = vi.fn(async (input: string | URL, init?: RequestInit) => {
        const url = typeof input === "string" ? input : input.toString();
        const method = init?.method ?? "GET";
        const body =
            typeof init?.body === "string"
                ? (JSON.parse(init.body) as FetchCall["body"])
                : undefined;
        calls.push({ url, method, body });
        const json = (value: unknown, status = 200) =>
            new Response(JSON.stringify(value), {
                status,
                headers: { "content-type": "application/json" },
            });
        if (url.endsWith("/ask-history")) {
            if (method === "GET") {
                return json({
                    messages: options.history ?? [],
                    updatedAt: null,
                });
            }
            if (method === "PUT") {
                return json({
                    messages: body?.messages ?? [],
                    updatedAt: "2026-12-15T12:00:05.000Z",
                });
            }
            return json({ messages: [], updatedAt: null });
        }
        if (url.endsWith("/ask") && method === "POST") {
            return json({
                answer: "Se explico la autonomia del estudiante adulto [04:15].",
                provider: "OpenAI",
                model: "MiniMax-M4",
                usedRag: true,
                passagesCount: 1,
            });
        }
        return json({ error: "not found" }, 404);
    });
    vi.stubGlobal("fetch", fn);
    return {
        calls,
        historyCalls: () => calls.filter((c) => c.url.endsWith("/ask-history")),
    };
}

function renderAskTab(onPlayFrom = vi.fn()) {
    render(
        <ConfirmDialogProvider>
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
            />
        </ConfirmDialogProvider>,
    );
    return onPlayFrom;
}

const LOCAL_RAG_MATCH = {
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
};

async function askQuestion(question: string) {
    const input = await screen.findByLabelText("Ask AI question");
    fireEvent.change(input, { target: { value: question } });
    fireEvent.click(screen.getByRole("button", { name: "Send question" }));
}

function saveSwitch() {
    return screen.getByRole("switch", {
        name: "Save chat history for this recording",
    });
}

describe("RecordingAskAiTab", () => {
    it("retrieves local RAG sources, renders clickable [mm:ss] citations, expands sources, and saves the turn", async () => {
        searchRecordingLocally.mockResolvedValueOnce([LOCAL_RAG_MATCH]);
        const { historyCalls } = installFetchRouter();

        const onPlayFrom = renderAskTab();

        await askQuestion("Que se dijo sobre autonomia?");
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

        // Auto-save: exactly one GET on mount and one PUT carrying the
        // full conversation (question + answer with its cited excerpt).
        await waitFor(() => {
            expect(historyCalls().map((c) => c.method)).toEqual(["GET", "PUT"]);
        });
        const put = historyCalls().find((c) => c.method === "PUT");
        expect(put?.body?.messages).toHaveLength(2);
        expect(put?.body?.messages?.[0]).toMatchObject({
            role: "user",
            content: "Que se dijo sobre autonomia?",
        });
        expect(put?.body?.messages?.[1]).toMatchObject({
            role: "assistant",
            provider: "OpenAI",
            model: "MiniMax-M4",
            usedRag: true,
            sources: [
                {
                    startSeconds: 255,
                    timestamp: "04:15",
                    speaker: "Yasmin",
                    text: "La andragogia promueve el aprendizaje autonomo.",
                    score: 0.89,
                },
            ],
        });
    });

    it("restores the saved conversation on mount with clickable citations and nothing to re-save", async () => {
        const { historyCalls } = installFetchRouter({ history: SAVED_HISTORY });

        const onPlayFrom = renderAskTab();

        // RichMarkdown turns [04:15] into a button, so match the paragraph.
        expect(
            await screen.findByText(/La andragogia promueve la autonomia/),
        ).toBeTruthy();
        expect(screen.getByText("Que se dijo sobre andragogia?")).toBeTruthy();
        fireEvent.click(
            screen.getByRole("button", { name: "Play from 04:15" }),
        );
        expect(onPlayFrom).toHaveBeenCalledWith(255);
        fireEvent.click(screen.getByRole("button", { name: /Sources \(1\)/ }));
        expect(
            screen.getByText(/La andragogia promueve el aprendizaje/),
        ).toBeTruthy();

        expect(historyCalls().map((c) => c.method)).toEqual(["GET"]);
        expect(saveSwitch().getAttribute("aria-checked")).toBe("true");
    });

    it("starts in ephemeral mode from the stored preference: no history load, no save", async () => {
        window.localStorage.setItem(
            `${ASK_EPHEMERAL_STORAGE_PREFIX}rec-1`,
            "1",
        );
        searchRecordingLocally.mockResolvedValueOnce([LOCAL_RAG_MATCH]);
        const { historyCalls } = installFetchRouter({ history: SAVED_HISTORY });

        renderAskTab();

        expect(saveSwitch().getAttribute("aria-checked")).toBe("false");
        expect(screen.getByText("Ephemeral")).toBeTruthy();
        expect(
            screen.getByText(/Ephemeral mode: this chat is not saved/),
        ).toBeTruthy();

        await askQuestion("Algo efimero?");
        expect(
            await screen.findByText(
                /Se explico la autonomia del estudiante adulto/,
            ),
        ).toBeTruthy();
        expect(historyCalls()).toHaveLength(0);
    });

    it("asks before deleting the saved history when switching to ephemeral mode", async () => {
        const { historyCalls } = installFetchRouter({ history: SAVED_HISTORY });

        renderAskTab();
        expect(
            await screen.findByText("Que se dijo sobre andragogia?"),
        ).toBeTruthy();

        fireEvent.click(saveSwitch());
        expect(await screen.findByText("Turn on ephemeral mode?")).toBeTruthy();
        // Cancel keeps the saved conversation and the switch on.
        fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
        await waitFor(() =>
            expect(screen.queryByRole("alertdialog")).toBeNull(),
        );
        expect(historyCalls().map((c) => c.method)).toEqual(["GET"]);
        expect(saveSwitch().getAttribute("aria-checked")).toBe("true");

        fireEvent.click(saveSwitch());
        fireEvent.click(
            await screen.findByRole("button", { name: "Delete and turn on" }),
        );
        await waitFor(() =>
            expect(historyCalls().map((c) => c.method)).toEqual([
                "GET",
                "DELETE",
            ]),
        );
        await waitFor(() =>
            expect(screen.queryByRole("alertdialog")).toBeNull(),
        );
        expect(saveSwitch().getAttribute("aria-checked")).toBe("false");
        expect(
            window.localStorage.getItem(`${ASK_EPHEMERAL_STORAGE_PREFIX}rec-1`),
        ).toBe("1");
        // The conversation stays on screen until the user leaves.
        expect(screen.getByText("Que se dijo sobre andragogia?")).toBeTruthy();
    });

    it("clears the conversation on screen and on the server after confirmation", async () => {
        searchRecordingLocally.mockResolvedValueOnce([LOCAL_RAG_MATCH]);
        const { historyCalls } = installFetchRouter();

        renderAskTab();
        await askQuestion("Que se dijo sobre autonomia?");
        await screen.findByText(
            /Se explico la autonomia del estudiante adulto/,
        );

        fireEvent.click(screen.getByRole("button", { name: "Clear" }));
        const dialog = await screen.findByRole("alertdialog");
        expect(
            within(dialog).getByText("Clear this conversation?"),
        ).toBeTruthy();
        fireEvent.click(within(dialog).getByRole("button", { name: "Clear" }));
        await waitFor(() =>
            expect(historyCalls().map((c) => `${c.method}`)).toEqual([
                "GET",
                "PUT",
                "DELETE",
            ]),
        );
        await screen.findByText("Ask anything about this recording");
        expect(screen.queryByText("Que se dijo sobre autonomia?")).toBeNull();
    });
});
