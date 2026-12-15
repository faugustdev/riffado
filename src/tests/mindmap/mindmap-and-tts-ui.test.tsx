// @vitest-environment jsdom

import {
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor,
} from "@testing-library/react";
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
import { computeMindMapLayout } from "@/lib/mindmap/layout";
import {
    addMindMapChild,
    collectCollapsibleNodeIds,
    countMindMapNodes,
    deleteMindMapNode,
    parseMindMapMarkdown,
    searchMindMapNodes,
    serializeMindMapMarkdown,
    updateMindMapNodeText,
} from "@/lib/mindmap/tree";

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe("mind-map tree parser, mutations, and collision-free layout", () => {
    const sampleMarkdown = [
        "# AI Architecture Review",
        "",
        "## Ingestion Pipeline [01:15]",
        "- Audio chunking with FFmpeg [02:30]",
        "- Speaker diarization turns",
        "",
        "## Storage & Privacy [08:15]",
        "### Encryption [09:00]",
        "- AES-256-GCM at rest",
        "- User-scoped Postgres queries",
        "",
        "## Frontend UX [15:40]",
        "- Pure SVG mind map cards",
        "- Clickable timestamps",
        "",
        "## Roadmap [22:10]",
        "- Persistent Ask AI chats",
        "- Spanish i18n complete",
    ].join("\n");

    it("parses hierarchical Markdown with timestamps and round-trips cleanly", () => {
        const root = parseMindMapMarkdown(sampleMarkdown);
        expect(root.text).toBe("AI Architecture Review");
        expect(root.children).toHaveLength(4);
        expect(root.children[0]?.text).toBe("Ingestion Pipeline");
        expect(root.children[0]?.timestampLabel).toBe("01:15");
        expect(root.children[0]?.timestampSeconds).toBe(75);
        expect(root.children[1]?.children[0]?.text).toBe("Encryption");
        expect(root.children[1]?.children[0]?.timestampSeconds).toBe(540);
        expect(countMindMapNodes(root)).toBe(14);

        const serialized = serializeMindMapMarkdown(root);
        expect(serialized).toContain("# AI Architecture Review");
        expect(serialized).toContain("## Storage & Privacy [08:15]");
        expect(serialized).toContain("- AES-256-GCM at rest");

        const reparsed = parseMindMapMarkdown(serialized);
        expect(countMindMapNodes(reparsed)).toBe(14);
    });

    it("supports immutable edit, add child, delete, and search with ancestor expansion", () => {
        const root = parseMindMapMarkdown(sampleMarkdown);
        const search = searchMindMapNodes(root, "AES-256");
        expect(search.orderedMatchIds).toHaveLength(1);
        expect(search.ancestorIds.has(root.id)).toBe(true);
        expect(search.ancestorIds.has(root.children[1].id)).toBe(true);

        const edited = updateMindMapNodeText(
            root,
            root.children[0].id,
            "Audio Ingestion [01:20]",
        );
        expect(edited.children[0]?.text).toBe("Audio Ingestion");
        expect(edited.children[0]?.timestampLabel).toBe("01:20");

        const withChild = addMindMapChild(
            edited,
            edited.children[0].id,
            "Silence detection [03:00]",
        );
        expect(withChild.children[0]?.children).toHaveLength(3);
        expect(withChild.children[0]?.children[2]?.timestampSeconds).toBe(180);

        const deleted = deleteMindMapNode(withChild, withChild.children[3].id);
        expect(deleted.children).toHaveLength(3);
    });

    it("produces mathematically non-overlapping cards in balanced and right-tree layouts", () => {
        const root = parseMindMapMarkdown(sampleMarkdown);

        for (const mode of ["balanced", "right"] as const) {
            const layout = computeMindMapLayout(root, {
                mode,
                collapsedIds: new Set(),
            });
            expect(layout.nodes).toHaveLength(14);
            expect(layout.edges).toHaveLength(13);

            if (mode === "balanced") {
                const leftNodes = layout.nodes.filter((n) => n.side === -1);
                const rightNodes = layout.nodes.filter(
                    (n) => n.node.depth > 0 && n.side === 1,
                );
                expect(leftNodes.length).toBeGreaterThan(0);
                expect(rightNodes.length).toBeGreaterThan(0);
            }

            // Pairwise AABB collision check: no two cards may overlap.
            for (let i = 0; i < layout.nodes.length; i++) {
                const a = layout.nodes[i];
                for (let j = i + 1; j < layout.nodes.length; j++) {
                    const b = layout.nodes[j];
                    const overlapX = a.x < b.x + b.width && a.x + a.width > b.x;
                    const overlapY =
                        a.y < b.y + b.height && a.y + a.height > b.y;
                    expect(overlapX && overlapY).toBe(false);
                }
            }
        }

        const collapsed = collectCollapsibleNodeIds(root, 1);
        const compactLayout = computeMindMapLayout(root, {
            mode: "balanced",
            collapsedIds: collapsed,
        });
        expect(compactLayout.nodes).toHaveLength(5);
        expect(compactLayout.nodes[1]?.hiddenCount).toBeGreaterThan(0);
    });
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

    it("sanitizes filenames and serializes standalone uncropped SVGs", () => {
        expect(
            sanitizeExportFilename("Multimodalidad - Yasmin.m4a", "svg"),
        ).toBe("multimodalidad-yasmin.svg");

        const svg = document.createElementNS(
            "http://www.w3.org/2000/svg",
            "svg",
        );
        const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
        g.setAttribute("data-mindmap-viewport", "");
        g.setAttribute("transform", "translate(50, 50) scale(0.5)");
        svg.appendChild(g);

        const serialized = serializeMindMapSvg(svg, {
            backgroundColor: "#121316",
            textColor: "#f3f4f6",
            bounds: { minX: -200, minY: -100, width: 900, height: 500 },
        });
        expect(serialized).toContain('xmlns="http://www.w3.org/2000/svg"');
        expect(serialized).toContain('fill="#121316"');
        expect(serialized).toContain('viewBox="-200 -100 900 500"');
        expect(serialized).not.toContain("translate(50, 50)");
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

    it("renders SVG cards, plays audio on timestamp click, searches, edits, and toggles Markdown", async () => {
        const onGenerate = vi.fn();
        const onDelete = vi.fn();
        const onPlayFrom = vi.fn();
        const onSave = vi.fn().mockResolvedValue(true);
        const markdown =
            "# Multimodalidad\n\n## Andragogia [08:15]\n- Aprendizaje autonomo\n\n## Evaluacion [14:00]\n- Rubricas continuas";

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
                onPlayFrom={onPlayFrom}
                onSave={onSave}
                transcribe={baseTranscribe}
            />,
        );

        expect(
            screen.getByRole("img", { name: "Mind map for Multimodalidad" }),
        ).toBeTruthy();

        // Click timestamp badge on the SVG card -> jumps player to 08:15 (495s)
        fireEvent.click(
            screen.getByRole("button", { name: "Play from 08:15" }),
        );
        expect(onPlayFrom).toHaveBeenCalledWith(495);

        // Search nodes
        const searchInput = screen.getByLabelText("Search mind map nodes");
        fireEvent.change(searchInput, { target: { value: "Rubricas" } });
        expect(screen.getByText("1/1")).toBeTruthy();
        fireEvent.click(screen.getByLabelText("Clear search"));

        // Select a node and edit it inline -> calls onSave with updated Markdown
        fireEvent.click(screen.getByText("Andragogia"));
        fireEvent.click(screen.getByRole("button", { name: "Edit" }));
        const editInput = screen.getByPlaceholderText(
            "Node text (optional [mm:ss])",
        );
        fireEvent.change(editInput, {
            target: { value: "Andragogia aplicada [08:15]" },
        });
        fireEvent.click(screen.getByRole("button", { name: "Save" }));

        await waitFor(() => {
            expect(onSave).toHaveBeenCalledWith(
                expect.stringContaining("## Andragogia aplicada [08:15]"),
            );
        });

        // Switch layout mode Balanced -> Tree
        fireEvent.click(screen.getByRole("button", { name: "Balanced" }));
        expect(screen.getByRole("button", { name: "Tree" })).toBeTruthy();

        // Toggle Markdown source editor
        fireEvent.click(screen.getByRole("button", { name: "Markdown" }));
        expect(screen.getByDisplayValue(/Aprendizaje autonomo/)).toBeTruthy();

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
