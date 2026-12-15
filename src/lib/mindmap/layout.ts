import { countMindMapDescendants, type MindMapNode } from "@/lib/mindmap/tree";

export type MindMapLayoutMode = "balanced" | "right";
export type MindMapDirection = 1 | -1;

export interface PositionedMindMapNode {
    node: MindMapNode;
    /** Top-left X coordinate of the card in world SVG space. */
    x: number;
    /** Top-left Y coordinate of the card in world SVG space. */
    y: number;
    width: number;
    height: number;
    lines: string[];
    fontSize: number;
    lineHeight: number;
    side: MindMapDirection;
    accentColor: string;
    collapsed: boolean;
    hiddenCount: number;
}

export interface PositionedMindMapEdge {
    id: string;
    parentId: string;
    childId: string;
    d: string;
    color: string;
    depth: number;
}

export interface MindMapLayout {
    nodes: PositionedMindMapNode[];
    edges: PositionedMindMapEdge[];
    bounds: {
        minX: number;
        minY: number;
        maxX: number;
        maxY: number;
        width: number;
        height: number;
    };
}

export const MINDMAP_BRANCH_COLORS = [
    "#38bdf8", // sky
    "#34d399", // emerald
    "#fbbf24", // amber
    "#a78bfa", // violet
    "#fb7185", // rose
    "#2dd4bf", // teal
    "#fb923c", // orange
] as const;

const HORIZONTAL_GAP_ROOT = 76;
const HORIZONTAL_GAP_CHILD = 56;
const VERTICAL_GAP_DEPTH1 = 22;
const VERTICAL_GAP_CHILD = 12;

interface MeasuredNode {
    node: MindMapNode;
    width: number;
    height: number;
    lines: string[];
    fontSize: number;
    lineHeight: number;
    collapsed: boolean;
    hiddenCount: number;
    visibleChildren: MeasuredNode[];
    subtreeHeight: number;
}

/** Word-wrap card label cleanly into at most `maxLines` lines so text never clips or overlaps. */
export function wrapMindMapLines(
    text: string,
    maxCharsPerLine: number,
    maxLines = 3,
): string[] {
    const words = text.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return [""];

    const lines: string[] = [];
    let current = "";

    for (const word of words) {
        if (!current) {
            current = word;
            continue;
        }
        if (current.length + 1 + word.length <= maxCharsPerLine) {
            current = `${current} ${word}`;
        } else {
            lines.push(current);
            current = word;
            if (lines.length === maxLines - 1) {
                break;
            }
        }
    }

    const usedWordsCount = lines.reduce(
        (acc, line) => acc + line.split(/\s+/).length,
        0,
    );
    const remainingWords = words.slice(usedWordsCount);
    if (remainingWords.length > 0) {
        const tail = remainingWords.join(" ");
        if (tail.length > maxCharsPerLine + 4) {
            lines.push(`${tail.slice(0, maxCharsPerLine + 1).trimEnd()}…`);
        } else {
            lines.push(tail);
        }
    } else if (current && lines.length < maxLines) {
        lines.push(current);
    }

    return lines;
}

function measureSubtree(
    node: MindMapNode,
    collapsedIds: ReadonlySet<string>,
): MeasuredNode {
    const isRoot = node.depth === 0;
    const isBranch = node.depth === 1;

    const fontSize = isRoot ? 15 : isBranch ? 13.5 : 12.5;
    const lineHeight = isRoot ? 21 : isBranch ? 19 : 17.5;
    const charWidth = isRoot ? 8.3 : isBranch ? 7.4 : 6.9;
    const maxCharsPerLine = isRoot ? 26 : isBranch ? 28 : 34;
    const padX = isRoot ? 20 : isBranch ? 16 : 13;
    const padY = isRoot ? 14 : isBranch ? 11 : 9;

    const lines = wrapMindMapLines(node.text, maxCharsPerLine, 3);
    const longestLine = Math.max(...lines.map((l) => l.length), 6);
    const tsExtraWidth = node.timestampLabel ? 56 : 0;
    const minW = isRoot ? 180 : isBranch ? 150 : 128;
    const maxW = isRoot ? 270 : isBranch ? 260 : 280;

    const contentWidth =
        Math.ceil(longestLine * charWidth) + padX * 2 + tsExtraWidth;
    const width = Math.max(minW, Math.min(maxW, contentWidth));
    const height = Math.ceil(lines.length * lineHeight + padY * 2);

    const hasChildren = node.children.length > 0;
    const collapsed = hasChildren && collapsedIds.has(node.id);
    const hiddenCount = collapsed ? countMindMapDescendants(node) : 0;

    const visibleChildren = collapsed
        ? []
        : node.children.map((child) => measureSubtree(child, collapsedIds));

    let subtreeHeight = height;
    if (visibleChildren.length > 0) {
        const gap = isRoot ? VERTICAL_GAP_DEPTH1 : VERTICAL_GAP_CHILD;
        const childrenTotalHeight =
            visibleChildren.reduce((sum, c) => sum + c.subtreeHeight, 0) +
            gap * (visibleChildren.length - 1);
        subtreeHeight = Math.max(height, childrenTotalHeight);
    }

    return {
        node,
        width,
        height,
        lines,
        fontSize,
        lineHeight,
        collapsed,
        hiddenCount,
        visibleChildren,
        subtreeHeight,
    };
}

function buildCurve(
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
): string {
    const dx = toX - fromX;
    const c1x = fromX + dx * 0.48;
    const c2x = toX - dx * 0.42;
    return `M ${fromX} ${fromY} C ${c1x} ${fromY}, ${c2x} ${toY}, ${toX} ${toY}`;
}

/**
 * Compute a deterministic, mathematically collision-free mind map layout in either
 * `"balanced"` (two-sided radial) or `"right"` (left-to-right tree) mode.
 */
export function computeMindMapLayout(
    root: MindMapNode,
    options: {
        mode: MindMapLayoutMode;
        collapsedIds: ReadonlySet<string>;
    },
): MindMapLayout {
    const measuredRoot = measureSubtree(root, options.collapsedIds);
    const nodes: PositionedMindMapNode[] = [];
    const edges: PositionedMindMapEdge[] = [];

    const rootX = -measuredRoot.width / 2;
    const rootY = -measuredRoot.height / 2;
    const rootCenterY = 0;

    nodes.push({
        node: measuredRoot.node,
        x: rootX,
        y: rootY,
        width: measuredRoot.width,
        height: measuredRoot.height,
        lines: measuredRoot.lines,
        fontSize: measuredRoot.fontSize,
        lineHeight: measuredRoot.lineHeight,
        side: 1,
        accentColor: MINDMAP_BRANCH_COLORS[0],
        collapsed: measuredRoot.collapsed,
        hiddenCount: measuredRoot.hiddenCount,
    });

    const placeChildren = (
        parent: MeasuredNode,
        parentX: number,
        parentCenterY: number,
        children: MeasuredNode[],
        side: MindMapDirection,
        isFromRoot: boolean,
    ) => {
        if (children.length === 0) return;

        const gapY = isFromRoot ? VERTICAL_GAP_DEPTH1 : VERTICAL_GAP_CHILD;
        const gapX = isFromRoot ? HORIZONTAL_GAP_ROOT : HORIZONTAL_GAP_CHILD;
        const totalHeight =
            children.reduce((sum, c) => sum + c.subtreeHeight, 0) +
            gapY * (children.length - 1);

        let cursorY = parentCenterY - totalHeight / 2;

        for (const child of children) {
            const childCenterY = cursorY + child.subtreeHeight / 2;
            const childY = childCenterY - child.height / 2;
            const childX =
                side === 1
                    ? parentX + parent.width + gapX
                    : parentX - gapX - child.width;

            const accentColor =
                MINDMAP_BRANCH_COLORS[
                    child.node.branchIndex % MINDMAP_BRANCH_COLORS.length
                ];

            nodes.push({
                node: child.node,
                x: childX,
                y: childY,
                width: child.width,
                height: child.height,
                lines: child.lines,
                fontSize: child.fontSize,
                lineHeight: child.lineHeight,
                side,
                accentColor,
                collapsed: child.collapsed,
                hiddenCount: child.hiddenCount,
            });

            const parentAnchorX = side === 1 ? parentX + parent.width : parentX;
            const childAnchorX = side === 1 ? childX : childX + child.width;

            edges.push({
                id: `${parent.node.id}->${child.node.id}`,
                parentId: parent.node.id,
                childId: child.node.id,
                d: buildCurve(
                    parentAnchorX,
                    parentCenterY,
                    childAnchorX,
                    childCenterY,
                ),
                color: accentColor,
                depth: child.node.depth,
            });

            placeChildren(
                child,
                childX,
                childCenterY,
                child.visibleChildren,
                side,
                false,
            );

            cursorY += child.subtreeHeight + gapY;
        }
    };

    const topBranches = measuredRoot.visibleChildren;
    if (options.mode === "right" || topBranches.length <= 2) {
        placeChildren(measuredRoot, rootX, rootCenterY, topBranches, 1, true);
    } else {
        // Greedy balance by subtree height so left and right halves stay visually symmetrical.
        const rightGroup: MeasuredNode[] = [];
        const leftGroup: MeasuredNode[] = [];
        let rightHeight = 0;
        let leftHeight = 0;

        for (const branch of topBranches) {
            if (rightHeight <= leftHeight) {
                rightGroup.push(branch);
                rightHeight += branch.subtreeHeight + VERTICAL_GAP_DEPTH1;
            } else {
                leftGroup.push(branch);
                leftHeight += branch.subtreeHeight + VERTICAL_GAP_DEPTH1;
            }
        }

        placeChildren(measuredRoot, rootX, rootCenterY, rightGroup, 1, true);
        placeChildren(measuredRoot, rootX, rootCenterY, leftGroup, -1, true);
    }

    let minX = Number.POSITIVE_INFINITY;
    let minY = Number.POSITIVE_INFINITY;
    let maxX = Number.NEGATIVE_INFINITY;
    let maxY = Number.NEGATIVE_INFINITY;

    for (const item of nodes) {
        // Leave horizontal margin for +/- toggle badges extending past outer edges.
        const padLeft = item.side === -1 ? 28 : 8;
        const padRight = item.side === 1 ? 28 : 8;
        minX = Math.min(minX, item.x - padLeft);
        minY = Math.min(minY, item.y - 8);
        maxX = Math.max(maxX, item.x + item.width + padRight);
        maxY = Math.max(maxY, item.y + item.height + 8);
    }

    const padding = 48;
    const bMinX = Number.isFinite(minX) ? minX - padding : -200;
    const bMinY = Number.isFinite(minY) ? minY - padding : -150;
    const bMaxX = Number.isFinite(maxX) ? maxX + padding : 200;
    const bMaxY = Number.isFinite(maxY) ? maxY + padding : 150;

    return {
        nodes,
        edges,
        bounds: {
            minX: bMinX,
            minY: bMinY,
            maxX: bMaxX,
            maxY: bMaxY,
            width: Math.max(400, bMaxX - bMinX),
            height: Math.max(260, bMaxY - bMinY),
        },
    };
}
