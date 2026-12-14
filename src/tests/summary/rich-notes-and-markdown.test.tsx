// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RecordingOverviewTab } from "@/components/recording/recording-overview";
import { RichMarkdown } from "@/components/recordings/rich-content";
import {
    getAllSummaryPrompts,
    getDefaultSummaryPromptConfig,
    getSummaryPromptLabel,
    isRichMarkdownPreset,
} from "@/lib/ai/summary-presets";

const { translateSummaryNoteInBrowser } = vi.hoisted(() => ({
    translateSummaryNoteInBrowser: vi.fn(),
}));

vi.mock("@/lib/transcription/browser-translator", async (importOriginal) => {
    const actual =
        await importOriginal<
            typeof import("@/lib/transcription/browser-translator")
        >();
    return {
        ...actual,
        translateSummaryNoteInBrowser,
    };
});

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe("rich summary presets", () => {
    it("exposes rich Markdown presets alongside existing defaults", () => {
        const all = getAllSummaryPrompts(getDefaultSummaryPromptConfig());
        const ids = all.map((p) => p.id);
        expect(ids).toEqual(
            expect.arrayContaining([
                "general",
                "meeting-notes",
                "key-points",
                "action-items",
                "chapters-timeline",
                "decisions-matrix",
                "lecture-notes",
                "interview-notes",
                "one-on-one",
            ]),
        );
        expect(isRichMarkdownPreset("chapters-timeline")).toBe(true);
        expect(isRichMarkdownPreset("lecture-notes")).toBe(true);
        expect(isRichMarkdownPreset("general")).toBe(false);
        expect(getSummaryPromptLabel("lecture-notes")).toBe(
            "Lecture / Class Notes",
        );
        expect(getSummaryPromptLabel("plaud")).toBe("Plaud Summary");
    });
});

describe("RichMarkdown tables and clickable timestamps", () => {
    it("renders GFM pipe tables with alignment and inline markdown", () => {
        const md = [
            "## Decisions",
            "",
            "| Decision | Owner | Status |",
            "| --- | :---: | ---: |",
            "| Ship **Phase 4** | Ana | `Done` |",
            "| Add [02:15] chapters | Luis | Ready |",
        ].join("\n");

        const onPlayFrom = vi.fn();
        const { container } = render(
            <RichMarkdown content={md} onPlayFrom={onPlayFrom} />,
        );

        const headers = [...container.querySelectorAll("thead th")].map((th) =>
            th.textContent?.trim(),
        );
        expect(headers).toEqual(["Decision", "Owner", "Status"]);
        expect(container.querySelectorAll("thead th")[1]?.className).toContain(
            "text-center",
        );
        expect(container.querySelectorAll("thead th")[2]?.className).toContain(
            "text-right",
        );

        const rows = container.querySelectorAll("tbody tr");
        expect(rows).toHaveLength(2);
        expect(container.querySelector("tbody strong")?.textContent).toBe(
            "Phase 4",
        );
        expect(container.querySelector("tbody code")?.textContent).toBe("Done");

        const stampBtn = screen.getByRole("button", {
            name: "Play from 02:15",
        });
        fireEvent.click(stampBtn);
        expect(onPlayFrom).toHaveBeenCalledWith(135);
    });

    it("leaves timestamps as plain text when onPlayFrom is omitted", () => {
        const { container } = render(
            <RichMarkdown content="Discussed at [01:10]." />,
        );
        expect(container.querySelector("button")).toBeNull();
        expect(container.textContent).toContain("[01:10]");
    });
});

describe("RecordingOverviewTab multi-note tabs and local translation", () => {
    const baseTranscribe = {
        isTranscribing: false,
        browserPhase: "idle" as const,
        browserBusy: false,
        providerState: "ready" as const,
        onTranscribe: vi.fn(),
        onTranscribeInBrowser: vi.fn(),
    };

    const noteGeneral = {
        id: "note-1",
        promptId: "general",
        title: "General Summary",
        summary: "Resumen general del audio [01:25].",
        keyPoints: ["Punto clave uno"],
        actionItems: ["Accion uno"],
        provider: "openai",
        model: "gpt-4o-mini",
    };

    const noteLecture = {
        id: "note-2",
        promptId: "lecture-notes",
        title: "Lecture / Class Notes",
        summary:
            "## Conceptos\n\n| Termino | Definicion |\n| --- | --- |\n| Multimodalidad | Uso de varios modos |",
        keyPoints: ["Concepto A"],
        actionItems: [],
        provider: "openai",
        model: "gpt-4o-mini",
    };

    it("renders multiple note tabs, switches tabs, deletes a tab, and seeks on timestamp click", () => {
        const onSelectNote = vi.fn();
        const onDeleteNote = vi.fn();
        const onPlayFrom = vi.fn();

        render(
            <RecordingOverviewTab
                hasTranscript
                summary={noteGeneral}
                notes={[noteGeneral, noteLecture]}
                activeNotePromptId="general"
                onSelectNote={onSelectNote}
                onDeleteNote={onDeleteNote}
                onPlayFrom={onPlayFrom}
                detectedLanguage="es"
                loadStatus="loaded"
                expectSummary
                onRetryLoad={vi.fn()}
                isSummarizing={false}
                error={null}
                providerState="ready"
                onSummarize={vi.fn()}
                transcribe={baseTranscribe}
            />,
        );

        const lectureTab = screen.getByRole("tab", {
            name: "Lecture / Class Notes",
        });
        fireEvent.click(lectureTab);
        expect(onSelectNote).toHaveBeenCalledWith("lecture-notes");

        fireEvent.click(
            screen.getByRole("button", {
                name: "Delete Lecture / Class Notes note",
            }),
        );
        expect(onDeleteNote).toHaveBeenCalledWith({
            id: "note-2",
            promptId: "lecture-notes",
        });

        fireEvent.click(
            screen.getByRole("button", { name: "Play from 01:25" }),
        );
        expect(onPlayFrom).toHaveBeenCalledWith(85);
    });

    it("translates the active note locally and toggles between Original and Translated", async () => {
        translateSummaryNoteInBrowser.mockResolvedValueOnce({
            summary: "General summary of the audio [01:25].",
            keyPoints: ["Key point one"],
            actionItems: ["Action one"],
        });

        render(
            <RecordingOverviewTab
                hasTranscript
                summary={noteGeneral}
                notes={[noteGeneral]}
                activeNotePromptId="general"
                detectedLanguage="es"
                loadStatus="loaded"
                expectSummary
                onRetryLoad={vi.fn()}
                isSummarizing={false}
                error={null}
                providerState="ready"
                onSummarize={vi.fn()}
                transcribe={baseTranscribe}
            />,
        );

        fireEvent.click(
            screen.getByRole("button", { name: "Translate (local)" }),
        );
        fireEvent.click(screen.getByRole("button", { name: "Translate" }));

        expect(
            await screen.findByText(/General summary of the audio/),
        ).toBeTruthy();
        expect(screen.getByText("Key point one")).toBeTruthy();

        fireEvent.click(screen.getByRole("button", { name: "Original" }));
        expect(screen.getByText(/Resumen general del audio/)).toBeTruthy();
    });
});
