export interface MindMapNode {
    id: string;
    /** Clean display text (without markdown formatting or redundant timestamp brackets). */
    text: string;
    /** Tree depth: 0 = root, 1 = main branch, 2 = subtopic, 3+ = leaf. */
    depth: number;
    /** 0-based index of the depth-1 ancestor branch (determines accent color). */
    branchIndex: number;
    /** Optional clickable audio timestamp label (e.g. "08:15"). */
    timestampLabel: string | null;
    /** Timestamp in seconds when `timestampLabel` is present. */
    timestampSeconds: number | null;
    children: MindMapNode[];
}

export interface MindMapSearchResult {
    matchIds: Set<string>;
    ancestorIds: Set<string>;
    orderedMatchIds: string[];
}

const TIMESTAMP_PATTERN =
    /(?:\[(\d{1,2}:\d{2}(?::\d{2})?)\]|\((\d{1,2}:\d{2}(?::\d{2})?)\))/;

/** Convert `mm:ss` or `h:mm:ss` into whole seconds. */
export function parseTimestampToSeconds(label: string): number {
    const parts = label.split(":").map((p) => Number.parseInt(p, 10));
    if (parts.some((n) => Number.isNaN(n) || n < 0)) return 0;
    if (parts.length === 3) {
        return parts[0] * 3600 + parts[1] * 60 + parts[2];
    }
    if (parts.length === 2) {
        return parts[0] * 60 + parts[1];
    }
    return 0;
}

function cleanInlineMarkdown(raw: string): string {
    return raw
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/\*\*([^*]+)\*\*/g, "$1")
        .replace(/__([^_]+)__/g, "$1")
        .replace(/\*([^*]+)\*/g, "$1")
        .replace(/`([^`]+)`/g, "$1")
        .replace(/\s+/g, " ")
        .trim();
}

/** Extract `[mm:ss]` / `(mm:ss)` timestamp and clean display text from a raw node line. */
export function extractNodeLabelAndTimestamp(raw: string): {
    text: string;
    timestampLabel: string | null;
    timestampSeconds: number | null;
} {
    const match = TIMESTAMP_PATTERN.exec(raw);
    const timestampLabel = match ? (match[1] ?? match[2] ?? null) : null;
    const timestampSeconds = timestampLabel
        ? parseTimestampToSeconds(timestampLabel)
        : null;

    const withoutTs = match
        ? `${raw.slice(0, match.index)} ${raw.slice(match.index + match[0].length)}`
        : raw;

    const text = cleanInlineMarkdown(withoutTs)
        .replace(/^[-–—·:]+\s*/, "")
        .replace(/\s*[-–—·:]+$/, "")
        .trim();

    return {
        text: text || (timestampLabel ? `[${timestampLabel}]` : ""),
        timestampLabel,
        timestampSeconds,
    };
}

function assignIdsAndBranches(
    node: MindMapNode,
    path: string,
    depth: number,
    branchIndex: number,
): MindMapNode {
    const effectiveBranch =
        depth === 1 ? branchIndex : depth === 0 ? 0 : branchIndex;
    return {
        ...node,
        id: path,
        depth,
        branchIndex: effectiveBranch,
        children: node.children.map((child, idx) =>
            assignIdsAndBranches(
                child,
                `${path}-${idx}`,
                depth + 1,
                depth === 0 ? idx : effectiveBranch,
            ),
        ),
    };
}

/**
 * Parse hierarchical Markdown (`#`..`######` headings and nested bullet/numbered lists)
 * into a structured `MindMapNode` tree with extracted `[mm:ss]` audio timestamps.
 */
export function parseMindMapMarkdown(
    markdown: string,
    fallbackTitle = "Mind Map",
): MindMapNode {
    const lines = markdown
        .replace(/^```(?:markdown|md)?\s*/i, "")
        .replace(/\s*```$/i, "")
        .replace(/\r\n/g, "\n")
        .split("\n");

    interface StackEntry {
        level: number;
        node: MindMapNode;
    }

    const createNode = (rawText: string): MindMapNode => {
        const { text, timestampLabel, timestampSeconds } =
            extractNodeLabelAndTimestamp(rawText);
        return {
            id: "n",
            text,
            depth: 0,
            branchIndex: 0,
            timestampLabel,
            timestampSeconds,
            children: [],
        };
    };

    let root: MindMapNode | null = null;
    const stack: StackEntry[] = [];
    let currentHeadingLevel = 1;

    const pushNode = (level: number, rawText: string) => {
        const node = createNode(rawText);
        if (!node.text) return;

        if (!root) {
            if (level === 1) {
                root = node;
                stack.length = 0;
                stack.push({ level: 1, node: root });
                return;
            }
            root = createNode(fallbackTitle);
            stack.length = 0;
            stack.push({ level: 1, node: root });
        }

        while (stack.length > 1 && stack[stack.length - 1].level >= level) {
            stack.pop();
        }

        const parent = stack[stack.length - 1]?.node ?? root;
        parent.children.push(node);
        stack.push({ level, node });
    };

    for (const rawLine of lines) {
        const trimmed = rawLine.trim();
        if (!trimmed) continue;

        const headingMatch = /^(#{1,6})\s+(.+)$/.exec(trimmed);
        if (headingMatch) {
            const level = headingMatch[1].length;
            currentHeadingLevel = level;
            const content = headingMatch[2].trim();
            if (level === 1 && !root) {
                root = createNode(content);
                stack.length = 0;
                stack.push({ level: 1, node: root });
            } else {
                // Subsequent H1 headings become level-2 branches under root.
                pushNode(Math.max(2, level), content);
            }
            continue;
        }

        const listMatch = /^(\s*)(?:[-*+]|\d+[.)])\s+(.+)$/.exec(rawLine);
        if (listMatch) {
            const indent = listMatch[1].replace(/\t/g, "  ").length;
            const indentDepth = Math.floor(indent / 2);
            const level = Math.max(2, currentHeadingLevel + 1 + indentDepth);
            pushNode(level, listMatch[2].trim());
            continue;
        }

        // Plain text line: attach as a child under the current heading.
        pushNode(Math.max(2, currentHeadingLevel + 1), trimmed);
    }

    const finalRoot = root ?? createNode(fallbackTitle);
    return assignIdsAndBranches(finalRoot, "n-0", 0, 0);
}

/** Serialize a `MindMapNode` tree back into canonical Markdown preserving `[mm:ss]` timestamps. */
export function serializeMindMapMarkdown(root: MindMapNode): string {
    const lines: string[] = [];

    const formatLabel = (node: MindMapNode) =>
        node.timestampLabel
            ? `${node.text} [${node.timestampLabel}]`
            : node.text;

    const visit = (node: MindMapNode, depth: number) => {
        const label = formatLabel(node);
        if (depth === 0) {
            lines.push(`# ${label}`);
        } else if (depth === 1) {
            lines.push("", `## ${label}`);
        } else if (depth === 2 && node.children.length > 0) {
            lines.push(`### ${label}`);
        } else {
            const indent = "  ".repeat(Math.max(0, depth - 2));
            lines.push(`${indent}- ${label}`);
        }
        for (const child of node.children) {
            visit(child, depth + 1);
        }
    };

    visit(root, 0);
    return lines.join("\n").trim();
}

/** Count total nodes in a subtree. */
export function countMindMapNodes(node: MindMapNode): number {
    let total = 1;
    for (const child of node.children) {
        total += countMindMapNodes(child);
    }
    return total;
}

/** Count strict descendants of a node (used for `+N` collapsed badges). */
export function countMindMapDescendants(node: MindMapNode): number {
    return countMindMapNodes(node) - 1;
}

/** Look up a node by its stable path ID. */
export function findMindMapNode(
    node: MindMapNode,
    id: string,
): MindMapNode | null {
    if (node.id === id) return node;
    for (const child of node.children) {
        const found = findMindMapNode(child, id);
        if (found) return found;
    }
    return null;
}

/** Collect all node IDs at or beyond `minDepth` that have children (for initial smart collapse). */
export function collectCollapsibleNodeIds(
    node: MindMapNode,
    minDepth: number,
): Set<string> {
    const ids = new Set<string>();
    const visit = (current: MindMapNode) => {
        if (current.depth >= minDepth && current.children.length > 0) {
            ids.add(current.id);
        }
        for (const child of current.children) {
            visit(child);
        }
    };
    visit(node);
    return ids;
}

/** Search nodes case-insensitively and return matching IDs plus all ancestor IDs to auto-expand. */
export function searchMindMapNodes(
    root: MindMapNode,
    rawQuery: string,
): MindMapSearchResult {
    const query = rawQuery.trim().toLowerCase();
    const matchIds = new Set<string>();
    const ancestorIds = new Set<string>();
    const orderedMatchIds: string[] = [];

    if (!query) {
        return { matchIds, ancestorIds, orderedMatchIds };
    }

    const visit = (node: MindMapNode, ancestors: string[]) => {
        const haystack =
            `${node.text} ${node.timestampLabel ?? ""}`.toLowerCase();
        if (haystack.includes(query)) {
            matchIds.add(node.id);
            orderedMatchIds.push(node.id);
            for (const anc of ancestors) {
                ancestorIds.add(anc);
            }
        }
        const nextAncestors = [...ancestors, node.id];
        for (const child of node.children) {
            visit(child, nextAncestors);
        }
    };

    visit(root, []);
    return { matchIds, ancestorIds, orderedMatchIds };
}

/** Return a new tree with the target node's text (and optional inline `[mm:ss]` timestamp) updated. */
export function updateMindMapNodeText(
    root: MindMapNode,
    targetId: string,
    newRawText: string,
): MindMapNode {
    const { text, timestampLabel, timestampSeconds } =
        extractNodeLabelAndTimestamp(newRawText);
    if (!text) return root;

    const visit = (node: MindMapNode): MindMapNode => {
        if (node.id === targetId) {
            return {
                ...node,
                text,
                timestampLabel:
                    timestampLabel !== null
                        ? timestampLabel
                        : node.timestampLabel,
                timestampSeconds:
                    timestampSeconds !== null
                        ? timestampSeconds
                        : node.timestampSeconds,
            };
        }
        return {
            ...node,
            children: node.children.map(visit),
        };
    };

    return assignIdsAndBranches(visit(root), "n-0", 0, 0);
}

/** Return a new tree with a new child appended to `parentId`. */
export function addMindMapChild(
    root: MindMapNode,
    parentId: string,
    newRawText: string,
): MindMapNode {
    const { text, timestampLabel, timestampSeconds } =
        extractNodeLabelAndTimestamp(newRawText);
    if (!text) return root;

    const visit = (node: MindMapNode): MindMapNode => {
        if (node.id === parentId) {
            return {
                ...node,
                children: [
                    ...node.children,
                    {
                        id: "n-new",
                        text,
                        depth: node.depth + 1,
                        branchIndex: node.branchIndex,
                        timestampLabel,
                        timestampSeconds,
                        children: [],
                    },
                ],
            };
        }
        return {
            ...node,
            children: node.children.map(visit),
        };
    };

    return assignIdsAndBranches(visit(root), "n-0", 0, 0);
}

/** Return a new tree with `targetId` removed (root cannot be deleted). */
export function deleteMindMapNode(
    root: MindMapNode,
    targetId: string,
): MindMapNode {
    if (root.id === targetId) return root;

    const visit = (node: MindMapNode): MindMapNode => ({
        ...node,
        children: node.children
            .filter((child) => child.id !== targetId)
            .map(visit),
    });

    return assignIdsAndBranches(visit(root), "n-0", 0, 0);
}
