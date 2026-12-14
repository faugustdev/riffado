import { describe, expect, it } from "vitest";
import {
    chunkTranscriptForRag,
    rankSemanticMatches,
    vectorCosineSimilarity,
} from "@/lib/search/transcript-chunks";

describe("chunkTranscriptForRag", () => {
    it("groups timestamped segments into bounded passages preserving speaker names and timestamps", () => {
        const chunks = chunkTranscriptForRag({
            recordingId: "rec-1",
            recordingTitle: "multimodalidad - yasmin.m4a",
            text: "fallback",
            segments: [
                {
                    start: 0,
                    end: 15,
                    speaker: "Speaker 1",
                    text: "Intro a la andragogia.",
                },
                {
                    start: 15,
                    end: 40,
                    speaker: "Speaker 1",
                    text: "Diferencia con pedagogia tradicional.",
                },
                {
                    start: 125,
                    end: 160,
                    speaker: "Speaker 2",
                    text: "Metacognicion y evaluacion continua.",
                },
            ],
            speakerNames: { "Speaker 1": "Yasmin", "Speaker 2": "August" },
            maxChars: 80,
        });

        expect(chunks).toHaveLength(2);
        expect(chunks[0]).toMatchObject({
            recordingId: "rec-1",
            timestamp: "00:00",
            startSeconds: 0,
            speaker: "Yasmin",
        });
        expect(chunks[0].text).toContain("Yasmin: Intro a la andragogia.");
        expect(chunks[1]).toMatchObject({
            timestamp: "02:05",
            startSeconds: 125,
            speaker: "August",
        });
    });

    it("parses plain timestamped transcripts when segments are absent", () => {
        const chunks = chunkTranscriptForRag({
            recordingId: "rec-2",
            recordingTitle: "test",
            text: "[00:10] Primer bloque importante.\n[03:45] Segundo bloque sobre soberania de datos.",
            maxChars: 50,
        });

        expect(chunks).toHaveLength(2);
        expect(chunks[0].timestamp).toBe("00:10");
        expect(chunks[0].startSeconds).toBe(10);
        expect(chunks[1].timestamp).toBe("03:45");
        expect(chunks[1].startSeconds).toBe(225);
    });
});

describe("rankSemanticMatches", () => {
    it("ranks by cosine similarity with accent-folded lexical tie-breaker", () => {
        const queryVec = new Float32Array([1, 0, 0]);
        const items = [
            {
                chunk: {
                    id: "c1",
                    recordingId: "rec-1",
                    recordingTitle: "Clase",
                    startSeconds: 60,
                    timestamp: "01:00",
                    speaker: null,
                    text: "Habla de evaluación continua en adultos.",
                },
                vector: new Float32Array([0.92, 0.39, 0]),
            },
            {
                chunk: {
                    id: "c2",
                    recordingId: "rec-1",
                    recordingTitle: "Clase",
                    startSeconds: 180,
                    timestamp: "03:00",
                    speaker: null,
                    text: "Tema completamente distinto sobre clima.",
                },
                vector: new Float32Array([0.05, 0.99, 0]),
            },
        ];

        expect(
            vectorCosineSimilarity(
                new Float32Array([1, 0]),
                new Float32Array([1, 0]),
            ),
        ).toBeCloseTo(1, 5);

        const matches = rankSemanticMatches(queryVec, items, {
            queryText: "evaluacion adultos",
            topK: 5,
            minScore: 0.2,
        });

        expect(matches).toHaveLength(1);
        expect(matches[0].chunk.id).toBe("c1");
        expect(matches[0].score).toBeGreaterThan(0.95);
    });
});
