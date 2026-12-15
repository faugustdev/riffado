import { translateMessage, type UiLocale } from "@/lib/i18n/messages";

export type SummaryStreamPhase =
    | "preparing"
    | "thinking"
    | "writing"
    | "saving";

export interface SummaryStreamDonePayload {
    id?: string;
    summary: string;
    keyPoints: string[];
    actionItems: string[];
    provider: string;
    model: string;
    promptId: string;
    title: string;
    promptFallback: boolean;
}

export type SummaryStreamEvent =
    | {
          type: "status";
          phase: SummaryStreamPhase;
          model?: string;
          provider?: string;
          reasoningChars?: number;
          outputChars?: number;
      }
    | {
          type: "delta";
          preview: string;
          outputChars: number;
      }
    | {
          type: "done";
          result: SummaryStreamDonePayload;
      }
    | {
          type: "error";
          code: string;
          message: string;
          statusCode?: number;
      };

export interface SummaryStreamProgress {
    phase: SummaryStreamPhase;
    preview: string;
    model?: string;
    provider?: string;
    reasoningChars: number;
    outputChars: number;
}

/** SSE comment line flushed periodically to prevent proxy/tunnel idle timeouts. */
export const SSE_HEARTBEAT = ": keep-alive\n\n";

/** Encode a single typed summary stream event in Server-Sent Events wire format. */
export function formatSseEvent(event: SummaryStreamEvent): string {
    return `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`;
}

/**
 * Strip completed or still-open `<think>...</think>` reasoning blocks and
 * incrementally extract readable Markdown from a partial JSON response
 * (`{"summary":"...`) so the UI renders clean live text instead of raw JSON.
 */
export function extractStreamingSummaryPreview(raw: string): string {
    if (!raw) return "";

    let cleaned = raw
        .replace(/<think>[\s\S]*?<\/think>/gi, "")
        .replace(/<think>[\s\S]*$/i, "")
        .trimStart();

    cleaned = cleaned.replace(/^```(?:json|markdown|md)?\s*/i, "");

    if (!cleaned) return "";

    if (cleaned.startsWith("{")) {
        const keyMatch = /"summary"\s*:\s*"/.exec(cleaned);
        if (!keyMatch) return "";

        let idx = keyMatch.index + keyMatch[0].length;
        let out = "";
        while (idx < cleaned.length) {
            const ch = cleaned[idx];
            if (ch === '"') {
                break;
            }
            if (ch === "\\") {
                if (idx + 1 >= cleaned.length) break;
                const next = cleaned[idx + 1];
                if (next === "n") {
                    out += "\n";
                    idx += 2;
                } else if (next === "r") {
                    idx += 2;
                } else if (next === "t") {
                    out += "\t";
                    idx += 2;
                } else if (next === '"' || next === "\\" || next === "/") {
                    out += next;
                    idx += 2;
                } else if (next === "u" && idx + 5 < cleaned.length) {
                    const hex = cleaned.slice(idx + 2, idx + 6);
                    if (/^[0-9a-fA-F]{4}$/.test(hex)) {
                        out += String.fromCharCode(Number.parseInt(hex, 16));
                        idx += 6;
                    } else {
                        break;
                    }
                } else {
                    break;
                }
            } else {
                out += ch;
                idx += 1;
            }
        }
        return out;
    }

    return cleaned.replace(/\s*```$/i, "");
}

/**
 * Consume a `text/event-stream` response from `POST /api/recordings/[id]/summary`,
 * invoking `onEvent` for every parsed `SummaryStreamEvent` and ignoring SSE
 * heartbeat comments.
 */
export async function readSummarySseStream(
    response: Response,
    onEvent: (event: SummaryStreamEvent) => void,
): Promise<void> {
    if (!response.body) {
        throw new Error("Streaming response had no body");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    const flushFrame = (rawFrame: string) => {
        const lines = rawFrame.split(/\r?\n/);
        const dataLines: string[] = [];
        for (const line of lines) {
            if (!line || line.startsWith(":")) continue;
            if (line.startsWith("data:")) {
                dataLines.push(line.slice(5).trimStart());
            }
        }
        if (dataLines.length === 0) return;
        const payload = dataLines.join("\n");
        try {
            const parsed = JSON.parse(payload) as SummaryStreamEvent;
            if (parsed && typeof parsed.type === "string") {
                onEvent(parsed);
            }
        } catch {
            // Ignore malformed partial frame
        }
    };

    try {
        while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });

            const frames = buffer.split(/\r?\n\r?\n/);
            buffer = frames.pop() ?? "";
            for (const frame of frames) {
                flushFrame(frame);
            }
        }
        buffer += decoder.decode();
        if (buffer.trim()) {
            flushFrame(buffer);
        }
    } finally {
        reader.releaseLock();
    }
}

/** Format a concise human-readable status message for the current streaming phase. */
export function formatStreamStatusLabel(
    progress: SummaryStreamProgress | null,
    kind: "summary" | "mindmap",
    locale: UiLocale = "en",
): string {
    if (!progress) {
        return translateMessage(
            locale,
            kind === "mindmap" ? "mindmap.generating" : "overview.summarizing",
        );
    }
    const modelTag = progress.model
        ? locale === "es"
            ? ` con ${progress.model}`
            : ` with ${progress.model}`
        : "";
    if (progress.phase === "preparing") {
        return translateMessage(
            locale,
            kind === "mindmap"
                ? "mindmap.streamPreparing"
                : "overview.streamPreparing",
            { model: modelTag },
        );
    }
    if (progress.phase === "thinking") {
        const detail =
            progress.reasoningChars > 0
                ? ` (${progress.reasoningChars.toLocaleString()} chars)`
                : "";
        return translateMessage(locale, "overview.streamReasoning", {
            model: modelTag,
            detail,
        });
    }
    if (progress.phase === "saving") {
        return translateMessage(
            locale,
            kind === "mindmap"
                ? "mindmap.streamSaving"
                : "overview.streamSaving",
        );
    }
    return translateMessage(
        locale,
        kind === "mindmap" ? "mindmap.streamWriting" : "overview.streamWriting",
        { model: modelTag },
    );
}
