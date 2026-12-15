"use client";

import {
    Check,
    Code2,
    Download,
    Expand,
    FoldVertical,
    GitBranch,
    LayoutGrid,
    Maximize2,
    Minimize2,
    Network,
    Pencil,
    Play,
    Plus,
    RefreshCw,
    Search,
    Trash2,
    UnfoldVertical,
    X,
    ZoomIn,
    ZoomOut,
} from "lucide-react";
import Link from "next/link";
import { useTheme } from "next-themes";
import {
    type PointerEvent as ReactPointerEvent,
    type WheelEvent as ReactWheelEvent,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { useI18n } from "@/components/i18n-provider";
import { providerDisplayName } from "@/components/recording/format";
import {
    type TranscribeOptions,
    TranscribePrompt,
} from "@/components/recording/recording-transcript";
import type { SummaryProviderState } from "@/components/recording/types";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StatusLine } from "@/components/ui/status-dot";
import type {
    SummaryError,
    SummaryNote,
    SummaryStreamProgress,
} from "@/hooks/use-transcription-summary";
import {
    downloadTextFile,
    exportMindMapPng,
    sanitizeExportFilename,
    serializeMindMapSvg,
} from "@/lib/mindmap/export";
import {
    computeMindMapLayout,
    type MindMapLayoutMode,
    type PositionedMindMapNode,
} from "@/lib/mindmap/layout";
import {
    addMindMapChild,
    collectCollapsibleNodeIds,
    countMindMapNodes,
    deleteMindMapNode,
    findMindMapNode,
    parseMindMapMarkdown,
    searchMindMapNodes,
    serializeMindMapMarkdown,
    updateMindMapNodeText,
} from "@/lib/mindmap/tree";
import { formatStreamStatusLabel } from "@/lib/summary/stream-events";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

interface CanvasPalette {
    canvasBg: string;
    gridDot: string;
    rootFill: string;
    rootText: string;
    rootStroke: string;
    branchFill: string;
    branchText: string;
    leafFill: string;
    leafBorder: string;
    leafText: string;
    toggleBg: string;
    toggleText: string;
    tsBg: string;
    tsText: string;
    selectedRing: string;
    matchRing: string;
}

const DARK_PALETTE: CanvasPalette = {
    canvasBg: "#121316",
    gridDot: "#242730",
    rootFill: "#232632",
    rootText: "#f8fafc",
    rootStroke: "#38bdf8",
    branchFill: "#1b1e27",
    branchText: "#f3f4f6",
    leafFill: "#161921",
    leafBorder: "#2d3240",
    leafText: "#e5e7eb",
    toggleBg: "#252936",
    toggleText: "#f3f4f6",
    tsBg: "#28231f",
    tsText: "#fb923c",
    selectedRing: "#f97316",
    matchRing: "#fbbf24",
};

const LIGHT_PALETTE: CanvasPalette = {
    canvasBg: "#f8f7f4",
    gridDot: "#dfdcd5",
    rootFill: "#18181b",
    rootText: "#fafaf9",
    rootStroke: "#18181b",
    branchFill: "#ffffff",
    branchText: "#18181b",
    leafFill: "#ffffff",
    leafBorder: "#dfdcd5",
    leafText: "#27272a",
    toggleBg: "#ffffff",
    toggleText: "#18181b",
    tsBg: "#fff7ed",
    tsText: "#c2410c",
    selectedRing: "#ea580c",
    matchRing: "#d97706",
};

const MIN_SCALE = 0.25;
const MAX_SCALE = 2.4;
const SMART_COLLAPSE_THRESHOLD = 24;

interface CameraState {
    x: number;
    y: number;
    scale: number;
}

interface RecordingMindMapTabProps {
    recordingTitle: string;
    hasTranscript: boolean;
    mindMap: SummaryNote | null;
    isGenerating: boolean;
    streamProgress?: SummaryStreamProgress | null;
    error: SummaryError | null;
    providerState: SummaryProviderState;
    onGenerate: () => void;
    onDelete: () => void;
    /** Optional handler to jump the recording player when clicking a node timestamp. */
    onPlayFrom?: (seconds: number) => void;
    /** Optional handler to persist edited mind map Markdown. */
    onSave?: (markdown: string) => Promise<boolean>;
    transcribe: TranscribeOptions;
}

/**
 * Purpose-built pure-SVG Mind Map canvas for recordings: collision-free balanced
 * and tree layouts, high-contrast dark/light cards, per-branch collapse/expand,
 * live node search, clickable `[mm:ss]` audio jumps, inline node editing, and
 * uncropped SVG / 2x PNG / Markdown export.
 */
export function RecordingMindMapTab({
    recordingTitle,
    hasTranscript,
    mindMap,
    isGenerating,
    streamProgress = null,
    error,
    providerState,
    onGenerate,
    onDelete,
    onPlayFrom,
    onSave,
    transcribe,
}: RecordingMindMapTabProps) {
    const { locale, t } = useI18n();
    const { resolvedTheme } = useTheme();
    const isDark = resolvedTheme !== "light";
    const palette = isDark ? DARK_PALETTE : LIGHT_PALETTE;

    const svgRef = useRef<SVGSVGElement | null>(null);
    const containerRef = useRef<HTMLDivElement | null>(null);

    const [layoutMode, setLayoutMode] = useState<MindMapLayoutMode>("balanced");
    const [fullscreen, setFullscreen] = useState(false);
    const [showSource, setShowSource] = useState(false);
    const [sourceDraft, setSourceDraft] = useState("");
    const [saving, setSaving] = useState(false);

    const [searchQuery, setSearchQuery] = useState("");
    const [matchCursor, setMatchCursor] = useState(0);
    const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
    const [editMode, setEditMode] = useState<"edit" | "add" | null>(null);
    const [nodeDraft, setNodeDraft] = useState("");

    const [camera, setCamera] = useState<CameraState>({ x: 0, y: 0, scale: 1 });
    const dragRef = useRef<{
        pointerId: number;
        startX: number;
        startY: number;
        originX: number;
        originY: number;
        moved: boolean;
    } | null>(null);

    const rootNode = useMemo(() => {
        if (!mindMap?.summary) return null;
        return parseMindMapMarkdown(mindMap.summary, recordingTitle);
    }, [mindMap?.summary, recordingTitle]);

    const totalNodeCount = useMemo(
        () => (rootNode ? countMindMapNodes(rootNode) : 0),
        [rootNode],
    );

    const [collapsedIds, setCollapsedIds] = useState<Set<string>>(
        () => new Set(),
    );
    const lastSummaryRef = useRef<string | null>(null);

    // Initialize smart collapse whenever a new mind map loads so large recordings
    // open clean and scannable instead of as a giant wall of text.
    useEffect(() => {
        if (!mindMap?.summary || !rootNode) {
            lastSummaryRef.current = null;
            setCollapsedIds(new Set());
            setSelectedNodeId(null);
            setEditMode(null);
            return;
        }
        if (lastSummaryRef.current === mindMap.summary) return;
        lastSummaryRef.current = mindMap.summary;
        setSourceDraft(mindMap.summary);
        if (totalNodeCount > SMART_COLLAPSE_THRESHOLD) {
            setCollapsedIds(collectCollapsibleNodeIds(rootNode, 1));
        } else {
            setCollapsedIds(new Set());
        }
        setSelectedNodeId(null);
        setEditMode(null);
    }, [mindMap?.summary, rootNode, totalNodeCount]);

    const searchResult = useMemo(() => {
        if (!rootNode || !searchQuery.trim()) {
            return {
                matchIds: new Set<string>(),
                ancestorIds: new Set<string>(),
                orderedMatchIds: [] as string[],
            };
        }
        return searchMindMapNodes(rootNode, searchQuery);
    }, [rootNode, searchQuery]);

    // Auto-expand collapsed ancestors whenever a search matches hidden descendants.
    const effectiveCollapsedIds = useMemo(() => {
        if (searchResult.ancestorIds.size === 0) return collapsedIds;
        const next = new Set(collapsedIds);
        for (const anc of searchResult.ancestorIds) {
            next.delete(anc);
        }
        return next;
    }, [collapsedIds, searchResult.ancestorIds]);

    const layout = useMemo(() => {
        if (!rootNode) return null;
        return computeMindMapLayout(rootNode, {
            mode: layoutMode,
            collapsedIds: effectiveCollapsedIds,
        });
    }, [rootNode, layoutMode, effectiveCollapsedIds]);

    const hasCollapsedBranches = effectiveCollapsedIds.size > 0;

    const fitToView = useCallback(() => {
        if (!layout) return;
        const container = containerRef.current;
        const rect = container?.getBoundingClientRect();
        const viewW = rect && rect.width > 50 ? rect.width : 720;
        const viewH = rect && rect.height > 50 ? rect.height : 500;

        const scaleX = (viewW * 0.92) / layout.bounds.width;
        const scaleY = (viewH * 0.92) / layout.bounds.height;
        const scale = Math.max(
            MIN_SCALE,
            Math.min(1.15, Math.min(scaleX, scaleY)),
        );

        const centerWorldX = layout.bounds.minX + layout.bounds.width / 2;
        const centerWorldY = layout.bounds.minY + layout.bounds.height / 2;

        setCamera({
            scale,
            x: viewW / 2 - centerWorldX * scale,
            y: viewH / 2 - centerWorldY * scale,
        });
    }, [layout]);

    const centerOnNode = useCallback(
        (nodeId: string) => {
            if (!layout) return;
            const target = layout.nodes.find((item) => item.node.id === nodeId);
            if (!target) return;
            const rect = containerRef.current?.getBoundingClientRect();
            const viewW = rect && rect.width > 50 ? rect.width : 720;
            const viewH = rect && rect.height > 50 ? rect.height : 500;

            setCamera((prev) => {
                const nextScale = Math.max(prev.scale, 0.9);
                const cx = target.x + target.width / 2;
                const cy = target.y + target.height / 2;
                return {
                    scale: nextScale,
                    x: viewW / 2 - cx * nextScale,
                    y: viewH / 2 - cy * nextScale,
                };
            });
        },
        [layout],
    );

    // Auto-fit when a diagram first mounts, layout mode switches, or fullscreen toggles.
    // biome-ignore lint/correctness/useExhaustiveDependencies: intentional triggers for camera reset
    useEffect(() => {
        if (showSource || !layout) return;
        const frame = requestAnimationFrame(() => fitToView());
        return () => cancelAnimationFrame(frame);
    }, [mindMap?.summary, layoutMode, fullscreen, showSource]);

    useEffect(() => {
        if (searchResult.orderedMatchIds.length > 0) {
            setMatchCursor(0);
            centerOnNode(searchResult.orderedMatchIds[0]);
        }
    }, [searchResult.orderedMatchIds, centerOnNode]);

    useEffect(() => {
        if (!fullscreen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                if (editMode) {
                    setEditMode(null);
                } else {
                    setFullscreen(false);
                }
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [fullscreen, editMode]);

    const zoomBy = useCallback((factor: number) => {
        const rect = containerRef.current?.getBoundingClientRect();
        const cx = rect && rect.width > 0 ? rect.width / 2 : 360;
        const cy = rect && rect.height > 0 ? rect.height / 2 : 250;

        setCamera((prev) => {
            const nextScale = Math.max(
                MIN_SCALE,
                Math.min(MAX_SCALE, prev.scale * factor),
            );
            const ratio = nextScale / prev.scale;
            return {
                scale: nextScale,
                x: cx - (cx - prev.x) * ratio,
                y: cy - (cy - prev.y) * ratio,
            };
        });
    }, []);

    const handleWheel = (e: ReactWheelEvent<SVGSVGElement>) => {
        e.preventDefault();
        const rect = containerRef.current?.getBoundingClientRect();
        const px = rect ? e.clientX - rect.left : 0;
        const py = rect ? e.clientY - rect.top : 0;
        const factor = e.deltaY < 0 ? 1.12 : 0.89;

        setCamera((prev) => {
            const nextScale = Math.max(
                MIN_SCALE,
                Math.min(MAX_SCALE, prev.scale * factor),
            );
            const ratio = nextScale / prev.scale;
            return {
                scale: nextScale,
                x: px - (px - prev.x) * ratio,
                y: py - (py - prev.y) * ratio,
            };
        });
    };

    const handlePointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
        if (e.button !== 0) return;
        const target = e.target as Element | null;
        if (target?.closest("[data-mindmap-interactive]")) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        dragRef.current = {
            pointerId: e.pointerId,
            startX: e.clientX,
            startY: e.clientY,
            originX: camera.x,
            originY: camera.y,
            moved: false,
        };
    };

    const handlePointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
        const drag = dragRef.current;
        if (!drag || drag.pointerId !== e.pointerId) return;
        const dx = e.clientX - drag.startX;
        const dy = e.clientY - drag.startY;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
            drag.moved = true;
        }
        setCamera((prev) => ({
            ...prev,
            x: drag.originX + dx,
            y: drag.originY + dy,
        }));
    };

    const handlePointerUp = (e: ReactPointerEvent<SVGSVGElement>) => {
        const drag = dragRef.current;
        if (!drag || drag.pointerId !== e.pointerId) return;
        if (!drag.moved) {
            setSelectedNodeId(null);
            setEditMode(null);
        }
        dragRef.current = null;
    };

    const toggleBranchCollapsed = (nodeId: string) => {
        setCollapsedIds((prev) => {
            const next = new Set(prev);
            if (next.has(nodeId)) next.delete(nodeId);
            else next.add(nodeId);
            return next;
        });
    };

    const handleToggleAllBranches = () => {
        if (!rootNode) return;
        if (hasCollapsedBranches) {
            setCollapsedIds(new Set());
        } else {
            setCollapsedIds(collectCollapsibleNodeIds(rootNode, 1));
        }
        requestAnimationFrame(() => fitToView());
    };

    const persistTree = async (
        nextRoot: ReturnType<typeof parseMindMapMarkdown>,
    ) => {
        if (!onSave || saving) return;
        const nextMarkdown = serializeMindMapMarkdown(nextRoot);
        setSaving(true);
        try {
            const ok = await onSave(nextMarkdown);
            if (ok) {
                lastSummaryRef.current = nextMarkdown;
                setSourceDraft(nextMarkdown);
                setEditMode(null);
                setNodeDraft("");
            }
        } finally {
            setSaving(false);
        }
    };

    const selectedNode = useMemo(
        () =>
            rootNode && selectedNodeId
                ? findMindMapNode(rootNode, selectedNodeId)
                : null,
        [rootNode, selectedNodeId],
    );

    const handleStartEditNode = () => {
        if (!selectedNode) return;
        setNodeDraft(
            selectedNode.timestampLabel
                ? `${selectedNode.text} [${selectedNode.timestampLabel}]`
                : selectedNode.text,
        );
        setEditMode("edit");
    };

    const handleStartAddChild = () => {
        if (!selectedNode) return;
        setNodeDraft("");
        setEditMode("add");
    };

    const handleSubmitNodeEdit = async () => {
        if (!rootNode || !selectedNode || !nodeDraft.trim()) return;
        if (editMode === "edit") {
            const updated = updateMindMapNodeText(
                rootNode,
                selectedNode.id,
                nodeDraft,
            );
            await persistTree(updated);
        } else if (editMode === "add") {
            const updated = addMindMapChild(
                rootNode,
                selectedNode.id,
                nodeDraft,
            );
            setCollapsedIds((prev) => {
                const next = new Set(prev);
                next.delete(selectedNode.id);
                return next;
            });
            await persistTree(updated);
        }
    };

    const handleDeleteSelectedNode = async () => {
        if (!rootNode || !selectedNode || selectedNode.depth === 0) return;
        const updated = deleteMindMapNode(rootNode, selectedNode.id);
        setSelectedNodeId(null);
        await persistTree(updated);
    };

    const handleSaveMarkdownSource = async () => {
        if (!onSave || saving || !sourceDraft.trim()) return;
        setSaving(true);
        try {
            const ok = await onSave(sourceDraft.trim());
            if (ok) {
                setShowSource(false);
            }
        } finally {
            setSaving(false);
        }
    };

    const exportOptions = () => ({
        backgroundColor: palette.canvasBg,
        textColor: palette.branchText,
        bounds: layout?.bounds,
    });

    const handleExportSvg = () => {
        if (!svgRef.current) return;
        const svgString = serializeMindMapSvg(svgRef.current, exportOptions());
        downloadTextFile(
            svgString,
            sanitizeExportFilename(recordingTitle, "svg"),
            "image/svg+xml;charset=utf-8",
        );
    };

    const handleExportPng = async () => {
        if (!svgRef.current) return;
        try {
            await exportMindMapPng(
                svgRef.current,
                sanitizeExportFilename(recordingTitle, "png"),
                exportOptions(),
            );
        } catch (err) {
            toast.error(
                err instanceof Error
                    ? err.message
                    : t("player.mindmap.exportPngFailed"),
            );
        }
    };

    const handleExportMarkdown = () => {
        if (!mindMap?.summary) return;
        downloadTextFile(
            mindMap.summary,
            sanitizeExportFilename(recordingTitle, "md"),
            "text/markdown;charset=utf-8",
        );
    };

    const handleNextSearchMatch = () => {
        const list = searchResult.orderedMatchIds;
        if (list.length === 0) return;
        const nextIdx = (matchCursor + 1) % list.length;
        setMatchCursor(nextIdx);
        centerOnNode(list[nextIdx]);
    };

    if (!hasTranscript) {
        return (
            <TranscribePrompt
                message={t("mindmap.needTranscript")}
                {...transcribe}
            />
        );
    }

    if (isGenerating && !mindMap) {
        return (
            <div className="flex flex-col gap-3">
                <StatusLine tone="working" className="text-ui text-subtle">
                    {formatStreamStatusLabel(streamProgress, "mindmap", locale)}
                </StatusLine>
                {streamProgress?.preview ? (
                    <pre className="squircle max-h-64 overflow-auto rounded-[var(--radius-control)] border border-border bg-surface/50 p-3 font-mono text-xs whitespace-pre-wrap text-foreground/85">
                        {streamProgress.preview}
                    </pre>
                ) : null}
            </div>
        );
    }

    if (!mindMap?.summary || !rootNode || !layout) {
        const missingProvider =
            error?.code === "AI_PROVIDER_NOT_CONFIGURED" ||
            (!error && providerState === "missing");

        if (missingProvider) {
            return (
                <div className="flex flex-col items-start gap-4">
                    <p className="text-transcript text-subtle">
                        {t("mindmap.needProvider")}
                    </p>
                    <Button variant="quiet" size="compact" asChild>
                        <Link href="/settings#ai">
                            {t("overview.openAiSettings")}
                        </Link>
                    </Button>
                </div>
            );
        }

        return (
            <div className="flex flex-col items-start gap-4">
                <p className="text-transcript text-subtle">
                    {error
                        ? t("mindmap.generateFailed", {
                              message: error.message,
                          })
                        : t("mindmap.emptyDescription")}
                </p>
                <Button variant="quiet" size="compact" onClick={onGenerate}>
                    <Network className="size-3.5" />
                    {t("mindmap.generate")}
                </Button>
            </div>
        );
    }

    const facts = [
        mindMap.provider ? providerDisplayName(mindMap.provider) : null,
        mindMap.model,
    ].filter(Boolean);
    const hasSearchQuery = searchQuery.trim().length > 0;
    const activeMatchId = searchResult.orderedMatchIds[matchCursor] ?? null;

    return (
        <div
            className={cn(
                "flex flex-col gap-3",
                fullscreen && "fixed inset-0 z-50 bg-background p-4 sm:p-6",
            )}
        >
            {/* Primary toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                    {!showSource ? (
                        <>
                            <Button
                                type="button"
                                variant="quiet"
                                size="icon-compact"
                                onClick={() => zoomBy(1.22)}
                                aria-label={t("player.mindmap.zoomIn")}
                                title={t("player.mindmap.zoomIn")}
                            >
                                <ZoomIn className="size-3.5" />
                            </Button>
                            <Button
                                type="button"
                                variant="quiet"
                                size="icon-compact"
                                onClick={() => zoomBy(0.82)}
                                aria-label={t("player.mindmap.zoomOut")}
                                title={t("player.mindmap.zoomOut")}
                            >
                                <ZoomOut className="size-3.5" />
                            </Button>
                            <Button
                                type="button"
                                variant="quiet"
                                size="icon-compact"
                                onClick={fitToView}
                                aria-label={t("player.mindmap.fitAria")}
                                title={t("player.mindmap.fitTitle")}
                            >
                                <Expand className="size-3.5" />
                            </Button>
                            <Button
                                type="button"
                                variant="quiet"
                                size="compact"
                                onClick={() =>
                                    setLayoutMode((m) =>
                                        m === "balanced" ? "right" : "balanced",
                                    )
                                }
                                title={t("player.mindmap.layoutToggleTitle")}
                            >
                                {layoutMode === "balanced" ? (
                                    <>
                                        <LayoutGrid className="size-3.5" />
                                        {t("player.mindmap.layoutBalanced")}
                                    </>
                                ) : (
                                    <>
                                        <GitBranch className="size-3.5" />
                                        {t("player.mindmap.layoutTree")}
                                    </>
                                )}
                            </Button>
                            <Button
                                type="button"
                                variant="quiet"
                                size="compact"
                                onClick={handleToggleAllBranches}
                                title={
                                    hasCollapsedBranches
                                        ? t("player.mindmap.expandAllTitle")
                                        : t("player.mindmap.collapseSubTitle")
                                }
                            >
                                {hasCollapsedBranches ? (
                                    <>
                                        <UnfoldVertical className="size-3.5" />
                                        {t("mindmap.expand")}
                                    </>
                                ) : (
                                    <>
                                        <FoldVertical className="size-3.5" />
                                        {t("mindmap.collapse")}
                                    </>
                                )}
                            </Button>
                        </>
                    ) : null}

                    <Button
                        type="button"
                        variant="quiet"
                        size="compact"
                        onClick={() => {
                            if (!showSource) {
                                setSourceDraft(mindMap.summary);
                            }
                            setShowSource((s) => !s);
                        }}
                    >
                        {showSource ? (
                            <>
                                <Network className="size-3.5" />
                                {t("mindmap.diagram")}
                            </>
                        ) : (
                            <>
                                <Code2 className="size-3.5" />
                                {t("mindmap.markdown")}
                            </>
                        )}
                    </Button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                    {!showSource ? (
                        <div className="relative flex items-center">
                            <Search
                                className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        e.preventDefault();
                                        handleNextSearchMatch();
                                    } else if (e.key === "Escape") {
                                        setSearchQuery("");
                                    }
                                }}
                                placeholder={t(
                                    "player.mindmap.searchPlaceholder",
                                )}
                                aria-label={t("player.mindmap.searchAria")}
                                className="squircle h-8 w-36 rounded-[var(--radius-control)] border border-border bg-background pr-14 pl-8 text-xs text-strong outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50 sm:w-44"
                            />
                            {hasSearchQuery ? (
                                <div className="absolute right-1.5 flex items-center gap-1">
                                    <button
                                        type="button"
                                        onClick={handleNextSearchMatch}
                                        title={t("player.mindmap.nextMatch")}
                                        className="rounded px-1 text-[10px] font-medium tabular-nums text-muted-foreground hover:bg-accent hover:text-strong"
                                    >
                                        {searchResult.orderedMatchIds.length > 0
                                            ? t(
                                                  "player.mindmap.searchMatches",
                                                  {
                                                      current: matchCursor + 1,
                                                      total: searchResult
                                                          .orderedMatchIds
                                                          .length,
                                                  },
                                              )
                                            : "0"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setSearchQuery("")}
                                        aria-label={t(
                                            "player.mindmap.searchClear",
                                        )}
                                        className="rounded p-0.5 text-muted-foreground hover:text-strong"
                                    >
                                        <X className="size-3" />
                                    </button>
                                </div>
                            ) : null}
                        </div>
                    ) : null}

                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                type="button"
                                variant="quiet"
                                size="compact"
                            >
                                <Download className="size-3.5" />
                                {t("mindmap.export")}
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                            {!showSource ? (
                                <>
                                    <DropdownMenuItem
                                        onSelect={handleExportSvg}
                                    >
                                        {t("mindmap.exportSvg")}
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                        onSelect={() => void handleExportPng()}
                                    >
                                        {t("mindmap.exportPng")}
                                    </DropdownMenuItem>
                                </>
                            ) : null}
                            <DropdownMenuItem onSelect={handleExportMarkdown}>
                                {t("mindmap.exportMd")}
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>

                    <Button
                        type="button"
                        variant="quiet"
                        size="icon-compact"
                        onClick={onGenerate}
                        disabled={isGenerating}
                        aria-label={t("mindmap.regenerate")}
                        title={t("mindmap.regenerate")}
                    >
                        <RefreshCw
                            className={cn(
                                "size-3.5",
                                isGenerating && "animate-spin",
                            )}
                        />
                    </Button>

                    <Button
                        type="button"
                        variant="quiet"
                        size="icon-compact"
                        onClick={onDelete}
                        disabled={isGenerating}
                        aria-label={t("mindmap.delete")}
                        title={t("mindmap.delete")}
                    >
                        <Trash2 className="size-3.5" />
                    </Button>

                    <Button
                        type="button"
                        variant="quiet"
                        size="icon-compact"
                        onClick={() => setFullscreen((f) => !f)}
                        aria-label={
                            fullscreen
                                ? t("mindmap.exitFullscreen")
                                : t("mindmap.fullscreen")
                        }
                        title={
                            fullscreen
                                ? `${t("mindmap.exitFullscreen")} (Esc)`
                                : t("mindmap.fullscreen")
                        }
                    >
                        {fullscreen ? (
                            <Minimize2 className="size-3.5" />
                        ) : (
                            <Maximize2 className="size-3.5" />
                        )}
                    </Button>
                </div>
            </div>

            {isGenerating ? (
                <StatusLine tone="working" className="text-ui text-subtle">
                    {formatStreamStatusLabel(streamProgress, "mindmap", locale)}
                </StatusLine>
            ) : null}

            {showSource ? (
                <div className="flex flex-col gap-2">
                    <textarea
                        value={sourceDraft}
                        onChange={(e) => setSourceDraft(e.target.value)}
                        readOnly={!onSave}
                        rows={16}
                        aria-label={t("mindmap.markdown")}
                        className="squircle min-h-[380px] w-full resize-y rounded-[var(--radius-control)] border border-border bg-surface/60 p-4 font-mono text-small text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                    />
                    {onSave && sourceDraft.trim() !== mindMap.summary.trim() ? (
                        <div className="flex justify-end gap-2">
                            <Button
                                type="button"
                                variant="quiet"
                                size="compact"
                                disabled={saving}
                                onClick={() => setSourceDraft(mindMap.summary)}
                            >
                                {t("player.mindmap.cancel")}
                            </Button>
                            <Button
                                type="button"
                                variant="ink"
                                size="compact"
                                disabled={saving || !sourceDraft.trim()}
                                onClick={() => void handleSaveMarkdownSource()}
                            >
                                <Check className="size-3.5" />
                                {t("player.mindmap.saveChanges")}
                            </Button>
                        </div>
                    ) : null}
                </div>
            ) : (
                <div
                    ref={containerRef}
                    className={cn(
                        "squircle relative overflow-hidden rounded-[var(--radius-control)] border border-border",
                        fullscreen ? "min-h-0 flex-1" : "h-[520px]",
                    )}
                    style={{ backgroundColor: palette.canvasBg }}
                >
                    <svg
                        ref={svgRef}
                        role="img"
                        aria-label={t("player.mindmap.forRecordingAria", {
                            title: recordingTitle,
                        })}
                        onWheel={handleWheel}
                        onPointerDown={handlePointerDown}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerUp}
                        onDoubleClick={(e) => {
                            const target = e.target as Element | null;
                            if (
                                !target?.closest("[data-mindmap-interactive]")
                            ) {
                                fitToView();
                            }
                        }}
                        className="size-full cursor-grab select-none active:cursor-grabbing"
                    >
                        <defs data-mindmap-export-ignore="">
                            <pattern
                                id="mindmap-dot-grid"
                                width="22"
                                height="22"
                                patternUnits="userSpaceOnUse"
                            >
                                <circle
                                    cx="2"
                                    cy="2"
                                    r="1"
                                    fill={palette.gridDot}
                                />
                            </pattern>
                        </defs>
                        <rect
                            data-mindmap-export-ignore=""
                            width="100%"
                            height="100%"
                            fill="url(#mindmap-dot-grid)"
                        />

                        <g
                            data-mindmap-viewport=""
                            transform={`translate(${camera.x}, ${camera.y}) scale(${camera.scale})`}
                        >
                            {/* Curved branch connectors */}
                            {layout.edges.map((edge) => {
                                const dimmed =
                                    hasSearchQuery &&
                                    !searchResult.matchIds.has(edge.childId) &&
                                    !searchResult.ancestorIds.has(edge.childId);
                                return (
                                    <path
                                        key={edge.id}
                                        d={edge.d}
                                        fill="none"
                                        stroke={edge.color}
                                        strokeWidth={
                                            edge.depth === 1 ? 2.4 : 1.75
                                        }
                                        strokeOpacity={dimmed ? 0.16 : 0.72}
                                        strokeLinecap="round"
                                    />
                                );
                            })}

                            {/* Crisp SVG card nodes */}
                            {layout.nodes.map((item) => {
                                const isMatch = searchResult.matchIds.has(
                                    item.node.id,
                                );
                                const isActiveMatch =
                                    activeMatchId === item.node.id;
                                const isSelected =
                                    selectedNodeId === item.node.id;
                                const dimmed =
                                    hasSearchQuery &&
                                    !isMatch &&
                                    !searchResult.ancestorIds.has(item.node.id);

                                return (
                                    <MindMapCardNode
                                        key={item.node.id}
                                        item={item}
                                        palette={palette}
                                        isSelected={isSelected}
                                        isMatch={isMatch}
                                        isActiveMatch={isActiveMatch}
                                        dimmed={dimmed}
                                        onSelect={() => {
                                            setSelectedNodeId(item.node.id);
                                            setEditMode(null);
                                        }}
                                        onToggleCollapse={() =>
                                            toggleBranchCollapsed(item.node.id)
                                        }
                                        onPlayTimestamp={
                                            onPlayFrom &&
                                            item.node.timestampSeconds !== null
                                                ? () =>
                                                      onPlayFrom(
                                                          item.node
                                                              .timestampSeconds as number,
                                                      )
                                                : undefined
                                        }
                                        collapseAriaLabel={
                                            item.collapsed
                                                ? t(
                                                      "player.mindmap.expandBranchAria",
                                                      { label: item.node.text },
                                                  )
                                                : t(
                                                      "player.mindmap.collapseBranchAria",
                                                      { label: item.node.text },
                                                  )
                                        }
                                    />
                                );
                            })}
                        </g>
                    </svg>

                    {/* Subtle top-right HUD: node count & zoom % */}
                    <div className="pointer-events-none absolute top-3 right-3 flex items-center gap-1.5 text-[11px] font-medium tabular-nums">
                        <span className="rounded-md border border-border/80 bg-background/85 px-2 py-0.5 text-muted-foreground backdrop-blur-xs">
                            {t("player.mindmap.nodeCount", {
                                visible: layout.nodes.length,
                                total: totalNodeCount,
                            })}
                        </span>
                        <span className="rounded-md border border-border/80 bg-background/85 px-2 py-0.5 text-muted-foreground backdrop-blur-xs">
                            {Math.round(camera.scale * 100)}%
                        </span>
                    </div>

                    {/* Floating node inspector & inline editor when a node is selected */}
                    {selectedNode ? (
                        <div className="absolute right-3 bottom-3 left-3 z-20 flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-control)] border border-border bg-background/95 px-3 py-2 shadow-lg backdrop-blur-sm">
                            {editMode ? (
                                <form
                                    className="flex min-w-0 flex-1 items-center gap-2"
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        void handleSubmitNodeEdit();
                                    }}
                                >
                                    <input
                                        type="text"
                                        value={nodeDraft}
                                        onChange={(e) =>
                                            setNodeDraft(e.target.value)
                                        }
                                        placeholder={
                                            editMode === "edit"
                                                ? t(
                                                      "player.mindmap.editPlaceholder",
                                                  )
                                                : t(
                                                      "player.mindmap.addChildPlaceholder",
                                                  )
                                        }
                                        disabled={saving}
                                        className="h-8 min-w-0 flex-1 rounded-[var(--radius-small)] border border-input bg-background px-2.5 text-xs text-strong outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                                    />
                                    <Button
                                        type="submit"
                                        variant="ink"
                                        size="compact"
                                        disabled={saving || !nodeDraft.trim()}
                                        className="h-8 text-xs"
                                    >
                                        <Check className="size-3.5" />
                                        {t("player.mindmap.saveChanges")}
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="quiet"
                                        size="compact"
                                        disabled={saving}
                                        onClick={() => setEditMode(null)}
                                        className="h-8 text-xs"
                                    >
                                        {t("player.mindmap.cancel")}
                                    </Button>
                                </form>
                            ) : (
                                <>
                                    <div className="flex min-w-0 flex-1 items-center gap-2">
                                        <span className="truncate text-xs font-medium text-strong">
                                            {selectedNode.text}
                                        </span>
                                        {selectedNode.timestampLabel &&
                                        selectedNode.timestampSeconds !==
                                            null &&
                                        onPlayFrom ? (
                                            <Button
                                                type="button"
                                                variant="quiet"
                                                size="compact"
                                                onClick={() =>
                                                    onPlayFrom(
                                                        selectedNode.timestampSeconds as number,
                                                    )
                                                }
                                                className="h-7 shrink-0 gap-1 px-2 font-mono text-[11px]"
                                            >
                                                <Play className="size-3" />
                                                {selectedNode.timestampLabel}
                                            </Button>
                                        ) : null}
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1">
                                        {onSave ? (
                                            <>
                                                <Button
                                                    type="button"
                                                    variant="quiet"
                                                    size="compact"
                                                    onClick={
                                                        handleStartEditNode
                                                    }
                                                    className="h-7 px-2 text-xs"
                                                >
                                                    <Pencil className="size-3" />
                                                    {t(
                                                        "player.mindmap.editNode",
                                                    )}
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="quiet"
                                                    size="compact"
                                                    onClick={
                                                        handleStartAddChild
                                                    }
                                                    className="h-7 px-2 text-xs"
                                                >
                                                    <Plus className="size-3" />
                                                    {t(
                                                        "player.mindmap.addChild",
                                                    )}
                                                </Button>
                                                {selectedNode.depth > 0 ? (
                                                    <Button
                                                        type="button"
                                                        variant="quiet"
                                                        size="compact"
                                                        disabled={saving}
                                                        onClick={() =>
                                                            void handleDeleteSelectedNode()
                                                        }
                                                        className="h-7 px-2 text-xs text-rose-500 hover:text-rose-400"
                                                    >
                                                        <Trash2 className="size-3" />
                                                        {t(
                                                            "player.mindmap.deleteNode",
                                                        )}
                                                    </Button>
                                                ) : null}
                                            </>
                                        ) : null}
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-compact"
                                            onClick={() =>
                                                setSelectedNodeId(null)
                                            }
                                            aria-label={t(
                                                "player.mindmap.cancel",
                                            )}
                                            className="size-7"
                                        >
                                            <X className="size-3.5" />
                                        </Button>
                                    </div>
                                </>
                            )}
                        </div>
                    ) : null}
                </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-small text-muted-foreground">
                <span>{t("player.mindmap.hintOverhaul")}</span>
                {facts.length > 0 ? (
                    <span>
                        {t("mindmap.generatedWith", {
                            facts: facts.join(" · "),
                        })}
                    </span>
                ) : null}
            </div>
        </div>
    );
}

function MindMapCardNode({
    item,
    palette,
    isSelected,
    isMatch,
    isActiveMatch,
    dimmed,
    onSelect,
    onToggleCollapse,
    onPlayTimestamp,
    collapseAriaLabel,
}: {
    item: PositionedMindMapNode;
    palette: CanvasPalette;
    isSelected: boolean;
    isMatch: boolean;
    isActiveMatch: boolean;
    dimmed: boolean;
    onSelect: () => void;
    onToggleCollapse: () => void;
    onPlayTimestamp?: () => void;
    collapseAriaLabel: string;
}) {
    const { node, x, y, width, height, lines, fontSize, lineHeight } = item;
    const isRoot = node.depth === 0;
    const isBranch = node.depth === 1;
    const hasChildren = node.children.length > 0;
    const radius = isRoot ? 12 : isBranch ? 10 : 8;

    const fill = isRoot
        ? palette.rootFill
        : isBranch
          ? palette.branchFill
          : palette.leafFill;
    const textFill = isRoot
        ? palette.rootText
        : isBranch
          ? palette.branchText
          : palette.leafText;
    const stroke = isSelected
        ? palette.selectedRing
        : isActiveMatch || isMatch
          ? palette.matchRing
          : isRoot
            ? palette.rootStroke
            : isBranch
              ? item.accentColor
              : palette.leafBorder;
    const strokeWidth =
        isSelected || isActiveMatch
            ? 2.5
            : isMatch
              ? 2
              : isRoot
                ? 2
                : isBranch
                  ? 1.5
                  : 1.15;

    const padX = isRoot ? 18 : isBranch ? 16 : 12;
    const textX = isBranch ? x + padX + 4 : x + padX;
    const totalTextHeight = lines.length * lineHeight;
    const firstBaselineY = y + (height - totalTextHeight) / 2 + fontSize * 0.85;

    const tsWidth = 48;
    const tsHeight = 20;
    const tsX = x + width - tsWidth - 8;
    const tsY = y + (height - tsHeight) / 2;

    const toggleX = item.side === 1 ? x + width + 12 : x - 12;
    const toggleY = y + height / 2;

    return (
        // biome-ignore lint/a11y/useSemanticElements: <button> is invalid inside <svg>; interactive SVG node uses role="button" with keyboard support
        <g
            data-mindmap-interactive=""
            data-node-id={node.id}
            role="button"
            tabIndex={0}
            aria-label={node.text}
            opacity={dimmed ? 0.24 : 1}
            style={{ cursor: "pointer" }}
            onClick={(e) => {
                e.stopPropagation();
                onSelect();
            }}
            onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    e.stopPropagation();
                    onSelect();
                }
            }}
        >
            <rect
                x={x}
                y={y}
                width={width}
                height={height}
                rx={radius}
                ry={radius}
                fill={fill}
                stroke={stroke}
                strokeWidth={strokeWidth}
            />

            {/* Colored accent stripe on primary branches */}
            {isBranch ? (
                <rect
                    x={x + 1}
                    y={y + 4}
                    width={4}
                    height={Math.max(8, height - 8)}
                    rx={2}
                    fill={item.accentColor}
                />
            ) : null}

            {/* Multi-line native SVG text */}
            <text
                x={textX}
                y={firstBaselineY}
                fill={textFill}
                fontSize={fontSize}
                fontWeight={isRoot ? 700 : isBranch ? 600 : 450}
            >
                {lines.map((line, idx) => (
                    <tspan
                        // biome-ignore lint/suspicious/noArrayIndexKey: static wrapped line index
                        key={idx}
                        x={textX}
                        dy={idx === 0 ? 0 : lineHeight}
                    >
                        {line}
                    </tspan>
                ))}
            </text>

            {/* Clickable audio timestamp pill */}
            {node.timestampLabel ? (
                // biome-ignore lint/a11y/useSemanticElements: <button> is invalid inside <svg>
                <g
                    data-mindmap-interactive=""
                    role="button"
                    tabIndex={onPlayTimestamp ? 0 : -1}
                    aria-label={
                        onPlayTimestamp
                            ? `Play from ${node.timestampLabel}`
                            : node.timestampLabel
                    }
                    style={{
                        cursor: onPlayTimestamp ? "pointer" : "default",
                    }}
                    onClick={(e) => {
                        if (!onPlayTimestamp) return;
                        e.stopPropagation();
                        onPlayTimestamp();
                    }}
                    onKeyDown={(e) => {
                        if (!onPlayTimestamp) return;
                        if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            e.stopPropagation();
                            onPlayTimestamp();
                        }
                    }}
                >
                    <rect
                        x={tsX}
                        y={tsY}
                        width={tsWidth}
                        height={tsHeight}
                        rx={6}
                        fill={palette.tsBg}
                        stroke={palette.tsText}
                        strokeOpacity={0.35}
                        strokeWidth={1}
                    />
                    <text
                        x={tsX + tsWidth / 2}
                        y={tsY + 13.5}
                        textAnchor="middle"
                        fill={palette.tsText}
                        fontSize={10.5}
                        fontWeight={600}
                        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    >
                        {node.timestampLabel}
                    </text>
                </g>
            ) : null}

            {/* Per-branch expand/collapse pill badge */}
            {hasChildren && !isRoot ? (
                // biome-ignore lint/a11y/useSemanticElements: <button> is invalid inside <svg>
                <g
                    data-mindmap-interactive=""
                    role="button"
                    tabIndex={0}
                    aria-label={collapseAriaLabel}
                    style={{ cursor: "pointer" }}
                    onClick={(e) => {
                        e.stopPropagation();
                        onToggleCollapse();
                    }}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            e.stopPropagation();
                            onToggleCollapse();
                        }
                    }}
                >
                    <circle
                        cx={toggleX}
                        cy={toggleY}
                        r={item.collapsed ? 11 : 8.5}
                        fill={
                            item.collapsed ? item.accentColor : palette.toggleBg
                        }
                        stroke={item.accentColor}
                        strokeWidth={1.6}
                    />
                    <text
                        x={toggleX}
                        y={toggleY + 3.5}
                        textAnchor="middle"
                        fill={item.collapsed ? "#0f1115" : palette.toggleText}
                        fontSize={item.collapsed ? 10 : 12}
                        fontWeight={700}
                    >
                        {item.collapsed ? `+${item.hiddenCount}` : "−"}
                    </text>
                </g>
            ) : null}
        </g>
    );
}
