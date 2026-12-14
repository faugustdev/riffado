import {
    formatSegmentTimestamp,
    resolveSpeakerDisplayName,
    type SpeakerNameMap,
    type TranscriptSegment,
} from "@/lib/transcription/segments";

export interface TranscriptChunk {
    id: string;
    recordingId: string;
    recordingTitle: string;
    startSeconds: number | null;
    timestamp: string | null;
    speaker: string | null;
    text: string;
}

export interface SemanticMatch {
    chunk: TranscriptChunk;
    score: number;
}

const LINE_TIMESTAMP_RE = /^\[(\d{1,2}(?::\d{2}){1,2})\]\s*(.*)$/;
const LINE_SPEAKER_RE = /^(SPEAKER_\w+|Speaker\s+\w+|UNKNOWN):\s*(.*)$/;

function parseStampSeconds(stamp: string): number {
    return stamp
        .split(":")
        .reduce((total, part) => total * 60 + Number(part), 0);
}

function foldAccents(value: string): string {
    return value
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

function tokenize(value: string): string[] {
    return foldAccents(value)
        .split(/[^a-z0-9]+/i)
        .filter((token) => token.length >= 3);
}

/**
 * Split a recording's transcript (preferring timestamped `segments` when present)
 * into overlapping semantic passages suitable for local embeddings and RAG.
 */
export function chunkTranscriptForRag(input: {
    recordingId: string;
    recordingTitle: string;
    text: string;
    segments?: TranscriptSegment[] | null;
    speakerNames?: SpeakerNameMap | null;
    maxChars?: number;
}): TranscriptChunk[] {
    const {
        recordingId,
        recordingTitle,
        text,
        segments,
        speakerNames,
        maxChars = 680,
    } = input;

    const chunks: TranscriptChunk[] = [];

    if (segments && segments.length > 0) {
        let bufferText = "";
        let bufferStart: number | null = null;
        let bufferSpeaker: string | null = null;

        const flush = () => {
            const clean = bufferText.trim();
            if (!clean) return;
            const timestamp =
                bufferStart !== null
                    ? formatSegmentTimestamp(bufferStart)
                    : null;
            chunks.push({
                id: `${recordingId}#${chunks.length}`,
                recordingId,
                recordingTitle,
                startSeconds: bufferStart,
                timestamp,
                speaker: bufferSpeaker,
                text: clean,
            });
            bufferText = "";
            bufferStart = null;
            bufferSpeaker = null;
        };

        for (const seg of segments) {
            const segText = seg.text.trim();
            if (!segText) continue;
            const speaker = resolveSpeakerDisplayName(
                seg.speaker,
                speakerNames,
            );
            const prefix = speaker ? `${speaker}: ` : "";
            const piece = `${prefix}${segText}`;

            if (bufferText && bufferText.length + piece.length + 1 > maxChars) {
                flush();
            }

            if (bufferStart === null) {
                bufferStart = Math.max(0, seg.start);
                bufferSpeaker = speaker;
            }
            bufferText = bufferText ? `${bufferText} ${piece}` : piece;
        }
        flush();
        return chunks;
    }

    const lines = text
        .replace(/\r\n/g, "\n")
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);

    let bufferText = "";
    let bufferStart: number | null = null;
    let bufferStamp: string | null = null;
    let bufferSpeaker: string | null = null;

    const flushPlain = () => {
        const clean = bufferText.trim();
        if (!clean) return;
        chunks.push({
            id: `${recordingId}#${chunks.length}`,
            recordingId,
            recordingTitle,
            startSeconds: bufferStart,
            timestamp: bufferStamp,
            speaker: bufferSpeaker,
            text: clean,
        });
        bufferText = "";
        bufferStart = null;
        bufferStamp = null;
        bufferSpeaker = null;
    };

    for (const line of lines) {
        const stamped = line.match(LINE_TIMESTAMP_RE);
        const rawStamp = stamped ? stamped[1] : null;
        const body = stamped ? stamped[2] : line;
        const labeled = body.match(LINE_SPEAKER_RE);
        const speaker = labeled
            ? resolveSpeakerDisplayName(labeled[1], speakerNames)
            : null;
        const content = labeled ? labeled[2] : body;

        if (!content) continue;
        const piece = speaker ? `${speaker}: ${content}` : content;

        // If a single paragraph is very long, split by sentences into bounded chunks.
        if (piece.length > maxChars) {
            flushPlain();
            const sentences = piece.match(/[^.!?]+[.!?]*\s*/g) ?? [piece];
            let sub = "";
            for (const sentence of sentences) {
                if (sub && sub.length + sentence.length > maxChars) {
                    chunks.push({
                        id: `${recordingId}#${chunks.length}`,
                        recordingId,
                        recordingTitle,
                        startSeconds: rawStamp
                            ? parseStampSeconds(rawStamp)
                            : null,
                        timestamp: rawStamp,
                        speaker,
                        text: sub.trim(),
                    });
                    sub = "";
                }
                sub += sentence;
            }
            if (sub.trim()) {
                chunks.push({
                    id: `${recordingId}#${chunks.length}`,
                    recordingId,
                    recordingTitle,
                    startSeconds: rawStamp ? parseStampSeconds(rawStamp) : null,
                    timestamp: rawStamp,
                    speaker,
                    text: sub.trim(),
                });
            }
            continue;
        }

        if (bufferText && bufferText.length + piece.length + 1 > maxChars) {
            flushPlain();
        }
        if (!bufferText) {
            bufferStamp = rawStamp;
            bufferStart = rawStamp ? parseStampSeconds(rawStamp) : null;
            bufferSpeaker = speaker;
        }
        bufferText = bufferText ? `${bufferText} ${piece}` : piece;
    }
    flushPlain();
    return chunks;
}

/** Cosine similarity between two equal-length float vectors. */
export function vectorCosineSimilarity(
    a: Float32Array,
    b: Float32Array,
): number {
    const len = Math.min(a.length, b.length);
    let dot = 0;
    let na = 0;
    let nb = 0;
    for (let i = 0; i < len; i++) {
        const x = a[i];
        const y = b[i];
        dot += x * y;
        na += x * x;
        nb += y * y;
    }
    const denom = Math.sqrt(na) * Math.sqrt(nb);
    return denom === 0 ? 0 : dot / denom;
}

/**
 * Rank indexed chunks by dense cosine similarity with a small accent-folded
 * lexical tie-breaker boost for exact domain terminology.
 */
export function rankSemanticMatches(
    queryVector: Float32Array,
    items: ReadonlyArray<{ chunk: TranscriptChunk; vector: Float32Array }>,
    options: {
        queryText?: string;
        topK?: number;
        minScore?: number;
    } = {},
): SemanticMatch[] {
    const { queryText = "", topK = 8, minScore = 0.12 } = options;
    const queryTokens = tokenize(queryText);

    const scored: SemanticMatch[] = [];
    for (const item of items) {
        const dense = vectorCosineSimilarity(queryVector, item.vector);
        let lexicalBonus = 0;
        if (queryTokens.length > 0) {
            const haystack = foldAccents(
                `${item.chunk.recordingTitle} ${item.chunk.text}`,
            );
            let hits = 0;
            for (const token of queryTokens) {
                if (haystack.includes(token)) hits += 1;
            }
            lexicalBonus = (hits / queryTokens.length) * 0.08;
        }
        const score = Math.min(1, dense + lexicalBonus);
        if (score >= minScore) {
            scored.push({ chunk: item.chunk, score });
        }
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, topK);
}
