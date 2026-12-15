import {
    type MessageKey,
    translateMessage,
    type UiLocale,
} from "@/lib/i18n/messages";

export type SummaryPreset =
    | "general"
    | "meeting-notes"
    | "key-points"
    | "action-items"
    | "chapters-timeline"
    | "decisions-matrix"
    | "lecture-notes"
    | "interview-notes"
    | "one-on-one";

export interface SummaryPromptConfig {
    id: SummaryPreset;
    /** English data: persisted as the note title by the server. */
    name: string;
    description: string;
    /** Dictionary keys for `name` / `description` in the UI locale. */
    nameKey: MessageKey;
    descriptionKey: MessageKey;
    prompt: string;
    richMarkdown?: boolean;
}

export interface CustomSummaryPrompt {
    id: string;
    name: string;
    prompt: string;
    createdAt: string;
}

export interface SummaryPromptConfiguration {
    /** Preset id or custom prompt id. */
    selectedPrompt: string;
    customPrompts: CustomSummaryPrompt[];
}

export const SUMMARY_PRESETS: Record<SummaryPreset, SummaryPromptConfig> = {
    general: {
        id: "general",
        name: "General Summary",
        description: "Concise summary of any audio transcription",
        nameKey: "transcription.preset.general.name",
        descriptionKey: "transcription.preset.general.description",
        prompt: `Provide a concise summary of this audio transcription. Then extract key points and action items if any exist.

Respond in the following JSON format (no markdown, no code fences):
{
  "summary": "A concise paragraph summarizing the transcription",
  "keyPoints": ["key point 1", "key point 2"],
  "actionItems": ["action item 1", "action item 2"]
}

If there are no key points or action items, return empty arrays.

Transcription:
{transcription}`,
    },
    "meeting-notes": {
        id: "meeting-notes",
        name: "Meeting Notes",
        description:
            "Structured meeting summary with attendees, decisions, and action items",
        nameKey: "transcription.preset.meetingNotes.name",
        descriptionKey: "transcription.preset.meetingNotes.description",
        prompt: `Summarize this meeting recording. Include attendees mentioned, decisions made, and action items.

Respond in the following JSON format (no markdown, no code fences):
{
  "summary": "A structured summary of the meeting including attendees and decisions",
  "keyPoints": ["decision 1", "decision 2", "key discussion point"],
  "actionItems": ["action item with owner if mentioned", "follow-up task"]
}

If there are no key points or action items, return empty arrays.

Transcription:
{transcription}`,
    },
    "key-points": {
        id: "key-points",
        name: "Key Points",
        description: "Extract the key points as a bullet list",
        nameKey: "overview.keyPoints",
        descriptionKey: "transcription.preset.keyPoints.description",
        prompt: `Extract the key points from this transcription. Focus on the most important information, facts, and insights.

Respond in the following JSON format (no markdown, no code fences):
{
  "summary": "A brief one-sentence overview of the transcription",
  "keyPoints": ["key point 1", "key point 2", "key point 3"],
  "actionItems": []
}

Transcription:
{transcription}`,
    },
    "action-items": {
        id: "action-items",
        name: "Action Items",
        description:
            "Extract all action items, tasks, and follow-ups mentioned",
        nameKey: "overview.actionItems",
        descriptionKey: "transcription.preset.actionItems.description",
        prompt: `Extract all action items, tasks, and follow-ups mentioned in this transcription. Include who is responsible if mentioned.

Respond in the following JSON format (no markdown, no code fences):
{
  "summary": "A brief overview of what was discussed",
  "keyPoints": [],
  "actionItems": ["action item 1 (owner if known)", "task 2", "follow-up 3"]
}

If there are no action items, return an empty array but still provide a summary.

Transcription:
{transcription}`,
    },
    "chapters-timeline": {
        id: "chapters-timeline",
        name: "Chapters & Timeline",
        description:
            "Chronological chapters with clickable [mm:ss] timestamps and topic summaries",
        nameKey: "transcription.preset.chaptersTimeline.name",
        descriptionKey: "transcription.preset.chaptersTimeline.description",
        richMarkdown: true,
        prompt: `Break this audio transcription into chronological chapters with clear section headings, concise executive overview, and clickable timestamps in [mm:ss] format whenever timestamps appear in the transcription.

Respond in valid JSON (no outer code fences). Put rich Markdown inside the "summary" string (using ## headings, bullet lists, bold emphasis, and [mm:ss] timestamps from the transcription):
{
  "summary": "## Executive Overview\\n\\nBrief 2-3 sentence synthesis.\\n\\n## Chapters\\n\\n### [00:00] Chapter Title\\n- Key topic covered\\n- Notable detail or quote\\n\\n### [05:20] Next Chapter\\n- Key topic covered",
  "keyPoints": ["main takeaway 1", "main takeaway 2"],
  "actionItems": ["concrete follow-up if any"]
}

Use only timestamps that appear in the transcription (never invent timestamps if none are present). If there are no action items, return an empty array.

Transcription:
{transcription}`,
    },
    "decisions-matrix": {
        id: "decisions-matrix",
        name: "Decisions & Risks",
        description:
            "Markdown tables of decisions, owners, open questions, and risks",
        nameKey: "transcription.preset.decisionsMatrix.name",
        descriptionKey: "transcription.preset.decisionsMatrix.description",
        richMarkdown: true,
        prompt: `Analyze this recording and extract an executive summary plus Markdown tables for Decisions Made and Risks / Open Questions.

Respond in valid JSON (no outer code fences). Put rich Markdown (including GFM pipe tables) inside the "summary" string:
{
  "summary": "## Overview\\n\\nConcise summary of the discussion.\\n\\n## Decisions\\n\\n| Decision | Owner | Rationale |\\n| --- | --- | --- |\\n| ... | ... | ... |\\n\\n## Risks & Open Questions\\n\\n| Item | Impact | Next Step / Mitigation |\\n| --- | --- | --- |\\n| ... | ... | ... |",
  "keyPoints": ["key finding 1", "key finding 2"],
  "actionItems": ["owner: concrete next step"]
}

If a table has no entries from the transcript, note "None mentioned" instead of inventing facts. Cite [mm:ss] timestamps when available.

Transcription:
{transcription}`,
    },
    "lecture-notes": {
        id: "lecture-notes",
        name: "Lecture / Class Notes",
        description:
            "Structured study guide with concepts, glossary table, examples, and review questions",
        nameKey: "transcription.preset.lectureNotes.name",
        descriptionKey: "transcription.preset.lectureNotes.description",
        richMarkdown: true,
        prompt: `Turn this recording into clear, well-structured study notes suitable for review.

Respond in valid JSON (no outer code fences). Put rich Markdown inside the "summary" string:
{
  "summary": "## Topic Overview\\n\\nHigh-level summary of the lecture or talk.\\n\\n## Core Concepts\\n\\n### 1. Concept Name [mm:ss]\\n- Clear explanation\\n- Concrete example mentioned\\n\\n## Key Terms & Definitions\\n\\n| Term | Definition / Context |\\n| --- | --- |\\n| ... | ... |\\n\\n## Review Questions\\n\\n1. Question to test understanding\\n2. Question to test understanding",
  "keyPoints": ["core concept 1", "core concept 2"],
  "actionItems": ["assigned reading, homework, or follow-up topic"]
}

Include [mm:ss] timestamps from the transcription where helpful. Do not invent facts outside the transcript.

Transcription:
{transcription}`,
    },
    "interview-notes": {
        id: "interview-notes",
        name: "Interview Notes",
        description:
            "Structured interview debrief with themes, notable quotes, and evaluation table",
        nameKey: "transcription.preset.interviewNotes.name",
        descriptionKey: "transcription.preset.interviewNotes.description",
        richMarkdown: true,
        prompt: `Summarize this interview or user research conversation into a structured debrief.

Respond in valid JSON (no outer code fences). Put rich Markdown inside the "summary" string:
{
  "summary": "## Context & Participant\\n\\nWho spoke and the purpose of the interview.\\n\\n## Themes & Highlights\\n\\n### Theme 1 [mm:ss]\\n- Summary of insights\\n> Notable direct quote or paraphrase\\n\\n## Summary Matrix\\n\\n| Area | Observation | Signal |\\n| --- | --- | --- |\\n| ... | ... | ... |",
  "keyPoints": ["key insight 1", "key insight 2"],
  "actionItems": ["follow-up question or next step"]
}

Include [mm:ss] timestamps when present in the transcript. Stay strictly grounded in what was said.

Transcription:
{transcription}`,
    },
    "one-on-one": {
        id: "one-on-one",
        name: "1-on-1 Check-in",
        description:
            "Progress, blockers, feedback, and agreements table from a 1-on-1",
        nameKey: "transcription.preset.oneOnOne.name",
        descriptionKey: "transcription.preset.oneOnOne.description",
        richMarkdown: true,
        prompt: `Create structured 1-on-1 check-in notes covering progress, blockers, feedback, and agreements.

Respond in valid JSON (no outer code fences). Put rich Markdown inside the "summary" string:
{
  "summary": "## Progress & Wins\\n- ...\\n\\n## Blockers & Challenges\\n- ...\\n\\n## Feedback & Alignment\\n- ...\\n\\n## Agreements\\n\\n| Commitment | Owner | Timing |\\n| --- | --- | --- |\\n| ... | ... | ... |",
  "keyPoints": ["key update 1", "key alignment 2"],
  "actionItems": ["follow-up action with owner"]
}

Include [mm:ss] timestamps when available. Only include items grounded in the transcript.

Transcription:
{transcription}`,
    },
};

export function getSummaryPromptForPreset(preset: SummaryPreset): string {
    return SUMMARY_PRESETS[preset].prompt;
}

export function getDefaultSummaryPromptConfig(): SummaryPromptConfiguration {
    return {
        selectedPrompt: "general",
        customPrompts: [],
    };
}

/** A built-in preset's name in the UI locale. */
export function summaryPresetName(
    id: SummaryPreset,
    locale: UiLocale = "en",
): string {
    return translateMessage(locale, SUMMARY_PRESETS[id].nameKey);
}

/** A built-in preset's description in the UI locale. */
export function summaryPresetDescription(
    id: SummaryPreset,
    locale: UiLocale = "en",
): string {
    return translateMessage(locale, SUMMARY_PRESETS[id].descriptionKey);
}

export function getAllSummaryPrompts(
    config: SummaryPromptConfiguration,
    locale: UiLocale = "en",
): Array<{
    id: string;
    name: string;
    description: string;
    prompt: string;
    isPreset: boolean;
}> {
    const presets = Object.values(SUMMARY_PRESETS).map((p) => ({
        id: p.id,
        name: summaryPresetName(p.id, locale),
        description: summaryPresetDescription(p.id, locale),
        prompt: p.prompt,
        isPreset: true,
    }));

    const customs = config.customPrompts.map((p) => ({
        id: p.id,
        name: p.name,
        description: translateMessage(
            locale,
            "transcription.promptDialog.customDescription",
        ),
        prompt: p.prompt,
        isPreset: false,
    }));

    return [...presets, ...customs];
}

export interface AiOutputLanguageOption {
    code: string;
    label: string;
}

export const AI_OUTPUT_LANGUAGES: readonly AiOutputLanguageOption[] = [
    { code: "auto", label: "Auto (match transcript)" },
    { code: "en", label: "English" },
    { code: "es", label: "Spanish" },
    { code: "fr", label: "French" },
    { code: "de", label: "German" },
    { code: "it", label: "Italian" },
    { code: "pt", label: "Portuguese" },
    { code: "nl", label: "Dutch" },
    { code: "pl", label: "Polish" },
    { code: "ru", label: "Russian" },
    { code: "tr", label: "Turkish" },
    { code: "uk", label: "Ukrainian" },
    { code: "cs", label: "Czech" },
    { code: "sv", label: "Swedish" },
    { code: "da", label: "Danish" },
    { code: "no", label: "Norwegian" },
    { code: "fi", label: "Finnish" },
    { code: "el", label: "Greek" },
    { code: "ro", label: "Romanian" },
    { code: "hu", label: "Hungarian" },
    { code: "ja", label: "Japanese" },
    { code: "zh", label: "Chinese (Simplified)" },
    { code: "ko", label: "Korean" },
    { code: "ar", label: "Arabic" },
    { code: "he", label: "Hebrew" },
    { code: "hi", label: "Hindi" },
    { code: "id", label: "Indonesian" },
    { code: "vi", label: "Vietnamese" },
    { code: "th", label: "Thai" },
] as const;

const LANGUAGE_CODES = new Set(AI_OUTPUT_LANGUAGES.map((l) => l.code));

/** Validate against `AI_OUTPUT_LANGUAGES`; returns the code or null. */
export function normalizeAiOutputLanguage(value: unknown): string | null {
    if (typeof value !== "string") return null;
    return LANGUAGE_CODES.has(value) ? value : null;
}

/** Directive sentence for the model; null for `auto`/missing/unknown. */
export function getAiOutputLanguageDirective(
    code: string | null | undefined,
): string | null {
    if (!code || code === "auto") return null;
    const match = AI_OUTPUT_LANGUAGES.find((l) => l.code === code);
    if (!match) return null;
    return `IMPORTANT: Write all natural-language output in ${match.label}, regardless of the transcription's language. Keep any JSON keys in English exactly as specified.`;
}

export const MIND_MAP_PROMPT_ID = "mind-map";

export const MIND_MAP_PROMPT = `Create a clear, scannable hierarchical mind map of this audio transcription in Markdown format.

Rules:
- Start with a single level-1 heading (# Title) summarizing the central topic in 3-7 words.
- Use 4 to 6 level-2 headings (## Main Theme) for the primary branches.
- Under each branch, use 2 to 4 level-3 headings (### Subtopic) or concise bullet points (- Short key idea) of 3 to 9 words each.
- Keep every node punchy and scannable (no long paragraphs, no Markdown tables, no code blocks).
- Attach real [mm:ss] timestamps from the transcription to main branches and key subtopics whenever timestamps appear (never invent timestamps).
- Stay strictly grounded in the transcription and keep the total mind map concise (25 to 55 nodes).

Respond in valid JSON (no outer code fences) placing the hierarchical Markdown inside the "summary" field:
{
  "summary": "# Central Topic\\n\\n## Main Branch 1 [00:00]\\n- Key idea A [01:20]\\n- Key idea B [03:45]\\n\\n## Main Branch 2 [08:15]\\n### Subtopic [09:10]\\n- Supporting point",
  "keyPoints": [],
  "actionItems": []
}

Transcription:
{transcription}`;

export function getSummaryPromptById(
    id: string,
    config: SummaryPromptConfiguration,
): string | null {
    if (id === MIND_MAP_PROMPT_ID) {
        return MIND_MAP_PROMPT;
    }
    if (id in SUMMARY_PRESETS) {
        return SUMMARY_PRESETS[id as SummaryPreset].prompt;
    }

    const custom = config.customPrompts.find((p) => p.id === id);
    return custom?.prompt || null;
}

/** True for ids Riffado names itself: the built-in presets, the mind map and the Plaud import. */
export function isBuiltInSummaryPrompt(id: string): boolean {
    return id === MIND_MAP_PROMPT_ID || id === "plaud" || id in SUMMARY_PRESETS;
}

/** Human-readable tab label for a preset id or custom prompt id. */
export function getSummaryPromptLabel(
    id: string | null | undefined,
    config?: SummaryPromptConfiguration,
    locale: UiLocale = "en",
): string {
    if (!id)
        return translateMessage(locale, "transcription.preset.summaryLabel");
    if (id === MIND_MAP_PROMPT_ID) {
        return translateMessage(locale, "recording.tabMindMap");
    }
    if (id === "plaud") {
        return translateMessage(locale, "transcription.preset.plaudSummary");
    }
    if (id in SUMMARY_PRESETS) {
        return summaryPresetName(id as SummaryPreset, locale);
    }
    const custom = config?.customPrompts.find((p) => p.id === id);
    if (custom?.name) return custom.name;
    return translateMessage(locale, "transcription.preset.summaryLabel");
}

/** True when a preset expects rich Markdown formatting inside its summary field. */
export function isRichMarkdownPreset(id: string): boolean {
    if (id === MIND_MAP_PROMPT_ID) return true;
    if (id in SUMMARY_PRESETS) {
        return Boolean(SUMMARY_PRESETS[id as SummaryPreset].richMarkdown);
    }
    return false;
}

/**
 * Validate an untrusted `summaryPrompt` payload before it's encrypted and
 * stored. Only shape is checked (strings where expected, array of
 * well-formed custom-prompt entries) -- this is user-owned settings data,
 * not a cross-user boundary, but a malformed value would otherwise be
 * silently encrypted and only surface as a broken dropdown or a crash in
 * `getAllSummaryPrompts` on the next read.
 */
export function isValidSummaryPromptConfig(
    value: unknown,
): value is SummaryPromptConfiguration {
    if (typeof value !== "object" || value === null) return false;
    const config = value as Record<string, unknown>;
    if (typeof config.selectedPrompt !== "string") return false;
    if (!Array.isArray(config.customPrompts)) return false;
    return config.customPrompts.every(
        (p) =>
            typeof p === "object" &&
            p !== null &&
            typeof (p as Record<string, unknown>).id === "string" &&
            typeof (p as Record<string, unknown>).name === "string" &&
            typeof (p as Record<string, unknown>).prompt === "string" &&
            typeof (p as Record<string, unknown>).createdAt === "string",
    );
}
