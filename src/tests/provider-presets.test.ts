import { describe, expect, it } from "vitest";
import {
    findPreset,
    getTranscriptionStyle,
    getVisiblePresets,
    isLocalPreset,
    isValidTranscriptionStyle,
    LOCAL_PRESET_NAMES,
    PROVIDER_PRESETS,
    resolveChunkConfig,
    resolveEnhancementModel,
    resolveTranscriptionModel,
    shouldUseAudioDataUrl,
    stripReasoningTags,
    supportsEnhancement,
} from "@/lib/ai/provider-presets";

describe("provider-presets", () => {
    describe("visibility", () => {
        it("shows all presets on self-host and only non-local presets on hosted", () => {
            expect(getVisiblePresets({ isHosted: false })).toEqual(
                PROVIDER_PRESETS,
            );
            expect(getVisiblePresets({ isHosted: true })).toEqual(
                PROVIDER_PRESETS.filter((p) => !LOCAL_PRESET_NAMES.has(p.name)),
            );
        });
    });

    describe("isLocalPreset", () => {
        it("matches LOCAL_PRESET_NAMES", () => {
            for (const preset of PROVIDER_PRESETS) {
                expect(isLocalPreset(preset.name)).toBe(
                    LOCAL_PRESET_NAMES.has(preset.name),
                );
            }
        });
    });

    describe("findPreset", () => {
        it("returns the preset by name", () => {
            expect(findPreset("OpenAI")?.defaultModel).toBe("whisper-1");
            expect(findPreset("Ollama")?.baseUrl).toBe(
                "http://localhost:11434/v1",
            );
        });

        it("returns undefined for an unknown name", () => {
            expect(findPreset("Nope")).toBeUndefined();
        });
    });

    describe("knownTranscriptionModels", () => {
        it("Together AI uses the correct prefixed Whisper id", () => {
            const preset = findPreset("Together AI");
            expect(preset?.defaultModel).toBe("openai/whisper-large-v3");
            expect(preset?.knownTranscriptionModels).toContain(
                "openai/whisper-large-v3",
            );
        });

        it("local + custom presets have no curated list (freeform input)", () => {
            expect(
                findPreset("LM Studio")?.knownTranscriptionModels,
            ).toBeUndefined();
            expect(
                findPreset("Ollama")?.knownTranscriptionModels,
            ).toBeUndefined();
            expect(
                findPreset("Custom")?.knownTranscriptionModels,
            ).toBeUndefined();
        });

        it("every defaultModel appears in its preset's known list when one exists", () => {
            for (const p of PROVIDER_PRESETS) {
                if (!p.knownTranscriptionModels) continue;
                expect(p.knownTranscriptionModels).toContain(p.defaultModel);
            }
        });
    });

    describe("ElevenLabs", () => {
        it("uses the elevenlabs transcription style with scribe_v2 as default", () => {
            const preset = findPreset("ElevenLabs");
            expect(preset).toBeDefined();
            expect(preset?.transcriptionStyle).toBe("elevenlabs");
            expect(preset?.defaultModel).toBe("scribe_v2");
            expect(preset?.knownTranscriptionModels).toContain("scribe_v1");
        });

        it("is not a local preset and stays visible on hosted", () => {
            expect(isLocalPreset("ElevenLabs")).toBe(false);
            expect(
                getVisiblePresets({ isHosted: true }).some(
                    (p) => p.name === "ElevenLabs",
                ),
            ).toBe(true);
        });
    });

    describe("getTranscriptionStyle", () => {
        it("resolves 'elevenlabs' for the ElevenLabs preset", () => {
            expect(getTranscriptionStyle("ElevenLabs")).toBe("elevenlabs");
        });

        it("resolves native Chinese provider styles and honors explicit overrides", () => {
            expect(getTranscriptionStyle("MiniMax")).toBe("minimax");
            expect(getTranscriptionStyle("Zhipu GLM")).toBe("whisper");
            expect(getTranscriptionStyle("Xiaomi MiMo")).toBe("chat");
            expect(getTranscriptionStyle("Custom", "chat")).toBe("chat");
            expect(getTranscriptionStyle("Custom", "minimax")).toBe("minimax");
            expect(getTranscriptionStyle("Custom", "invalid-style")).toBe(
                "whisper",
            );
            expect(isValidTranscriptionStyle("minimax")).toBe(true);
            expect(isValidTranscriptionStyle("unknown")).toBe(false);
        });
    });

    describe("Chinese provider presets and model resolution", () => {
        it("configures chunk limits and separate models for MiniMax, Zhipu GLM, and Xiaomi MiMo", () => {
            expect(resolveChunkConfig("MiniMax")).toEqual({
                maxChunkSeconds: 420,
                chunkBitrateKbps: 32,
            });
            expect(resolveChunkConfig("Zhipu GLM")).toEqual({
                maxChunkSeconds: 25,
                chunkBitrateKbps: 64,
            });
            expect(resolveChunkConfig("Xiaomi MiMo")).toEqual({
                maxChunkSeconds: 240,
                chunkBitrateKbps: 48,
            });
            expect(
                resolveChunkConfig(
                    "Custom",
                    "https://api.z.ai/api/paas/v4",
                    "whisper",
                ),
            ).toEqual({
                maxChunkSeconds: 25,
                chunkBitrateKbps: 64,
            });
            expect(shouldUseAudioDataUrl("Xiaomi MiMo")).toBe(true);
            expect(
                shouldUseAudioDataUrl(
                    "Custom",
                    "https://token-plan-cn.xiaomimimo.com/v1",
                ),
            ).toBe(true);
            expect(shouldUseAudioDataUrl("OpenRouter")).toBe(false);
        });

        it("resolves transcription and enhancement models independently", () => {
            expect(
                resolveTranscriptionModel({
                    provider: "MiniMax",
                    transcriptionModel: "asr-1.0",
                    defaultModel: "legacy-model",
                }),
            ).toBe("asr-1.0");
            expect(
                resolveEnhancementModel({
                    provider: "MiniMax",
                    defaultModel: "asr-1.0",
                    enhancementModel: "MiniMax-M4",
                }),
            ).toBe("MiniMax-M4");
            expect(
                resolveEnhancementModel({
                    provider: "Zhipu GLM",
                    defaultModel: "glm-asr-2512",
                    enhancementModel: null,
                }),
            ).toBe("glm-4.5");
            expect(
                resolveEnhancementModel({
                    provider: "Xiaomi MiMo",
                    defaultModel: "mimo-v2.5-asr",
                    enhancementModel: null,
                }),
            ).toBe("mimo-v2.6-pro");
        });

        it("strips leading <think> blocks from reasoning models", () => {
            expect(
                stripReasoningTags(
                    '<think>internal reasoning</think>\n{"summary":"ok"}',
                ),
            ).toBe('{"summary":"ok"}');
            expect(stripReasoningTags("plain text")).toBe("plain text");
        });
    });

    describe("supportsEnhancement", () => {
        it("is false for ElevenLabs", () => {
            expect(supportsEnhancement("ElevenLabs")).toBe(false);
        });

        it("is true for every other preset", () => {
            for (const preset of PROVIDER_PRESETS) {
                if (preset.name === "ElevenLabs") continue;
                expect(supportsEnhancement(preset.name)).toBe(true);
            }
        });

        it("is true for an unknown/custom provider name", () => {
            expect(supportsEnhancement("Nope")).toBe(true);
        });
    });
});
