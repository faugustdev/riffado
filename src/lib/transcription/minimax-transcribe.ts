import { fetchTranscription } from "@/lib/transcription/fetch";
import { splitAudioSegments } from "@/lib/transcription/ffmpeg";

const DEFAULT_MINIMAX_BASE_URL = "https://api.minimax.io/v1";
const DEFAULT_MINIMAX_SEGMENT_SECONDS = 420;
const DEFAULT_MINIMAX_BITRATE_KBPS = 32;
const RETRY_DELAY_MS = 1500;

export interface MiniMaxTranscribeSegment {
    start: number;
    end: number;
    text: string;
    speaker?: string;
}

export interface MiniMaxTranscribeArgs {
    apiKey: string;
    model: string;
    audioBuffer: Buffer;
    filename: string;
    baseUrl?: string | null;
    language?: string;
    maxChunkSeconds?: number;
    bitrateKbps?: number;
    timeoutMs: number;
}

export interface MiniMaxTranscribeResult {
    text: string;
    detectedLanguage: string | null;
    segments: MiniMaxTranscribeSegment[];
}

interface MiniMaxApiError extends Error {
    status?: number;
}

interface MiniMaxRawResponse {
    text?: unknown;
    duration?: unknown;
    language?: unknown;
    segments?: Array<{
        start?: unknown;
        end?: unknown;
        text?: unknown;
        speaker?: unknown;
    }>;
    error?: { message?: unknown };
    base_resp?: { status_code?: unknown; status_msg?: unknown };
}

/** Resolve the MiniMax speech-to-text endpoint from a configured base URL. */
export function resolveMiniMaxAsrUrl(baseUrl?: string | null): string {
    const trimmed = baseUrl?.trim().replace(/\/+$/, "");
    if (!trimmed) {
        return `${DEFAULT_MINIMAX_BASE_URL}/speech_to_text`;
    }
    if (trimmed.endsWith("/speech_to_text")) {
        return trimmed;
    }
    try {
        const parsed = new URL(trimmed);
        if (parsed.pathname === "" || parsed.pathname === "/") {
            return `${trimmed}/v1/speech_to_text`;
        }
    } catch {
        return `${trimmed}/speech_to_text`;
    }
    return `${trimmed}/speech_to_text`;
}

function buildMp3File(
    buffer: Buffer,
    filename: string,
    index: number,
    count: number,
): File {
    const stem = filename.replace(/\.[^.]+$/, "") || "audio";
    const suffix = count > 1 ? `-part-${index + 1}` : "";
    const view = new Uint8Array(
        buffer.buffer as ArrayBuffer,
        buffer.byteOffset,
        buffer.byteLength,
    );
    return new File([view], `${stem}${suffix}.mp3`, { type: "audio/mpeg" });
}

function createStatusError(status: number, body: string): MiniMaxApiError {
    let detail = body.trim();
    try {
        const parsed = JSON.parse(body) as MiniMaxRawResponse;
        if (typeof parsed.error?.message === "string") {
            detail = parsed.error.message;
        } else if (typeof parsed.base_resp?.status_msg === "string") {
            detail = parsed.base_resp.status_msg;
        }
    } catch {
        // Keep raw body slice.
    }
    const err = new Error(
        `MiniMax transcription failed (${status}): ${detail.slice(0, 400) || "empty response"}`,
    ) as MiniMaxApiError;
    err.status = status;
    return err;
}

/** Transcribe audio via MiniMax `/v1/speech_to_text` with automatic chunking. */
export async function minimaxTranscribe(
    args: MiniMaxTranscribeArgs,
): Promise<MiniMaxTranscribeResult> {
    const {
        apiKey,
        model,
        audioBuffer,
        filename,
        baseUrl,
        language,
        maxChunkSeconds = DEFAULT_MINIMAX_SEGMENT_SECONDS,
        bitrateKbps = DEFAULT_MINIMAX_BITRATE_KBPS,
        timeoutMs,
    } = args;

    const url = resolveMiniMaxAsrUrl(baseUrl);
    const segments = await splitAudioSegments(audioBuffer, {
        segmentSeconds: maxChunkSeconds,
        bitrateKbps,
    });

    const texts: string[] = [];
    const allSegments: MiniMaxTranscribeSegment[] = [];
    let detectedLanguage: string | null = language ?? null;
    let offsetSeconds = 0;

    for (const chunk of segments) {
        const file = buildMp3File(
            chunk.buffer,
            filename,
            chunk.index,
            chunk.count,
        );

        let response: Response | undefined;
        let responseText = "";
        for (let attempt = 1; attempt <= 2; attempt++) {
            const formData = new FormData();
            formData.append("model", model || "asr-1.0");
            formData.append("file", file);
            formData.append("response_format", "verbose_json");

            const headers: Record<string, string> = {
                Authorization: `Bearer ${apiKey}`,
            };
            if (language) {
                headers.language = language;
            }

            response = await fetchTranscription(
                url,
                {
                    method: "POST",
                    headers,
                    body: formData,
                },
                timeoutMs,
            );
            responseText = await response.text();
            if (response.ok || response.status < 500 || attempt === 2) {
                break;
            }
            await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
        }

        if (!response || !response.ok) {
            throw createStatusError(response?.status ?? 502, responseText);
        }

        const parsed = JSON.parse(responseText) as MiniMaxRawResponse;
        if (
            typeof parsed.base_resp?.status_code === "number" &&
            parsed.base_resp.status_code !== 0
        ) {
            throw createStatusError(502, responseText);
        }

        const chunkText =
            typeof parsed.text === "string" ? parsed.text.trim() : "";
        if (chunkText) texts.push(chunkText);

        if (
            !detectedLanguage &&
            typeof parsed.language === "string" &&
            parsed.language.trim()
        ) {
            detectedLanguage = parsed.language.trim();
        }

        if (Array.isArray(parsed.segments)) {
            for (const seg of parsed.segments) {
                const segText =
                    typeof seg.text === "string" ? seg.text.trim() : "";
                const start = typeof seg.start === "number" ? seg.start : 0;
                const end = typeof seg.end === "number" ? seg.end : start;
                allSegments.push({
                    start: start + offsetSeconds,
                    end: end + offsetSeconds,
                    text: segText,
                    ...(typeof seg.speaker === "string" && seg.speaker
                        ? { speaker: seg.speaker }
                        : {}),
                });
            }
        }

        offsetSeconds +=
            typeof parsed.duration === "number" && parsed.duration > 0
                ? parsed.duration
                : chunk.durationSeconds;
    }

    return {
        text: texts.join("\n\n"),
        detectedLanguage,
        segments: allSegments,
    };
}
