import type { OpenAI } from "openai";
import { stripReasoningTags } from "@/lib/ai/provider-presets";
import { sniffAudio } from "@/lib/audio/sniff";
import { env } from "@/lib/env";
import { splitAudioSegments, transcodeToMp3 } from "@/lib/transcription/ffmpeg";

const CHAT_CHUNK_BYTE_THRESHOLD = 6 * 1024 * 1024;
const DEFAULT_CHAT_CHUNK_BITRATE_KBPS = 48;

export interface ChatTranscribeArgs {
    client: OpenAI;
    model: string;
    audioBuffer: Buffer;
    contentType: string;
    language?: string;
    maxChunkSeconds?: number;
    chunkBitrateKbps?: number;
    durationMs?: number;
    useAudioDataUrl?: boolean;
}

export interface ChatTranscribeResult {
    text: string;
    detectedLanguage: string | null;
}

function contentTypeToAudioFormat(contentType: string): "mp3" | "wav" {
    const ct = contentType.toLowerCase();
    if (ct === "audio/mpeg" || ct === "audio/mp3") return "mp3";
    if (ct === "audio/wav" || ct === "audio/x-wav" || ct === "audio/wave") {
        return "wav";
    }
    throw new ChatTranscribeFormatError(contentType);
}

export class ChatTranscribeFormatError extends Error {
    constructor(
        public contentType: string,
        cause?: string,
    ) {
        super(
            cause
                ? `This transcription provider only accepts mp3 or wav audio (got ${contentType}). Conversion to mp3 failed: ${cause}`
                : `This transcription provider only accepts mp3 or wav audio (got ${contentType}). ` +
                      `Re-upload as mp3/wav, or set a Whisper-compatible provider (OpenAI, Groq, Together AI, ` +
                      `or a local Whisper server) as your default for transcription.`,
        );
        this.name = "ChatTranscribeFormatError";
    }
}

const TRANSCRIBE_INSTRUCTION =
    "Transcribe the attached audio verbatim. Output only the transcript text — no preamble, no summary, no timestamps, no speaker labels, no markdown.";

async function ensureChatCompatibleAudio(
    audioBuffer: Buffer,
    contentType: string,
): Promise<{ buffer: Buffer; format: "mp3" | "wav" }> {
    try {
        return {
            buffer: audioBuffer,
            format: contentTypeToAudioFormat(contentType),
        };
    } catch (error) {
        if (!(error instanceof ChatTranscribeFormatError)) throw error;
        try {
            const mp3 = await transcodeToMp3(audioBuffer);
            return { buffer: mp3, format: "mp3" };
        } catch (transcodeError) {
            throw new ChatTranscribeFormatError(
                contentType,
                transcodeError instanceof Error
                    ? transcodeError.message
                    : String(transcodeError),
            );
        }
    }
}

function encodeAudioInput(
    buffer: Buffer,
    format: "mp3" | "wav",
    useAudioDataUrl: boolean,
): string {
    const base64 = buffer.toString("base64");
    return useAudioDataUrl ? `data:audio/${format};base64,${base64}` : base64;
}

async function transcribeChatChunk(args: {
    client: OpenAI;
    model: string;
    buffer: Buffer;
    format: "mp3" | "wav";
    prompt: string;
    useAudioDataUrl: boolean;
}): Promise<string> {
    const data = encodeAudioInput(
        args.buffer,
        args.format,
        args.useAudioDataUrl,
    );
    const response = await args.client.chat.completions.create(
        {
            model: args.model,
            messages: [
                {
                    role: "user",
                    content: [
                        { type: "text", text: args.prompt },
                        {
                            type: "input_audio",
                            input_audio: { data, format: args.format },
                        } as unknown as {
                            type: "text";
                            text: string;
                        },
                    ],
                },
            ],
        },
        { timeout: env.WHISPER_REQUEST_TIMEOUT_MS },
    );

    const raw = response.choices?.[0]?.message?.content;
    const cleaned = typeof raw === "string" ? stripReasoningTags(raw) : "";
    if (!cleaned) {
        throw new Error(
            "Transcription provider returned an empty response. The model may not support audio input — pick an audio-capable model.",
        );
    }
    return cleaned;
}

export async function chatTranscribe({
    client,
    model,
    audioBuffer,
    contentType,
    language,
    maxChunkSeconds,
    chunkBitrateKbps,
    durationMs,
    useAudioDataUrl = false,
}: ChatTranscribeArgs): Promise<ChatTranscribeResult> {
    const prompt = language
        ? `${TRANSCRIBE_INSTRUCTION} The audio language is ${language}.`
        : TRANSCRIBE_INSTRUCTION;

    const shouldChunk =
        maxChunkSeconds !== undefined &&
        maxChunkSeconds > 0 &&
        (!durationMs ||
            durationMs <= 0 ||
            durationMs > maxChunkSeconds * 1000 ||
            audioBuffer.length > CHAT_CHUNK_BYTE_THRESHOLD);

    if (shouldChunk) {
        const segments = await splitAudioSegments(audioBuffer, {
            segmentSeconds: maxChunkSeconds,
            bitrateKbps: chunkBitrateKbps ?? DEFAULT_CHAT_CHUNK_BITRATE_KBPS,
        });
        const texts: string[] = [];
        for (const segment of segments) {
            const text = await transcribeChatChunk({
                client,
                model,
                buffer: segment.buffer,
                format: "mp3",
                prompt,
                useAudioDataUrl,
            });
            if (text) texts.push(text);
        }
        const joiner = maxChunkSeconds <= 60 ? " " : "\n\n";
        return {
            text: texts.join(joiner),
            detectedLanguage: language ?? null,
        };
    }

    const sniffed = sniffAudio(audioBuffer);
    const effectiveType =
        sniffed.container === "unknown" ? contentType : sniffed.contentType;
    const { buffer, format } = await ensureChatCompatibleAudio(
        audioBuffer,
        effectiveType,
    );

    const text = await transcribeChatChunk({
        client,
        model,
        buffer,
        format,
        prompt,
        useAudioDataUrl,
    });

    return {
        text,
        detectedLanguage: language ?? null,
    };
}
