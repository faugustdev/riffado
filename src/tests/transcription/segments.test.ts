import { describe, expect, it } from "vitest";
import { chunkTextForCleaning } from "@/lib/transcription/browser-cleaner";
import {
    defaultSpeakerLabel,
    formatSegmentsAsText,
    formatSegmentTimestamp,
    groupSegmentsIntoTurns,
    normalizeSegments,
    resolveSpeakerDisplayName,
} from "@/lib/transcription/segments";

describe("transcript segment helpers", () => {
    it("normalizes raw segment payloads and drops empty entries", () => {
        const result = normalizeSegments([
            { speaker: "SPEAKER_00", start: 0, end: 4.2, text: "  Hello  " },
            { speaker: "SPEAKER_00", start: 5, end: 2, text: "Clamped end" },
            { start: 6, end: 7, text: "   " },
            null,
        ]);
        expect(result).toEqual([
            { speaker: "SPEAKER_00", start: 0, end: 4.2, text: "Hello" },
            { speaker: "SPEAKER_00", start: 5, end: 5, text: "Clamped end" },
        ]);
    });

    it("formats mm:ss and hh:mm:ss timestamps", () => {
        expect(formatSegmentTimestamp(0)).toBe("00:00");
        expect(formatSegmentTimestamp(65.9)).toBe("01:05");
        expect(formatSegmentTimestamp(3661)).toBe("01:01:01");
    });

    it("humanizes default speaker labels and applies custom names", () => {
        expect(defaultSpeakerLabel("SPEAKER_00")).toBe("Speaker 1");
        expect(defaultSpeakerLabel("SPEAKER_02")).toBe("Speaker 3");
        expect(defaultSpeakerLabel("Speaker 2")).toBe("Speaker 2");
        expect(
            resolveSpeakerDisplayName("SPEAKER_00", { SPEAKER_00: "Yasmin" }),
        ).toBe("Yasmin");
        expect(resolveSpeakerDisplayName("SPEAKER_01", {})).toBe("Speaker 2");
        expect(resolveSpeakerDisplayName(null, {})).toBeNull();
    });

    it("groups consecutive short same-speaker segments into turns", () => {
        const turns = groupSegmentsIntoTurns([
            { speaker: "SPEAKER_00", start: 0, end: 3, text: "First part." },
            { speaker: "SPEAKER_00", start: 3.5, end: 7, text: "Second part." },
            { speaker: "SPEAKER_01", start: 8, end: 11, text: "Reply here." },
        ]);

        expect(turns).toEqual([
            {
                speaker: "SPEAKER_00",
                start: 0,
                end: 7,
                text: "First part. Second part.",
            },
            {
                speaker: "SPEAKER_01",
                start: 8,
                end: 11,
                text: "Reply here.",
            },
        ]);
    });

    it("formats segments as timestamped text with custom speaker names", () => {
        const formatted = formatSegmentsAsText(
            [
                { speaker: "SPEAKER_00", start: 12, end: 16, text: "Hola." },
                { speaker: "SPEAKER_01", start: 20, end: 25, text: "Que tal." },
            ],
            { SPEAKER_00: "August" },
        );
        expect(formatted).toBe(
            "[00:12] August\nHola.\n\n[00:20] Speaker 2\nQue tal.",
        );
    });

    it("chunks long text for S1-mini cleanup along paragraph and sentence boundaries", () => {
        const longText = [
            "Sentence one is short. Sentence two is also short.",
            "Sentence three starts a new paragraph. Sentence four ends it.",
        ].join("\n\n");
        const chunks = chunkTextForCleaning(longText, 60);
        expect(chunks.length).toBeGreaterThan(1);
        for (const chunk of chunks) {
            expect(chunk.length).toBeLessThanOrEqual(60);
        }
        expect(chunks.join(" ")).toContain("Sentence one");
        expect(chunks.join(" ")).toContain("Sentence four ends it.");
    });
});
