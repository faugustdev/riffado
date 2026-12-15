"use client";

import type { JSX, ReactNode } from "react";
import { useI18n } from "@/components/i18n-provider";
import { isValidPlaudApiUrl } from "@/lib/plaud/servers";

type Translate = ReturnType<typeof useI18n>["t"];

function isSafeImageSrc(src: string): boolean {
    if (isValidPlaudApiUrl(src)) return true;
    if (!src.startsWith("/api/plaud-assets/")) return false;

    const base = "https://riffado.invalid";
    const normalized = new URL(src, base);
    return (
        normalized.origin === base &&
        normalized.pathname.startsWith("/api/plaud-assets/")
    );
}

function parseTimestampToSeconds(stamp: string): number {
    return stamp
        .split(":")
        .reduce((total, part) => total * 60 + Number(part), 0);
}

// Inline markdown: bold, italic, inline code, strikethrough, links, and clickable timestamps.
function renderInline(
    text: string,
    keyPrefix: string,
    t: Translate,
    onPlayFrom?: (seconds: number) => void,
): ReactNode[] {
    const nodes: ReactNode[] = [];
    // Ordered so the first match at a position wins (markdown links before [mm:ss] timestamps).
    const pattern =
        /(\*\*([^*]+)\*\*)|(~~([^~]+)~~)|(`([^`]+)`)|(\*([^*]+)\*)|(_([^_]+)_)|(\[([^\]]+)\]\(([^)]+)\))|(\[(\d{1,2}(?::\d{2}){1,2})\])/g;
    let last = 0;
    let m: RegExpExecArray | null;
    let i = 0;
    // biome-ignore lint/suspicious/noAssignInExpressions: standard regex loop
    while ((m = pattern.exec(text)) !== null) {
        if (m.index > last) nodes.push(text.slice(last, m.index));
        const k = `${keyPrefix}-i${i++}`;
        if (m[1]) nodes.push(<strong key={k}>{m[2]}</strong>);
        else if (m[3])
            nodes.push(
                <del key={k} className="opacity-70">
                    {m[4]}
                </del>,
            );
        else if (m[5])
            nodes.push(
                <code
                    key={k}
                    className="rounded bg-black/20 px-1 py-0.5 font-mono text-[0.85em]"
                >
                    {m[6]}
                </code>,
            );
        else if (m[7]) nodes.push(<em key={k}>{m[8]}</em>);
        else if (m[9]) nodes.push(<em key={k}>{m[10]}</em>);
        else if (m[11]) {
            const href = m[13];
            // Same-origin paths and https only. A leading "//" (or "/\") is
            // protocol-relative and resolves to an EXTERNAL host, so it must not
            // pass the "/" check.
            const safe =
                href.startsWith("https://") ||
                (href.startsWith("/") &&
                    !href.startsWith("//") &&
                    !href.startsWith("/\\"));
            nodes.push(
                safe ? (
                    <a
                        key={k}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-strong underline underline-offset-2"
                    >
                        {m[12]}
                    </a>
                ) : (
                    m[12]
                ),
            );
        } else if (m[14]) {
            const stamp = m[15];
            if (onPlayFrom) {
                const seconds = parseTimestampToSeconds(stamp);
                nodes.push(
                    <button
                        key={k}
                        type="button"
                        onClick={() => onPlayFrom(seconds)}
                        aria-label={t("transcript.playFromAria", {
                            time: stamp,
                        })}
                        className="inline-flex items-center rounded-[var(--radius-small)] bg-accent/70 px-1.5 py-0.5 align-baseline font-mono text-[0.82em] font-medium tabular-nums text-strong transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                    >
                        {stamp}
                    </button>,
                );
            } else {
                nodes.push(m[14]);
            }
        }
        last = pattern.lastIndex;
    }
    if (last < text.length) nodes.push(text.slice(last));
    return nodes;
}

const HR_RE = /^\s*([-*_])\1{2,}\s*$/; // ---, ***, ___ (3+)
const IMG_RE = /^!\[([^\]]*)\]\(([^)]+)\)\s*$/;
const HEADING_RE = /^(#{1,6})\s+(.*)$/;
const BULLET_RE = /^\s*[-*]\s+(.*)$/;
const CHECK_RE = /^\s*[-*]\s+\[([ xX])\]\s+(.*)$/;
const ORDERED_RE = /^\s*(\d+)[.)]\s+(.*)$/;
const QUOTE_RE = /^\s*>\s?(.*)$/;
const TABLE_SEP_CELL_RE = /^:?-{3,}:?$/;

type TableAlignment = "left" | "center" | "right";

function splitTableRow(line: string): string[] {
    let trimmed = line.trim();
    if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
    if (trimmed.endsWith("|")) trimmed = trimmed.slice(0, -1);
    const cells: string[] = [];
    let current = "";
    for (let idx = 0; idx < trimmed.length; idx++) {
        if (trimmed[idx] === "\\" && trimmed[idx + 1] === "|") {
            current += "|";
            idx++;
        } else if (trimmed[idx] === "|") {
            cells.push(current.trim());
            current = "";
        } else {
            current += trimmed[idx];
        }
    }
    cells.push(current.trim());
    return cells;
}

function parseTableSeparator(line: string): TableAlignment[] | null {
    if (!line.includes("|")) return null;
    const cells = splitTableRow(line);
    if (cells.length === 0) return null;
    const alignments: TableAlignment[] = [];
    for (const cell of cells) {
        if (!TABLE_SEP_CELL_RE.test(cell)) return null;
        const left = cell.startsWith(":");
        const right = cell.endsWith(":");
        if (left && right) alignments.push("center");
        else if (right) alignments.push("right");
        else alignments.push("left");
    }
    return alignments;
}

function alignClass(alignment: TableAlignment | undefined): string {
    if (alignment === "center") return "text-center";
    if (alignment === "right") return "text-right";
    return "text-left";
}

/**
 * Render the markdown subset emitted in summaries and rich notes: headings,
 * bold, italic, strikethrough, inline code, bullet/ordered/checkbox lists,
 * blockquotes, horizontal rules, GFM tables, links, images, and optional
 * clickable `[mm:ss]` audio timestamps.
 *
 * Output is built from React elements, never `dangerouslySetInnerHTML`, so
 * every text run is auto-escaped. Image sources are restricted to
 * same-origin asset routes and `https:`, and link hrefs to `https:` and
 * same-origin paths, so summary content cannot introduce a `data:` or
 * `javascript:` URL. Anything unrecognised falls through as plain text.
 */
export function RichMarkdown({
    content,
    className,
    onPlayFrom,
}: {
    content: string;
    className?: string;
    onPlayFrom?: (seconds: number) => void;
}): JSX.Element {
    const { t } = useI18n();
    const lines = content.replace(/\r\n/g, "\n").split("\n");
    const blocks: ReactNode[] = [];
    let para: string[] = [];
    let list: {
        ordered: boolean;
        start?: number;
        items: { text: string; check?: boolean }[];
    } | null = null;
    let quote: string[] = [];
    let b = 0;

    const flushPara = () => {
        if (para.length) {
            const key = `p${b++}`;
            blocks.push(
                <p
                    key={key}
                    className="my-2 leading-relaxed first:mt-0 last:mb-0"
                >
                    {renderInline(para.join(" "), key, t, onPlayFrom)}
                </p>,
            );
            para = [];
        }
    };
    const flushList = () => {
        if (list) {
            const key = `l${b++}`;
            const ordered = list.ordered;
            const items = list.items.map((it, idx) => {
                // An ordered list keeps its native list-decimal marker, so it must NOT
                // become a flex row and must not get a bullet injected - either would
                // suppress the number. Only unordered rows use the flex + marker layout.
                const marker =
                    it.check !== undefined ? (
                        <input
                            type="checkbox"
                            checked={it.check}
                            readOnly
                            className="mt-1.5 shrink-0 accent-ink"
                        />
                    ) : ordered ? null : (
                        <span className="mt-[0.5lh] size-1.5 shrink-0 -translate-y-1/2 rounded-full bg-muted-foreground" />
                    );
                return (
                    <li
                        // biome-ignore lint/suspicious/noArrayIndexKey: parsed output is rebuilt from scratch on every render and never reordered
                        key={`${key}-${idx}`}
                        className={
                            marker
                                ? "leading-relaxed flex gap-2 items-start"
                                : "leading-relaxed"
                        }
                    >
                        {marker}
                        {marker ? (
                            <span>
                                {renderInline(
                                    it.text,
                                    `${key}-${idx}`,
                                    t,
                                    onPlayFrom,
                                )}
                            </span>
                        ) : (
                            renderInline(
                                it.text,
                                `${key}-${idx}`,
                                t,
                                onPlayFrom,
                            )
                        )}
                    </li>
                );
            });
            blocks.push(
                ordered ? (
                    <ol
                        key={key}
                        start={list.start}
                        className="my-2 space-y-1 list-decimal pl-5"
                    >
                        {items}
                    </ol>
                ) : (
                    <ul key={key} className="my-2 space-y-1">
                        {items}
                    </ul>
                ),
            );
            list = null;
        }
    };
    const flushQuote = () => {
        if (quote.length) {
            const key = `q${b++}`;
            blocks.push(
                <blockquote
                    key={key}
                    className="my-2 border-l-2 border-border pl-3 italic text-muted-foreground"
                >
                    {renderInline(quote.join(" "), key, t, onPlayFrom)}
                </blockquote>,
            );
            quote = [];
        }
    };
    const flushAll = () => {
        flushPara();
        flushList();
        flushQuote();
    };

    for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
        const line = lines[lineIdx].trimEnd();
        if (!line.trim()) {
            flushAll();
            continue;
        }

        // GFM Markdown table: header row + separator row (+ 0 or more body rows).
        if (line.includes("|") && lineIdx + 1 < lines.length) {
            const alignments = parseTableSeparator(
                lines[lineIdx + 1].trimEnd(),
            );
            if (alignments) {
                const headers = splitTableRow(line);
                if (headers.length === alignments.length) {
                    flushAll();
                    const rows: string[][] = [];
                    lineIdx += 2;
                    while (lineIdx < lines.length) {
                        const rowLine = lines[lineIdx].trimEnd();
                        if (!rowLine.trim() || !rowLine.includes("|")) {
                            lineIdx -= 1;
                            break;
                        }
                        rows.push(splitTableRow(rowLine));
                        lineIdx += 1;
                    }
                    const key = `t${b++}`;
                    blocks.push(
                        <div
                            key={key}
                            className="my-3 overflow-x-auto rounded-[var(--radius-control)] border border-border"
                        >
                            <table className="w-full border-collapse text-small">
                                <thead className="bg-surface/80">
                                    <tr>
                                        {headers.map((header, colIdx) => (
                                            <th
                                                // biome-ignore lint/suspicious/noArrayIndexKey: static table column header
                                                key={`${key}-h-${colIdx}`}
                                                className={`border-b border-border px-3 py-2 font-semibold text-strong ${alignClass(alignments[colIdx])}`}
                                            >
                                                {renderInline(
                                                    header,
                                                    `${key}-h-${colIdx}`,
                                                    t,
                                                    onPlayFrom,
                                                )}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((cells, rowIdx) => (
                                        <tr
                                            // biome-ignore lint/suspicious/noArrayIndexKey: parsed table row
                                            key={`${key}-r-${rowIdx}`}
                                            className="border-b border-border/70 last:border-b-0"
                                        >
                                            {headers.map((_, colIdx) => (
                                                <td
                                                    // biome-ignore lint/suspicious/noArrayIndexKey: parsed table cell
                                                    key={`${key}-r-${rowIdx}-c-${colIdx}`}
                                                    className={`px-3 py-2 align-top text-foreground ${alignClass(alignments[colIdx])}`}
                                                >
                                                    {renderInline(
                                                        cells[colIdx] ?? "",
                                                        `${key}-r-${rowIdx}-c-${colIdx}`,
                                                        t,
                                                        onPlayFrom,
                                                    )}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>,
                    );
                    continue;
                }
            }
        }

        const img = line.match(IMG_RE);
        if (img) {
            flushAll();
            if (isSafeImageSrc(img[2])) {
                blocks.push(
                    // biome-ignore lint/performance/noImgElement: remote object-storage asset behind an auth-gated route, not a bundled static asset next/image can optimize
                    <img
                        key={`img${b++}`}
                        src={img[2]}
                        alt={img[1] || t("player.richContent.imageAlt")}
                        className="my-3 max-w-full rounded-lg border border-border"
                        loading="lazy"
                    />,
                );
            } else {
                blocks.push(
                    <p key={`p${b++}`} className="leading-relaxed my-2">
                        {line}
                    </p>,
                );
            }
            continue;
        }

        if (HR_RE.test(line)) {
            flushAll();
            blocks.push(<hr key={`hr${b++}`} className="my-4 border-border" />);
            continue;
        }

        const h = line.match(HEADING_RE);
        if (h) {
            flushAll();
            const level = Math.min(h[1].length, 6);
            const key = `h${b++}`;
            const inner = renderInline(h[2], key, t, onPlayFrom);
            const cls: Record<number, string> = {
                1: "text-xl font-bold mt-4 mb-2",
                2: "text-lg font-semibold mt-4 mb-2",
                3: "text-base font-semibold mt-3 mb-1",
                4: "text-sm font-semibold mt-2 mb-1",
                5: "text-sm font-medium mt-2 mb-1",
                6: "text-xs font-medium uppercase tracking-wide mt-2 mb-1",
            };
            const c = cls[level];
            blocks.push(
                level === 1 ? (
                    <h1 key={key} className={c}>
                        {inner}
                    </h1>
                ) : level === 2 ? (
                    <h2 key={key} className={c}>
                        {inner}
                    </h2>
                ) : level === 3 ? (
                    <h3 key={key} className={c}>
                        {inner}
                    </h3>
                ) : level === 4 ? (
                    <h4 key={key} className={c}>
                        {inner}
                    </h4>
                ) : level === 5 ? (
                    <h5 key={key} className={c}>
                        {inner}
                    </h5>
                ) : (
                    <h6 key={key} className={c}>
                        {inner}
                    </h6>
                ),
            );
            continue;
        }

        const q = line.match(QUOTE_RE);
        if (q) {
            flushPara();
            flushList();
            quote.push(q[1]);
            continue;
        }
        flushQuote();

        const chk = line.match(CHECK_RE);
        if (chk) {
            flushPara();
            if (!list || list.ordered) {
                flushList();
                list = { ordered: false, items: [] };
            }
            list.items.push({
                text: chk[2],
                check: chk[1].toLowerCase() === "x",
            });
            continue;
        }
        const bul = line.match(BULLET_RE);
        if (bul) {
            flushPara();
            if (!list || list.ordered) {
                flushList();
                list = { ordered: false, items: [] };
            }
            list.items.push({ text: bul[1] });
            continue;
        }
        const ord = line.match(ORDERED_RE);
        if (ord) {
            flushPara();
            if (!list || !list.ordered) {
                flushList();
                list = {
                    ordered: true,
                    start: Number.parseInt(ord[1], 10),
                    items: [],
                };
            }
            list.items.push({ text: ord[2] });
            continue;
        }

        flushList();
        para.push(line.trim());
    }
    flushAll();

    return <div className={className}>{blocks}</div>;
}

// Only the diarization label formats this app actually emits — `SPEAKER_00`
// (WhisperX), `Speaker 1` (Plaud), and the `UNKNOWN` fallback. A generic
// `Capitalized:` pattern would misread an ordinary transcript line such as
// `Question: ...` or `Action item: ...` as a speaker turn and wrongly switch a
// non-diarized transcript out of its plain-text fallback.
const SPEAKER_RE = /^(SPEAKER_\w+|Speaker\s+\w+|UNKNOWN):\s*(.*)$/;
const TIMESTAMPED_SPEAKER_RE =
    /^\[(\d{2}(?::\d{2}){1,2})\]\s+(Speaker\s+\w+)(\s+·\s+Part\s+\d+)?$/;

const SPEAKER_COLORS = [
    "text-accent-cyan",
    "text-emerald-400",
    "text-amber-400",
    "text-violet-400",
    "text-rose-400",
    "text-sky-400",
];

/**
 * Render a diarized transcript as one block per speaker turn, colouring
 * each speaker label consistently in order of first appearance.
 *
 * Plaud transcripts arrive as `SPEAKER_00: ...` / `Speaker 1: ...` lines.
 * OpenAI diarization uses a timestamped speaker header followed by its text.
 * Continuation lines are appended to the preceding turn. When no line carries
 * a label at all, the whole text keeps the previous pre-wrapped rendering.
 */
export function SpeakerTranscript({
    text,
    className,
}: {
    text: string;
    className?: string;
}): JSX.Element {
    const lines = text
        .replace(/\r\n/g, "\n")
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);

    const turns: {
        speaker: string | null;
        label: string | null;
        text: string;
    }[] = [];
    for (const line of lines) {
        const labeled = line.match(SPEAKER_RE);
        const timestamped = line.match(TIMESTAMPED_SPEAKER_RE);
        if (labeled) {
            turns.push({
                speaker: labeled[1],
                label: `${labeled[1]}:`,
                text: labeled[2],
            });
        } else if (timestamped) {
            const part = timestamped[3] ?? "";
            turns.push({
                speaker: `${timestamped[2]}${part}`,
                label: `[${timestamped[1]}] ${timestamped[2]}${part}`,
                text: "",
            });
        } else if (turns.length) {
            turns[turns.length - 1].text += ` ${line}`;
        } else {
            turns.push({ speaker: null, label: null, text: line });
        }
    }

    const hasSpeakers = turns.some((t) => t.speaker !== null);
    if (!hasSpeakers) {
        return (
            <p
                className={`whitespace-pre-wrap leading-relaxed ${className ?? ""}`}
            >
                {text}
            </p>
        );
    }

    const order: string[] = [];
    const colorFor = (speaker: string) => {
        let idx = order.indexOf(speaker);
        if (idx === -1) {
            order.push(speaker);
            idx = order.length - 1;
        }
        return SPEAKER_COLORS[idx % SPEAKER_COLORS.length];
    };

    return (
        <div className={`space-y-3 ${className ?? ""}`}>
            {turns.map((t, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: turns are reparsed from the transcript on every render and never reordered
                <div key={`turn-${i}`} className="leading-relaxed">
                    {t.speaker && (
                        <span
                            className={`font-semibold ${colorFor(t.speaker)} mr-2`}
                        >
                            {t.label}
                        </span>
                    )}
                    <span>{t.text}</span>
                </div>
            ))}
        </div>
    );
}
