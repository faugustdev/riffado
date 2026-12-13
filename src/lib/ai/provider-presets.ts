export const TRANSCRIPTION_STYLES = [
    "whisper",
    "chat",
    "minimax",
    "gemini",
    "elevenlabs",
] as const;

export type TranscriptionStyle = (typeof TRANSCRIPTION_STYLES)[number];

export interface ProviderPreset {
    name: string;
    baseUrl: string;
    placeholder: string;
    defaultModel: string;
    defaultEnhancementModel?: string;
    transcriptionStyle: TranscriptionStyle;
    fetchAudioModels?: boolean;
    knownTranscriptionModels?: readonly string[];
    knownEnhancementModels?: readonly string[];
    maxChunkSeconds?: number;
    chunkBitrateKbps?: number;
    useAudioDataUrl?: boolean;
    /**
     * Whether this provider can be used for AI enhancements (summaries,
     * titles) via `chat.completions`. Defaults to `true` when omitted --
     * only transcription-only providers (e.g. ElevenLabs Scribe) set this
     * to `false`.
     */
    supportsEnhancement?: boolean;
}

export const PROVIDER_PRESETS: readonly ProviderPreset[] = [
    {
        name: "OpenAI",
        baseUrl: "",
        placeholder: "sk-...",
        defaultModel: "whisper-1",
        defaultEnhancementModel: "gpt-4o-mini",
        transcriptionStyle: "whisper",
        knownTranscriptionModels: [
            "whisper-1",
            "gpt-4o-transcribe",
            "gpt-4o-mini-transcribe",
            "gpt-4o-transcribe-diarize",
        ],
        knownEnhancementModels: ["gpt-4o-mini", "gpt-4o", "gpt-4.1-mini"],
    },
    {
        name: "Groq",
        baseUrl: "https://api.groq.com/openai/v1",
        placeholder: "gsk_...",
        defaultModel: "whisper-large-v3-turbo",
        defaultEnhancementModel: "llama-3.1-8b-instant",
        transcriptionStyle: "whisper",
        knownTranscriptionModels: [
            "whisper-large-v3-turbo",
            "whisper-large-v3",
        ],
        knownEnhancementModels: [
            "llama-3.1-8b-instant",
            "llama-3.3-70b-versatile",
        ],
    },
    {
        name: "Together AI",
        baseUrl: "https://api.together.xyz/v1",
        placeholder: "...",
        defaultModel: "openai/whisper-large-v3",
        defaultEnhancementModel: "meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo",
        transcriptionStyle: "whisper",
        knownTranscriptionModels: [
            "openai/whisper-large-v3",
            "nvidia/parakeet-tdt-0.6b-v3",
        ],
        knownEnhancementModels: [
            "meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo",
            "meta-llama/Llama-3.3-70B-Instruct-Turbo",
        ],
    },
    {
        name: "OpenRouter",
        baseUrl: "https://openrouter.ai/api/v1",
        placeholder: "sk-or-...",
        defaultModel: "google/gemini-2.5-flash-lite",
        defaultEnhancementModel: "openai/gpt-4o-mini",
        transcriptionStyle: "chat",
        fetchAudioModels: true,
        knownEnhancementModels: [
            "openai/gpt-4o-mini",
            "google/gemini-2.5-flash",
            "anthropic/claude-sonnet-4",
        ],
    },
    {
        name: "MiniMax",
        baseUrl: "https://api.minimax.io/v1",
        placeholder: "sk-api-...",
        defaultModel: "asr-1.0",
        defaultEnhancementModel: "MiniMax-M4",
        transcriptionStyle: "minimax",
        knownTranscriptionModels: ["asr-1.0"],
        knownEnhancementModels: [
            "MiniMax-M4",
            "MiniMax-M3.1-Flash",
            "MiniMax-M3",
            "MiniMax-M2.5",
        ],
        maxChunkSeconds: 420,
        chunkBitrateKbps: 32,
    },
    {
        name: "Zhipu GLM",
        baseUrl: "https://api.z.ai/api/paas/v4",
        placeholder: "...",
        defaultModel: "glm-asr-2512",
        defaultEnhancementModel: "glm-4.5",
        transcriptionStyle: "whisper",
        knownTranscriptionModels: ["glm-asr-2512"],
        knownEnhancementModels: ["glm-4.5", "glm-4.5-air", "glm-4-plus"],
        maxChunkSeconds: 25,
        chunkBitrateKbps: 64,
    },
    {
        name: "Xiaomi MiMo",
        baseUrl: "https://token-plan-sgp.xiaomimimo.com/v1",
        placeholder: "tp-... or sk-...",
        defaultModel: "mimo-v2.5-asr",
        defaultEnhancementModel: "mimo-v2.6-pro",
        transcriptionStyle: "chat",
        knownTranscriptionModels: [
            "mimo-v2.5-asr",
            "mimo-v2.6-pro",
            "mimo-v2.6-flash",
            "mimo-v2.5",
        ],
        knownEnhancementModels: [
            "mimo-v2.6-pro",
            "mimo-v2.6-flash",
            "mimo-v2.6-pro-ultraspeed",
        ],
        maxChunkSeconds: 240,
        chunkBitrateKbps: 48,
        useAudioDataUrl: true,
    },
    {
        name: "LM Studio",
        baseUrl: "http://localhost:1234/v1",
        placeholder: "lm-studio",
        defaultModel: "",
        transcriptionStyle: "whisper",
    },
    {
        name: "Ollama",
        baseUrl: "http://localhost:11434/v1",
        placeholder: "ollama",
        defaultModel: "",
        transcriptionStyle: "whisper",
    },
    {
        name: "Google Gemini",
        baseUrl: "",
        placeholder: "AIza...",
        defaultModel: "gemini-2.0-flash",
        defaultEnhancementModel: "gemini-2.5-flash",
        transcriptionStyle: "gemini",
        knownTranscriptionModels: [
            "gemini-2.0-flash",
            "gemini-2.5-flash",
            "gemini-2.5-pro",
            "gemini-1.5-flash",
            "gemini-1.5-pro",
        ],
        knownEnhancementModels: [
            "gemini-2.5-flash",
            "gemini-2.5-pro",
            "gemini-2.0-flash",
        ],
    },
    {
        name: "ElevenLabs",
        baseUrl: "https://api.elevenlabs.io/v1",
        placeholder: "sk_...",
        defaultModel: "scribe_v2",
        transcriptionStyle: "elevenlabs",
        knownTranscriptionModels: ["scribe_v2", "scribe_v1"],
        supportsEnhancement: false,
    },
    {
        name: "Custom",
        baseUrl: "",
        placeholder: "Your API key",
        defaultModel: "",
        transcriptionStyle: "whisper",
    },
] as const;

export const LOCAL_PRESET_NAMES: ReadonlySet<string> = new Set([
    "LM Studio",
    "Ollama",
]);

const VALID_STYLES: ReadonlySet<string> = new Set(TRANSCRIPTION_STYLES);

/** Type guard for supported provider transcription styles. */
export function isValidTranscriptionStyle(
    value: unknown,
): value is TranscriptionStyle {
    return typeof value === "string" && VALID_STYLES.has(value);
}

export function getVisiblePresets({
    isHosted,
}: {
    isHosted: boolean;
}): readonly ProviderPreset[] {
    if (!isHosted) return PROVIDER_PRESETS;
    return PROVIDER_PRESETS.filter((p) => !LOCAL_PRESET_NAMES.has(p.name));
}

export function findPreset(name: string): ProviderPreset | undefined {
    return PROVIDER_PRESETS.find((p) => p.name === name);
}

export function isLocalPreset(name: string): boolean {
    return LOCAL_PRESET_NAMES.has(name);
}

export function getTranscriptionStyle(
    providerName: string,
    override?: string | null,
): TranscriptionStyle {
    if (isValidTranscriptionStyle(override)) return override;
    return findPreset(providerName)?.transcriptionStyle ?? "whisper";
}

/**
 * Whether a provider can run AI enhancements (summaries, titles) via
 * `chat.completions`. Unknown/custom provider names default to `true`.
 */
export function supportsEnhancement(providerName: string): boolean {
    return findPreset(providerName)?.supportsEnhancement ?? true;
}

const TRANSCRIPTION_ONLY_MODEL_PATTERNS = [
    "whisper",
    "asr",
    "scribe",
    "transcribe",
    "parakeet",
];

function isTranscriptionOnlyModel(model: string): boolean {
    const lower = model.toLowerCase();
    return TRANSCRIPTION_ONLY_MODEL_PATTERNS.some((pat) => lower.includes(pat));
}

/** Resolve the transcription model from explicit override, stored credential, or preset. */
export function resolveTranscriptionModel(
    credentials: {
        provider: string;
        transcriptionModel?: string | null;
        defaultModel?: string | null;
    },
    overrideModel?: string,
): string {
    return (
        overrideModel?.trim() ||
        credentials.transcriptionModel?.trim() ||
        credentials.defaultModel?.trim() ||
        findPreset(credentials.provider)?.defaultModel ||
        "whisper-1"
    );
}

/** Resolve the chat/summary model from stored enhancementModel, defaultModel, preset, or URL fallback. */
export function resolveEnhancementModel(credentials: {
    provider: string;
    baseUrl?: string | null;
    enhancementModel?: string | null;
    defaultModel?: string | null;
}): string {
    const explicit = credentials.enhancementModel?.trim();
    if (explicit) return explicit;

    const legacy = credentials.defaultModel?.trim();
    if (legacy && !isTranscriptionOnlyModel(legacy)) {
        return legacy;
    }

    const presetDefault = findPreset(
        credentials.provider,
    )?.defaultEnhancementModel;
    if (presetDefault) return presetDefault;

    const baseUrl = (credentials.baseUrl ?? "").toLowerCase();
    if (baseUrl.includes("groq")) return "llama-3.1-8b-instant";
    if (baseUrl.includes("together")) {
        return "meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo";
    }
    if (baseUrl.includes("openrouter")) return "openai/gpt-4o-mini";
    if (baseUrl.includes("minimax")) return "MiniMax-M4";
    if (baseUrl.includes("z.ai") || baseUrl.includes("bigmodel.cn")) {
        return "glm-4.5";
    }
    if (baseUrl.includes("xiaomimimo")) return "mimo-v2.6-pro";
    return "gpt-4o-mini";
}

/** Resolve automatic audio chunking bounds for a provider or custom endpoint. */
export function resolveChunkConfig(
    providerName: string,
    baseUrl?: string | null,
    style?: TranscriptionStyle,
): { maxChunkSeconds?: number; chunkBitrateKbps?: number } {
    const preset = findPreset(providerName);
    if (preset?.maxChunkSeconds) {
        return {
            maxChunkSeconds: preset.maxChunkSeconds,
            chunkBitrateKbps: preset.chunkBitrateKbps,
        };
    }

    const lowerUrl = (baseUrl ?? "").toLowerCase();
    if (style === "minimax" || lowerUrl.includes("minimax")) {
        return { maxChunkSeconds: 420, chunkBitrateKbps: 32 };
    }
    if (lowerUrl.includes("z.ai") || lowerUrl.includes("bigmodel.cn")) {
        return { maxChunkSeconds: 25, chunkBitrateKbps: 64 };
    }
    if (lowerUrl.includes("xiaomimimo")) {
        return { maxChunkSeconds: 240, chunkBitrateKbps: 48 };
    }
    return {};
}

/** Whether chat-style `input_audio` should be wrapped in a `data:audio/...;base64,` URI. */
export function shouldUseAudioDataUrl(
    providerName: string,
    baseUrl?: string | null,
): boolean {
    if (findPreset(providerName)?.useAudioDataUrl) return true;
    return (baseUrl ?? "").toLowerCase().includes("xiaomimimo");
}

/** Remove leading `<think>...</think>` reasoning blocks returned by thinking models. */
export function stripReasoningTags(text: string): string {
    return text.replace(/^\s*<think>[\s\S]*?<\/think>\s*/i, "").trim();
}
