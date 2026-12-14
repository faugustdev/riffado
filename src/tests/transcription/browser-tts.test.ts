import { describe, expect, it } from "vitest";
import {
    markdownToSpeechText,
    pickDefaultTtsVoicePreset,
} from "@/lib/transcription/browser-tts";

describe("browser-tts helpers", () => {
    it("picks language-appropriate default TTS voice presets", () => {
        expect(pickDefaultTtsVoicePreset("es")).toMatchObject({
            size: "multi",
            language: "es",
            voice: "st_f1",
        });
        expect(pickDefaultTtsVoicePreset("en-US")).toMatchObject({
            size: "small",
            language: "en",
            voice: "af_heart",
        });
        expect(pickDefaultTtsVoicePreset("pt-BR")).toMatchObject({
            size: "multi",
            language: "pt",
        });
        expect(pickDefaultTtsVoicePreset("fr")).toMatchObject({
            size: "multi",
            language: "fr",
        });
    });

    it("strips Markdown syntax, timestamps, tables, and appends lists cleanly for speech", () => {
        const md = [
            "## Resumen [00:00]",
            "",
            "Este es un **punto clave** con [un enlace](https://example.com) y `codigo`.",
            "",
            "| Tema | Estado |",
            "| --- | --- |",
            "| Fase 5 | Lista |",
            "",
            "- [x] Completar prueba [01:30]",
            "---",
        ].join("\n");

        const spoken = markdownToSpeechText(
            md,
            ["Idea principal [02:00]"],
            ["Enviar resumen"],
        );

        expect(spoken).not.toContain("##");
        expect(spoken).not.toContain("**");
        expect(spoken).not.toContain("[00:00]");
        expect(spoken).not.toContain("[01:30]");
        expect(spoken).not.toContain("|");
        expect(spoken).not.toContain("https://example.com");
        expect(spoken).toContain("Resumen.");
        expect(spoken).toContain(
            "Este es un punto clave con un enlace y codigo.",
        );
        expect(spoken).toContain("Fase 5, Lista.");
        expect(spoken).toContain("Completar prueba.");
        expect(spoken).toContain("Idea principal.");
        expect(spoken).toContain("Enviar resumen.");
    });
});
