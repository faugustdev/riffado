import type {
    TranscriptionCreateParamsNonStreaming,
    TranscriptionDiarized,
    TranscriptionVerbose,
} from "openai/resources/audio/transcriptions";
import {
    normalizeSegments,
    type TranscriptSegment,
} from "@/lib/transcription/segments";

export type ResponseFormat = "diarized_json" | "json" | "verbose_json";

export function getResponseFormat(model: string): ResponseFormat {
    if (model.includes("diarize")) return "diarized_json";
    if (model.startsWith("gpt-4o") || model.startsWith("glm-asr")) {
        return "json";
    }
    return "verbose_json";
}

export function parseTranscriptionResponse(
    transcription: unknown,
    responseFormat: ResponseFormat,
): {
    text: string;
    detectedLanguage: string | null;
    segments?: TranscriptSegment[];
} {
    if (responseFormat === "diarized_json") {
        const diarized = transcription as TranscriptionDiarized;
        const segments = normalizeSegments(diarized.segments);
        const text = (diarized.segments ?? [])
            .map((seg) => `${seg.speaker}: ${seg.text}`)
            .join("\n");
        return {
            text,
            detectedLanguage: null,
            ...(segments.length > 0 ? { segments } : {}),
        };
    }

    if (responseFormat === "verbose_json") {
        const verbose = transcription as TranscriptionVerbose;
        const segments = normalizeSegments(verbose.segments);
        return {
            text: verbose.text,
            detectedLanguage: verbose.language ?? null,
            ...(segments.length > 0 ? { segments } : {}),
        };
    }

    const plain = transcription as { text?: string };
    const text =
        typeof transcription === "string" ? transcription : (plain.text ?? "");
    return { text, detectedLanguage: null };
}

export function buildTranscriptionParams(args: {
    file: File;
    model: string;
    responseFormat: ResponseFormat;
    language?: string;
}): TranscriptionCreateParamsNonStreaming {
    const { file, model, responseFormat, language } = args;
    return {
        file,
        model,
        response_format: responseFormat,
        ...(responseFormat === "diarized_json"
            ? { chunking_strategy: "auto" as const }
            : {}),
        ...(language ? { language } : {}),
    };
}
