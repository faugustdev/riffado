import { describe, expect, it, vi } from "vitest";
import {
    canTranslatePairLocally,
    detectDefaultTranslationPair,
    normalizeTranslationLanguage,
    translateMarkdownInBrowser,
    translateSummaryNoteInBrowser,
    translateTextsInBrowser,
} from "@/lib/transcription/browser-translator";

describe("browser-translator helpers", () => {
    it("normalizes BCP-47 tags to supported translation codes", () => {
        expect(normalizeTranslationLanguage("es-MX")).toBe("es");
        expect(normalizeTranslationLanguage("en_US")).toBe("en");
        expect(normalizeTranslationLanguage("zh-CN")).toBe("zh");
        expect(normalizeTranslationLanguage("unknown")).toBeNull();
        expect(normalizeTranslationLanguage(null)).toBeNull();
    });

    it("selects sensible default translation pairs from detected language", () => {
        expect(detectDefaultTranslationPair("es")).toEqual({
            from: "es",
            to: "en",
        });
        expect(detectDefaultTranslationPair("en-US")).toEqual({
            from: "en",
            to: "es",
        });
        expect(detectDefaultTranslationPair("fr")).toEqual({
            from: "fr",
            to: "en",
        });
        expect(detectDefaultTranslationPair(null)).toEqual({
            from: "es",
            to: "en",
        });
    });

    it("checks Firefox Translations pair availability including English pivot", () => {
        expect(canTranslatePairLocally("es", "en")).toBe(true);
        expect(canTranslatePairLocally("en", "es")).toBe(true);
        expect(canTranslatePairLocally("es", "fr")).toBe(true);
        expect(canTranslatePairLocally("es", "es")).toBe(false);
    });
});

describe("translateMarkdownInBrowser", () => {
    it("preserves headings, lists, tables, horizontal rules, and [mm:ss] timestamps", async () => {
        const fakeTranslate = vi.fn(
            async (text: string, from: string, to: string) =>
                `[${from}->${to}:${text}]`,
        );

        const markdown = [
            "## Resumen ejecutivo",
            "",
            "### [01:30] Tema principal",
            "- Punto clave [02:05] con detalle",
            "- [x] Tarea completada",
            "> Cita importante",
            "",
            "| Decision | Responsable |",
            "| --- | ---: |",
            "| Lanzar v2 | Ana |",
            "",
            "---",
        ].join("\n");

        const result = await translateMarkdownInBrowser({
            markdown,
            from: "es",
            to: "en",
            translateSegment: fakeTranslate,
        });

        expect(result).toBe(
            [
                "## [es->en:Resumen ejecutivo]",
                "",
                "### [01:30] [es->en:Tema principal]",
                "- [es->en:Punto clave] [02:05] [es->en:con detalle]",
                "- [x] [es->en:Tarea completada]",
                "> [es->en:Cita importante]",
                "",
                "| [es->en:Decision] | [es->en:Responsable] |",
                "| --- | ---: |",
                "| [es->en:Lanzar v2] | [es->en:Ana] |",
                "",
                "---",
            ].join("\n"),
        );
    });

    it("translates full summary notes and transcript block arrays", async () => {
        const fakeTranslate = vi.fn(async (text: string) => `EN(${text})`);

        const note = await translateSummaryNoteInBrowser({
            summary: "## Intro\nHola mundo [00:15]",
            keyPoints: ["Idea uno"],
            actionItems: ["Enviar correo"],
            from: "es",
            to: "en",
            translateSegment: fakeTranslate,
        });

        expect(note).toEqual({
            summary: "## EN(Intro)\nEN(Hola mundo) [00:15]",
            keyPoints: ["EN(Idea uno)"],
            actionItems: ["EN(Enviar correo)"],
        });

        const blocks = await translateTextsInBrowser({
            texts: ["Buenos dias", "", "Hasta luego"],
            from: "es",
            to: "en",
            translateSegment: fakeTranslate,
        });
        expect(blocks).toEqual(["EN(Buenos dias)", "", "EN(Hasta luego)"]);
    });
});
