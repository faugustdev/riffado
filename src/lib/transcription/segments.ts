import { z } from "zod";

export interface TranscriptSegment {
    speaker?: string | null;
    start: number;
    end: number;
    text: string;
}

export type SpeakerNameMap = Record<string, string>;

export const transcriptSegmentSchema = z.object({
    speaker: z.string().trim().max(120).nullish(),
    start: z.number().finite().min(0),
    end: z.number().finite().min(0),
    text: z.string().trim().min(1).max(20_000),
});

export const speakerNameMapSchema = z.record(
    z.string().trim().min(1).max(120),
    z.string().trim().max(80),
);

/** Normalize raw segment items into validated, non-empty TranscriptSegments. */
export function normalizeSegments(raw: unknown): TranscriptSegment[] {
    if (!Array.isArray(raw)) return [];
    const out: TranscriptSegment[] = [];
    for (const item of raw) {
        if (!item || typeof item !== "object") continue;
        const candidate = item as Record<string, unknown>;
        const text =
            typeof candidate.text === "string" ? candidate.text.trim() : "";
        if (!text) continue;
        const start =
            typeof candidate.start === "number" &&
            Number.isFinite(candidate.start) &&
            candidate.start >= 0
                ? candidate.start
                : 0;
        const rawEnd =
            typeof candidate.end === "number" && Number.isFinite(candidate.end)
                ? candidate.end
                : start;
        const end = rawEnd < start ? start : rawEnd;
        const speaker =
            typeof candidate.speaker === "string" && candidate.speaker.trim()
                ? candidate.speaker.trim()
                : null;
        out.push({
            ...(speaker ? { speaker } : {}),
            start,
            end,
            text,
        });
    }
    return out;
}

/** Format seconds into `mm:ss` or `hh:mm:ss`. */
export function formatSegmentTimestamp(seconds: number): string {
    const whole = Math.max(0, Math.floor(seconds));
    const hours = Math.floor(whole / 3600);
    const minutes = Math.floor((whole % 3600) / 60);
    const secs = whole % 60;
    const m = String(minutes).padStart(2, "0");
    const s = String(secs).padStart(2, "0");
    return hours > 0
        ? `${String(hours).padStart(2, "0")}:${m}:${s}`
        : `${m}:${s}`;
}

/** Turn raw diarization ids (SPEAKER_00, speaker_1, etc.) into readable defaults. */
export function defaultSpeakerLabel(rawSpeaker: string): string {
    const trimmed = rawSpeaker.trim();
    const zeroBased = trimmed.match(/^speaker[_\s-]*(\d+)$/i);
    if (zeroBased) {
        const rawNum = zeroBased[1];
        const parsed = Number(rawNum);
        if (rawNum.startsWith("0") || trimmed.includes("_")) {
            return `Speaker ${parsed + 1}`;
        }
        return `Speaker ${parsed}`;
    }
    return trimmed;
}

/** Resolve the user's custom name for a speaker, falling back to a readable label. */
export function resolveSpeakerDisplayName(
    rawSpeaker: string | null | undefined,
    speakerNames?: SpeakerNameMap | null,
): string | null {
    if (!rawSpeaker || !rawSpeaker.trim()) return null;
    const key = rawSpeaker.trim();
    const custom = speakerNames?.[key]?.trim();
    if (custom) return custom;
    return defaultSpeakerLabel(key);
}

/** Merge consecutive short segments by the same speaker into readable turns. */
export function groupSegmentsIntoTurns(
    segments: readonly TranscriptSegment[],
    maxTurnSeconds = 45,
): TranscriptSegment[] {
    const turns: TranscriptSegment[] = [];
    for (const seg of segments) {
        const text = seg.text.trim();
        if (!text) continue;
        const speaker = seg.speaker?.trim() || null;
        const prev = turns.at(-1);
        const sameSpeaker = (prev?.speaker ?? null) === speaker;
        const combinedDuration = prev ? seg.end - prev.start : Infinity;
        const gap = prev ? seg.start - prev.end : Infinity;
        if (
            prev &&
            sameSpeaker &&
            combinedDuration <= maxTurnSeconds &&
            gap <= 3
        ) {
            prev.end = Math.max(prev.end, seg.end);
            prev.text = `${prev.text} ${text}`;
        } else {
            turns.push({
                ...(speaker ? { speaker } : {}),
                start: seg.start,
                end: Math.max(seg.start, seg.end),
                text,
            });
        }
    }
    return turns;
}

/** Render structured segments as readable timestamped plain text (for export/copy). */
export function formatSegmentsAsText(
    segments: readonly TranscriptSegment[],
    speakerNames?: SpeakerNameMap | null,
): string {
    const turns = groupSegmentsIntoTurns(segments);
    return turns
        .map((turn) => {
            const stamp = `[${formatSegmentTimestamp(turn.start)}]`;
            const speaker = resolveSpeakerDisplayName(
                turn.speaker,
                speakerNames,
            );
            return speaker
                ? `${stamp} ${speaker}\n${turn.text}`
                : `${stamp} ${turn.text}`;
        })
        .join("\n\n");
}
