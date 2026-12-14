import type { TranscriptSegment } from "@/lib/transcription/segments";

export interface TranscriptionResult {
    text: string;
    detectedLanguage: string | null;
    segments?: TranscriptSegment[];
}

export type TranscriptionModel =
    | "whisper-tiny"
    | "whisper-base"
    | "whisper-small";
