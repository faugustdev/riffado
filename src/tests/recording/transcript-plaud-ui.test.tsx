/**
 * @vitest-environment jsdom
 */

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { toastSuccess, toastError, cleanTranscriptInBrowser } = vi.hoisted(
    () => ({
        toastSuccess: vi.fn(),
        toastError: vi.fn(),
        cleanTranscriptInBrowser: vi.fn(),
    }),
);

vi.mock("@/lib/toast", () => ({
    toast: {
        success: (...args: unknown[]) => toastSuccess(...args),
        error: (...args: unknown[]) => toastError(...args),
    },
}));

vi.mock("@/lib/transcription/browser-cleaner", () => ({
    cleanTranscriptInBrowser,
}));

import { RecordingTranscriptTab } from "@/components/recording/recording-transcript";
import type { RecordingTranscript } from "@/components/recording/types";

const BASE_TRANSCRIBE = {
    isTranscribing: false,
    browserPhase: "idle" as const,
    browserBusy: false,
    providerState: "ready" as const,
    onTranscribe: vi.fn(),
    onTranscribeInBrowser: vi.fn(),
};

describe("RecordingTranscriptTab Plaud-style turns, timestamps, rename & browser clean", () => {
    let fetchMock: ReturnType<typeof vi.fn>;

    beforeEach(() => {
        vi.clearAllMocks();
        fetchMock = vi.fn();
        vi.spyOn(global, "fetch").mockImplementation(
            fetchMock as unknown as typeof fetch,
        );
    });

    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
    });

    it("renders structured speaker turns with clickable timestamps and highlights active turn", () => {
        const onPlayFrom = vi.fn();
        const active: RecordingTranscript = {
            source: "riffado",
            text: "Fallback plain text",
            segments: [
                {
                    speaker: "SPEAKER_00",
                    start: 5.5,
                    end: 12.0,
                    text: "Bienvenidos a la clase.",
                },
                {
                    speaker: "SPEAKER_01",
                    start: 14.2,
                    end: 22.0,
                    text: "Gracias por la intro.",
                },
            ],
            speakerNames: { SPEAKER_00: "Yasmin" },
        };

        render(
            <RecordingTranscriptTab
                recordingId="rec-1"
                transcripts={[active]}
                active={active}
                onSelectSource={vi.fn()}
                onPlayFrom={onPlayFrom}
                currentTime={16}
                {...BASE_TRANSCRIBE}
            />,
        );

        expect(screen.getByText("Yasmin")).not.toBeNull();
        expect(screen.getByText("Speaker 2")).not.toBeNull();

        fireEvent.click(
            screen.getByRole("button", { name: "Play from 00:05" }),
        );
        expect(onPlayFrom).toHaveBeenCalledWith(5.5);

        fireEvent.click(
            screen.getByRole("button", { name: "Play from 00:14" }),
        );
        expect(onPlayFrom).toHaveBeenCalledWith(14.2);
    });

    it("renames a speaker inline and persists via PATCH /api/recordings/[id]/transcription", async () => {
        const onTranscriptUpdated = vi.fn();
        fetchMock.mockResolvedValue(
            new Response(
                JSON.stringify({
                    source: "riffado",
                    speakerNames: { SPEAKER_00: "August" },
                }),
                { status: 200 },
            ),
        );

        const active: RecordingTranscript = {
            source: "riffado",
            text: "Hello",
            segments: [
                {
                    speaker: "SPEAKER_00",
                    start: 0,
                    end: 4,
                    text: "Hello world.",
                },
            ],
        };

        render(
            <RecordingTranscriptTab
                recordingId="rec-9"
                transcripts={[active]}
                active={active}
                onSelectSource={vi.fn()}
                onTranscriptUpdated={onTranscriptUpdated}
                {...BASE_TRANSCRIBE}
            />,
        );

        fireEvent.click(screen.getByRole("button", { name: "Speaker 1" }));
        const input = screen.getByLabelText("Rename Speaker 1");
        fireEvent.change(input, { target: { value: "August" } });
        fireEvent.click(
            screen.getByRole("button", { name: "Save speaker name" }),
        );

        await vi.waitFor(() =>
            expect(onTranscriptUpdated).toHaveBeenCalledWith({
                source: "riffado",
                speakerNames: { SPEAKER_00: "August" },
            }),
        );

        const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
        expect(url).toBe("/api/recordings/rec-9/transcription");
        expect(init.method).toBe("PATCH");
        expect(JSON.parse(init.body as string)).toEqual({
            source: "riffado",
            speakerNames: { SPEAKER_00: "August" },
        });
    });

    it("shows live partial text during browser transcription", () => {
        render(
            <RecordingTranscriptTab
                recordingId="rec-2"
                transcripts={[]}
                active={undefined}
                onSelectSource={vi.fn()}
                {...BASE_TRANSCRIBE}
                browserPhase="transcribing"
                browserPartialText="Hola probando transcripcion en vivo..."
            />,
        );

        expect(
            screen.getByText("Hola probando transcripcion en vivo..."),
        ).not.toBeNull();
    });

    it("cleans transcript locally with S1-mini and persists cleaned result", async () => {
        const onTranscriptUpdated = vi.fn();
        cleanTranscriptInBrowser.mockResolvedValue({
            text: "[00:00] Speaker 1\nNecesito enviar el reporte el jueves.",
            segments: [
                {
                    speaker: "SPEAKER_00",
                    start: 0,
                    end: 5,
                    text: "Necesito enviar el reporte el jueves.",
                },
            ],
        });
        fetchMock.mockResolvedValue(
            new Response(
                JSON.stringify({
                    source: "riffado",
                    text: "[00:00] Speaker 1\nNecesito enviar el reporte el jueves.",
                }),
                { status: 200 },
            ),
        );

        const active: RecordingTranscript = {
            source: "riffado",
            text: "eh necesito como enviar el reporte el viernes no el jueves",
            segments: [
                {
                    speaker: "SPEAKER_00",
                    start: 0,
                    end: 5,
                    text: "eh necesito como enviar el reporte el viernes no el jueves",
                },
            ],
        };

        render(
            <RecordingTranscriptTab
                recordingId="rec-3"
                transcripts={[active]}
                active={active}
                onSelectSource={vi.fn()}
                onTranscriptUpdated={onTranscriptUpdated}
                {...BASE_TRANSCRIBE}
            />,
        );

        fireEvent.click(
            screen.getByRole("button", { name: /Clean in browser/ }),
        );

        await vi.waitFor(() =>
            expect(onTranscriptUpdated).toHaveBeenCalledWith({
                source: "riffado",
                text: "[00:00] Speaker 1\nNecesito enviar el reporte el jueves.",
                segments: [
                    {
                        speaker: "SPEAKER_00",
                        start: 0,
                        end: 5,
                        text: "Necesito enviar el reporte el jueves.",
                    },
                ],
            }),
        );
        expect(toastSuccess).toHaveBeenCalledWith(
            "Transcript cleaned in browser",
        );
    });
});
