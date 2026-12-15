// @vitest-environment jsdom
import {
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WebRecorderDialog } from "@/components/dashboard/web-recorder-dialog";
import { RecordingLiveNotes } from "@/components/recording/recording-live-notes";
import {
    formatLiveContextForPrompt,
    sanitizeLiveContext,
} from "@/lib/ocr/live-context";

const mockExtractSlideTextInBrowser = vi.fn();

vi.mock("@/lib/ocr/browser-ocr", () => ({
    extractSlideTextInBrowser: (...args: unknown[]) =>
        mockExtractSlideTextInBrowser(...args),
    captureVideoFrameToCanvas: vi.fn(),
}));

describe("live-context helpers", () => {
    it("sanitizes highlights and slides, clamping invalid fields", () => {
        const result = sanitizeLiveContext({
            highlights: [
                {
                    id: "h-1",
                    timestampSeconds: 65.4,
                    text: "  Budget approved  ",
                },
                { text: "   " },
                { timestampSeconds: -10, text: "Negative ts becomes 0" },
            ],
            slides: [
                {
                    id: "s-1",
                    timestampSeconds: 120,
                    label: "Q4 Roadmap",
                    ocrText: "  Launch in May\nTarget 99.9% SLA  ",
                    confidence: 1.5,
                },
                { ocrText: "" },
            ],
        });

        expect(result).not.toBeNull();
        expect(result?.highlights).toHaveLength(2);
        expect(result?.highlights[0]?.timestampSeconds).toBe(65);
        expect(result?.highlights[0]?.text).toBe("Budget approved");
        expect(result?.highlights[1]?.timestampSeconds).toBe(0);
        expect(result?.slides).toHaveLength(1);
        expect(result?.slides[0]?.confidence).toBe(1);
        expect(result?.slides[0]?.ocrText).toBe(
            "Launch in May\nTarget 99.9% SLA",
        );
    });

    it("returns null when both arrays are empty", () => {
        expect(sanitizeLiveContext({ highlights: [], slides: [] })).toBeNull();
        expect(sanitizeLiveContext(null)).toBeNull();
    });

    it("formats highlights and OCR slides with [mm:ss] timestamps for LLM context", () => {
        const formatted = formatLiveContextForPrompt({
            highlights: [
                {
                    id: "h-1",
                    timestampSeconds: 75,
                    text: "Decision on API limit",
                    createdAt: "2026-01-01T00:00:00Z",
                },
            ],
            slides: [
                {
                    id: "s-1",
                    timestampSeconds: 185,
                    label: "Architecture Slide",
                    ocrText: "Postgres + S3 Storage",
                    createdAt: "2026-01-01T00:00:00Z",
                },
            ],
        });

        expect(formatted).toContain("User Highlights & Live Notes:");
        expect(formatted).toContain("- [01:15] Decision on API limit");
        expect(formatted).toContain("Captured Slides / Whiteboard (OCR):");
        expect(formatted).toContain(
            "[03:05] Architecture Slide:\nPostgres + S3 Storage",
        );
    });
});

describe("RecordingLiveNotes", () => {
    const fetchMock = vi.fn();

    beforeEach(() => {
        vi.stubGlobal("fetch", fetchMock);
        mockExtractSlideTextInBrowser.mockReset();
    });

    afterEach(() => {
        cleanup();
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it("loads saved highlights and OCR slides and seeks audio on timestamp click", async () => {
        fetchMock.mockResolvedValueOnce(
            new Response(
                JSON.stringify({
                    highlights: [
                        {
                            id: "h-1",
                            timestampSeconds: 92,
                            text: "Key architecture decision",
                            createdAt: "2026-01-01T00:00:00Z",
                        },
                    ],
                    slides: [
                        {
                            id: "s-1",
                            timestampSeconds: 140,
                            label: "Roadmap Slide",
                            ocrText: "Phase 7 Web Recorder + PP-OCRv6",
                            createdAt: "2026-01-01T00:00:00Z",
                        },
                    ],
                }),
                { status: 200 },
            ),
        );

        const onPlayFrom = vi.fn();
        render(
            <RecordingLiveNotes
                recordingId="rec-1"
                currentTime={10}
                onPlayFrom={onPlayFrom}
            />,
        );

        await waitFor(() => {
            expect(screen.getByText("Key architecture decision")).toBeTruthy();
        });
        expect(
            screen.getByText("Phase 7 Web Recorder + PP-OCRv6"),
        ).toBeTruthy();

        fireEvent.click(screen.getByRole("button", { name: "01:32" }));
        expect(onPlayFrom).toHaveBeenCalledWith(92);

        fireEvent.click(screen.getByRole("button", { name: "02:20" }));
        expect(onPlayFrom).toHaveBeenCalledWith(140);
    });

    it("adds a highlight note and persists via PATCH", async () => {
        fetchMock
            .mockResolvedValueOnce(
                new Response(JSON.stringify({ highlights: [], slides: [] }), {
                    status: 200,
                }),
            )
            .mockResolvedValueOnce(
                new Response(
                    JSON.stringify({
                        highlights: [
                            {
                                id: "h-new",
                                timestampSeconds: 45,
                                text: "Follow up with design",
                                createdAt: "2026-01-01T00:00:00Z",
                            },
                        ],
                        slides: [],
                    }),
                    { status: 200 },
                ),
            );

        render(<RecordingLiveNotes recordingId="rec-2" currentTime={45} />);

        fireEvent.click(
            screen.getByRole("button", {
                name: /Highlights & slides \(OCR\)/i,
            }),
        );

        const input = screen.getByLabelText("Add highlight note");
        fireEvent.change(input, {
            target: { value: "Follow up with design" },
        });
        fireEvent.submit(input.closest("form") as HTMLFormElement);

        await waitFor(() => {
            expect(screen.getByText("Follow up with design")).toBeTruthy();
        });
        expect(fetchMock).toHaveBeenCalledWith(
            "/api/recordings/rec-2/notes",
            expect.objectContaining({ method: "PATCH" }),
        );
    });

    it("extracts slide text locally via PP-OCRv6 and saves it", async () => {
        fetchMock
            .mockResolvedValueOnce(
                new Response(JSON.stringify({ highlights: [], slides: [] }), {
                    status: 200,
                }),
            )
            .mockResolvedValueOnce(
                new Response(
                    JSON.stringify({
                        highlights: [],
                        slides: [
                            {
                                id: "s-ocr",
                                timestampSeconds: 30,
                                label: "whiteboard",
                                ocrText: "API Gateway -> Postgres",
                                createdAt: "2026-01-01T00:00:00Z",
                            },
                        ],
                    }),
                    { status: 200 },
                ),
            );

        mockExtractSlideTextInBrowser.mockResolvedValueOnce({
            text: "API Gateway -> Postgres",
            lineCount: 1,
            confidence: 0.96,
        });

        const { container } = render(
            <RecordingLiveNotes recordingId="rec-3" currentTime={30} />,
        );

        const fileInput = container.querySelector(
            'input[type="file"]',
        ) as HTMLInputElement;
        const fakeFile = new File(["img"], "whiteboard.png", {
            type: "image/png",
        });
        fireEvent.change(fileInput, { target: { files: [fakeFile] } });

        await waitFor(() => {
            expect(screen.getByText("API Gateway -> Postgres")).toBeTruthy();
        });
        expect(mockExtractSlideTextInBrowser).toHaveBeenCalledWith(
            fakeFile,
            expect.objectContaining({ size: "small" }),
        );
    });
});

describe("WebRecorderDialog", () => {
    beforeEach(() => {
        mockExtractSlideTextInBrowser.mockReset();
    });

    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
    });

    it("renders source modes, adds live highlights, and runs local OCR on attached slide", async () => {
        mockExtractSlideTextInBrowser.mockResolvedValueOnce({
            text: "Q3 Metrics: +42% retention",
            lineCount: 1,
            confidence: 0.94,
        });

        render(
            <WebRecorderDialog
                open={true}
                onOpenChange={vi.fn()}
                onUploaded={vi.fn()}
            />,
        );

        expect(screen.getByText("Microphone")).toBeTruthy();
        expect(screen.getByText("Meeting tab + Mic")).toBeTruthy();

        const highlightInput = screen.getByPlaceholderText(
            /Add highlight at 00:00/i,
        );
        fireEvent.change(highlightInput, {
            target: { value: "Important launch date" },
        });
        fireEvent.click(screen.getByRole("button", { name: /Mark/i }));

        expect(screen.getByText("Important launch date")).toBeTruthy();

        const fileInput = document.querySelector(
            'input[type="file"][accept="image/*"]',
        ) as HTMLInputElement;
        const slideFile = new File(["img"], "metrics.png", {
            type: "image/png",
        });
        fireEvent.change(fileInput, { target: { files: [slideFile] } });

        await waitFor(() => {
            expect(screen.getByText("Q3 Metrics: +42% retention")).toBeTruthy();
        });
    });

    it("records mic directly, resumes suspended AudioContext, and shows in-modal audio preview on stop", async () => {
        const trackStop = vi.fn();
        const fakeStream = {
            getTracks: () => [{ stop: trackStop }],
            getAudioTracks: () => [{ label: "MacBook Pro Microphone" }],
        } as unknown as MediaStream;

        const getUserMedia = vi.fn().mockResolvedValue(fakeStream);
        const enumerateDevices = vi.fn().mockResolvedValue([
            {
                kind: "audioinput",
                deviceId: "mic-1",
                label: "MacBook Pro Microphone",
            },
        ]);

        Object.defineProperty(navigator, "mediaDevices", {
            configurable: true,
            value: {
                getUserMedia,
                enumerateDevices,
            },
        });

        const resume = vi.fn().mockResolvedValue(undefined);
        const close = vi.fn().mockResolvedValue(undefined);
        const connect = vi.fn();

        class FakeAudioContext {
            state = "suspended";
            resume = resume;
            close = close;
            createAnalyser = () => ({
                fftSize: 1024,
                smoothingTimeConstant: 0.5,
                frequencyBinCount: 512,
                getFloatTimeDomainData: (arr: Float32Array) => {
                    arr.fill(0.2);
                },
            });
            createMediaStreamSource = () => ({ connect });
        }

        let capturedStream: MediaStream | null = null;
        class FakeMediaRecorder {
            static isTypeSupported = () => true;
            state: "inactive" | "recording" | "paused" = "inactive";
            ondataavailable: ((ev: { data: Blob }) => void) | null = null;
            onstop: (() => void) | null = null;

            constructor(stream: MediaStream) {
                capturedStream = stream;
            }
            start() {
                this.state = "recording";
            }
            requestData() {
                this.ondataavailable?.({
                    data: new Blob(["fake-audio-bytes"], {
                        type: "audio/webm",
                    }),
                });
            }
            stop() {
                this.state = "inactive";
                this.onstop?.();
            }
        }

        const createObjectURL = vi.fn(() => "blob:preview-url");
        const revokeObjectURL = vi.fn();

        vi.stubGlobal("AudioContext", FakeAudioContext);
        vi.stubGlobal("MediaRecorder", FakeMediaRecorder);
        vi.spyOn(URL, "createObjectURL").mockImplementation(createObjectURL);
        vi.spyOn(URL, "revokeObjectURL").mockImplementation(revokeObjectURL);

        render(
            <WebRecorderDialog
                open={true}
                onOpenChange={vi.fn()}
                onUploaded={vi.fn()}
            />,
        );

        fireEvent.click(
            screen.getByRole("button", { name: /Start recording/i }),
        );

        await waitFor(() => {
            expect(screen.getByRole("button", { name: /Stop/i })).toBeTruthy();
        });

        expect(resume).toHaveBeenCalledTimes(1);
        expect(capturedStream).toBe(fakeStream);

        fireEvent.click(screen.getByRole("button", { name: /Stop/i }));

        await waitFor(() => {
            const audio = screen.getByLabelText(
                "Recorded audio preview",
            ) as HTMLAudioElement;
            expect(audio).toBeTruthy();
            expect(audio.getAttribute("src")).toBe("blob:preview-url");
        });
        expect(trackStop).toHaveBeenCalled();

        vi.unstubAllGlobals();
    });
});
