import type { SemanticMatch } from "@/lib/search/transcript-chunks";

/** One Ask AI chat message as rendered by the tab. */
export interface AskMessage {
    id: string;
    role: "user" | "assistant";
    content: string;
    sources?: SemanticMatch[];
    provider?: string;
    model?: string;
    usedRag?: boolean;
    /** ISO timestamp, set when the message is created. */
    createdAt?: string;
}

/** A cited transcript excerpt in its persisted form (no UI-only fields). */
export interface AskSource {
    startSeconds: number | null;
    timestamp: string | null;
    speaker: string | null;
    text: string;
    score: number;
}

/** Shape stored (encrypted) in `recording_ask_conversations.messages`. */
export interface StoredAskMessage {
    id: string;
    role: "user" | "assistant";
    content: string;
    sources?: AskSource[];
    provider?: string;
    model?: string;
    usedRag?: boolean;
    createdAt?: string;
}

export const ASK_HISTORY_LIMITS = {
    /** Most recent messages kept per conversation. */
    maxMessages: 100,
    maxUserChars: 2_000,
    maxAssistantChars: 64_000,
    maxSources: 12,
    maxSourceChars: 1_000,
    maxIdChars: 64,
    maxProviderChars: 100,
    maxModelChars: 100,
    /** Combined content + excerpt characters kept per conversation, newest first. */
    maxTotalChars: 600_000,
} as const;

const ISO_TIMESTAMP_RE =
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;
const SAFE_ID_RE = /^[A-Za-z0-9_-]+$/;

function clip(value: unknown, max: number): string | null {
    if (typeof value !== "string") return null;
    const trimmed = value.trim();
    return trimmed ? trimmed.slice(0, max) : null;
}

function optionalClip(value: unknown, max: number): string | undefined {
    const clipped = clip(value, max);
    return clipped ?? undefined;
}

function nullableNumber(value: unknown): number | null {
    return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function sanitizeSource(raw: unknown): AskSource | null {
    if (!raw || typeof raw !== "object") return null;
    const obj = raw as Record<string, unknown>;
    const text = clip(obj.text, ASK_HISTORY_LIMITS.maxSourceChars);
    if (!text) return null;
    return {
        startSeconds: nullableNumber(obj.startSeconds),
        timestamp: optionalClip(obj.timestamp, 16) ?? null,
        speaker: optionalClip(obj.speaker, 80) ?? null,
        text,
        score: nullableNumber(obj.score) ?? 0,
    };
}

function messageSize(message: StoredAskMessage): number {
    return (
        message.content.length +
        (message.sources ?? []).reduce((sum, s) => sum + s.text.length, 0)
    );
}

/**
 * Validate and bound an untrusted message list before it is encrypted or
 * rendered. Drops malformed entries, clips every field, keeps only the most
 * recent messages and enforces a total size budget (newest first).
 */
export function sanitizeStoredAskMessages(raw: unknown): StoredAskMessage[] {
    if (!Array.isArray(raw)) return [];
    const sanitized: StoredAskMessage[] = [];
    for (const item of raw) {
        if (!item || typeof item !== "object") continue;
        const obj = item as Record<string, unknown>;
        if (obj.role !== "user" && obj.role !== "assistant") continue;
        const maxChars =
            obj.role === "user"
                ? ASK_HISTORY_LIMITS.maxUserChars
                : ASK_HISTORY_LIMITS.maxAssistantChars;
        const content = clip(obj.content, maxChars);
        if (!content) continue;

        const rawId = clip(obj.id, ASK_HISTORY_LIMITS.maxIdChars);
        const sources = Array.isArray(obj.sources)
            ? obj.sources
                  .map(sanitizeSource)
                  .filter((s): s is AskSource => s !== null)
                  .slice(0, ASK_HISTORY_LIMITS.maxSources)
            : undefined;
        const createdAt = clip(obj.createdAt, 40);
        const provider = optionalClip(
            obj.provider,
            ASK_HISTORY_LIMITS.maxProviderChars,
        );
        const model = optionalClip(obj.model, ASK_HISTORY_LIMITS.maxModelChars);

        sanitized.push({
            id:
                rawId && SAFE_ID_RE.test(rawId)
                    ? rawId
                    : `${obj.role}-${sanitized.length}`,
            role: obj.role,
            content,
            ...(sources && sources.length > 0 ? { sources } : {}),
            ...(provider ? { provider } : {}),
            ...(model ? { model } : {}),
            ...(typeof obj.usedRag === "boolean"
                ? { usedRag: obj.usedRag }
                : {}),
            ...(createdAt && ISO_TIMESTAMP_RE.test(createdAt)
                ? { createdAt }
                : {}),
        });
    }

    const recent = sanitized.slice(-ASK_HISTORY_LIMITS.maxMessages);
    const kept: StoredAskMessage[] = [];
    let total = 0;
    for (let i = recent.length - 1; i >= 0; i--) {
        const message = recent[i];
        total += messageSize(message);
        if (kept.length > 0 && total > ASK_HISTORY_LIMITS.maxTotalChars) break;
        kept.unshift(message);
    }
    return kept;
}

/** Flatten UI messages into the persisted shape. */
export function toStoredAskMessages(
    messages: AskMessage[],
): StoredAskMessage[] {
    return messages.map((message) => {
        const sources: AskSource[] | undefined =
            message.sources && message.sources.length > 0
                ? message.sources.map((match) => ({
                      startSeconds: match.chunk.startSeconds,
                      timestamp: match.chunk.timestamp,
                      speaker: match.chunk.speaker,
                      text: match.chunk.text,
                      score: match.score,
                  }))
                : undefined;
        return {
            id: message.id,
            role: message.role,
            content: message.content,
            ...(sources ? { sources } : {}),
            ...(message.provider ? { provider: message.provider } : {}),
            ...(message.model ? { model: message.model } : {}),
            ...(typeof message.usedRag === "boolean"
                ? { usedRag: message.usedRag }
                : {}),
            ...(message.createdAt ? { createdAt: message.createdAt } : {}),
        };
    });
}

/** Rebuild UI messages (with clickable excerpts) from the persisted shape. */
export function fromStoredAskMessages(
    stored: StoredAskMessage[],
    recordingId: string,
    recordingTitle: string,
): AskMessage[] {
    return stored.map((message, messageIndex) => ({
        id: message.id,
        role: message.role,
        content: message.content,
        ...(message.sources && message.sources.length > 0
            ? {
                  sources: message.sources.map((source, sourceIndex) => ({
                      chunk: {
                          id: `${recordingId}#${messageIndex}-${sourceIndex}`,
                          recordingId,
                          recordingTitle,
                          startSeconds: source.startSeconds,
                          timestamp: source.timestamp,
                          speaker: source.speaker,
                          text: source.text,
                      },
                      score: source.score,
                  })),
              }
            : {}),
        ...(message.provider ? { provider: message.provider } : {}),
        ...(message.model ? { model: message.model } : {}),
        ...(typeof message.usedRag === "boolean"
            ? { usedRag: message.usedRag }
            : {}),
        ...(message.createdAt ? { createdAt: message.createdAt } : {}),
    }));
}

export const ASK_EPHEMERAL_STORAGE_PREFIX = "riffado:ask-ephemeral:";

/** Whether this recording's chat was last left in ephemeral mode (client-only preference). */
export function readAskEphemeralPreference(recordingId: string): boolean {
    if (typeof window === "undefined") return false;
    try {
        return (
            window.localStorage.getItem(
                `${ASK_EPHEMERAL_STORAGE_PREFIX}${recordingId}`,
            ) === "1"
        );
    } catch {
        return false;
    }
}

export function writeAskEphemeralPreference(
    recordingId: string,
    ephemeral: boolean,
): void {
    if (typeof window === "undefined") return;
    try {
        const key = `${ASK_EPHEMERAL_STORAGE_PREFIX}${recordingId}`;
        if (ephemeral) {
            window.localStorage.setItem(key, "1");
        } else {
            window.localStorage.removeItem(key);
        }
    } catch {
        // Storage may be unavailable in restricted contexts.
    }
}
