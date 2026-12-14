// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LocalTtsBar } from "@/components/recording/local-tts-bar";
import { RecordingMindMapTab } from "@/components/recording/recording-mindmap";
import {
    getDefaultSummaryPromptConfig,
    getSummaryPromptById,
    getSummaryPromptLabel,
    isRichMarkdownPreset,
    MIND_MAP_PROMPT_ID,
} from "@/lib/ai/summary-presets";
import {
    sanitizeExportFilename,
    serializeMindMapSvg,
} from "@/lib/mindmap/export";

vi.mock("markmap-view", () => ({
    Markmap: {
        create: vi.fn(() => ({
            fit: vi.fn().mockResolvedValue(undefined),
            rescale: vi.fn().mockResolvedValue(undefined),
            destroy: vi.fn(),
        })),
    },
}));

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe("mind-map prompt & export helpers", () => {
    it("resolves the dedicated mind-map prompt and metadata", () => {
        const prompt = getSummaryPromptById(
            MIND_MAP_PROMPT_ID,
            getDefaultSummaryPromptConfig(),
        );
        expect(prompt).toContain("{transcription}");
        expect(getSummaryPromptLabel(MIND_MAP_PROMPT_ID)).toBe("Mind Map");
        expect(isRichMarkdownPreset(MIND_MAP_PROMPT_ID)).toBe(true);
    });

    it("sanitizes filenames and serializes standalone Markmap SVGs", () => {
        expect(
            sanitizeExportFilename("Multimodalidad - Yasmin.m4a", "svg"),
        ).toBe("multimodalidad-yasmin.svg");

        const svg = document.createElementNS(
            "http://www.w3.org/2000/svg",
            "svg",
        );
        const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
        svg.appendChild(g);

        const serialized = serializeMindMapSvg(svg, {
            backgroundColor: "#111317",
            textColor: "#f3f4f6",
        });
        expect(serialized).toContain('xmlns="http://www.w3.org/2000/svg"');
        expect(serialized).toContain('fill="#111317"');
        expect(serialized).toContain("viewBox=");
    });
});

describe("RecordingMindMapTab", () => {
    const baseTranscribe = {
        isTranscribing: false,
        browserPhase: "idle" as const,
        browserBusy: false,
        providerState: "ready" as const,
        onTranscribe: vi.fn(),
        onTranscribeInBrowser: vi.fn(),
    };

    it("renders generate action when no mind map exists yet", () => {
        const onGenerate = vi.fn();
        render(
            <RecordingMindMapTab
                recordingTitle="Multimodalidad"
                hasTranscript
                mindMap={null}
                isGenerating={false}
                error={null}
                providerState="ready"
                onGenerate={onGenerate}
                onDelete={vi.fn()}
                transcribe={baseTranscribe}
            />,
        );

        fireEvent.click(
            screen.getByRole("button", { name: "Generate mind map" }),
        );
        expect(onGenerate).toHaveBeenCalledOnce();
    });

    it("renders interactive diagram, markdown source toggle, regenerate, and delete controls", () => {
        const onGenerate = vi.fn();
        const onDelete = vi.fn();
        const markdown =
            "# Multimodalidad\n\n## Andragogia\n- Aprendizaje autonomo";

        render(
            <RecordingMindMapTab
                recordingTitle="Multimodalidad"
                hasTranscript
                mindMap={{
                    id: "mm-1",
                    promptId: "mind-map",
                    title: "Mind Map",
                    summary: markdown,
                    keyPoints: [],
                    actionItems: [],
                    provider: "openai",
                    model: "MiniMax-M4",
                }}
                isGenerating={false}
                error={null}
                providerState="ready"
                onGenerate={onGenerate}
                onDelete={onDelete}
                transcribe={baseTranscribe}
            />,
        );

        expect(
            screen.getByRole("img", { name: "Mind map for Multimodalidad" }),
        ).toBeTruthy();

        fireEvent.click(screen.getByRole("button", { name: "Markdown" }));
        expect(screen.getByText(/Aprendizaje autonomo/)).toBeTruthy();

        fireEvent.click(
            screen.getByRole("button", { name: "Regenerate mind map" }),
        );
        expect(onGenerate).toHaveBeenCalledOnce();

        fireEvent.click(
            screen.getByRole("button", { name: "Delete mind map" }),
        );
        expect(onDelete).toHaveBeenCalledOnce();
    });
});

describe("LocalTtsBar", () => {
    it("expands voice and speed controls on click", () => {
        render(
            <LocalTtsBar
                summary="Resumen de prueba."
                languageHint="es"
                filenameHint="test"
            />,
        );

        fireEvent.click(screen.getByRole("button", { name: "Listen (local)" }));
        expect(screen.getByLabelText("TTS voice")).toBeTruthy();
        expect(screen.getByLabelText("Speech speed")).toBeTruthy();
        expect(screen.getByRole("button", { name: "Play" })).toBeTruthy();
    });
});
