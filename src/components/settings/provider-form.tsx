"use client";

import type * as React from "react";
import { useEffect, useId, useRef, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import {
    Checkbox,
    dialogInputClass,
    InfoNote,
    monoInputClass,
} from "@/components/settings/form-controls";
import { credentialsInOrder } from "@/components/settings/provider-actions";
import { SettingsSelectTrigger } from "@/components/settings/settings-select";
import type { Provider } from "@/components/settings-sections/providers-section";
import { touchTargetClass } from "@/components/ui/button";
import { Field, FieldInput } from "@/components/ui/field";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectValue,
} from "@/components/ui/select";
import {
    isLocalPreset,
    type ProviderPreset,
    supportsEnhancement,
    type TranscriptionStyle,
} from "@/lib/ai/provider-presets";
import {
    type MessageKey,
    translateMessage,
    type UiLocale,
} from "@/lib/i18n/messages";
import { cn } from "@/lib/utils";

/** Preset name of the "Another service" choice. */
export const CUSTOM_PRESET = "Custom";

/** Two-letter mark and the tile description's message for each preset. */
const PRESET_TILES: Record<string, { mark: string; description: MessageKey }> =
    {
        OpenAI: { mark: "OA", description: "providers.preset.openai" },
        Groq: { mark: "GQ", description: "providers.preset.groq" },
        "Together AI": { mark: "TA", description: "providers.preset.together" },
        OpenRouter: {
            mark: "OR",
            description: "providers.preset.openrouter",
        },
        MiniMax: { mark: "MM", description: "providers.preset.minimax" },
        "Zhipu GLM": { mark: "GL", description: "providers.preset.zhipu" },
        "Xiaomi MiMo": { mark: "MI", description: "providers.preset.mimo" },
        "Google Gemini": {
            mark: "GE",
            description: "providers.preset.gemini",
        },
        ElevenLabs: {
            mark: "EL",
            description: "providers.preset.elevenlabs",
        },
        "LM Studio": { mark: "LM", description: "providers.preset.local" },
        Ollama: { mark: "OL", description: "providers.preset.local" },
    };

const TRANSCRIPTION_STYLE_OPTIONS: ReadonlyArray<{
    value: TranscriptionStyle;
    /** Message key for a label with words, or null when `plain` is shown as-is. */
    label: MessageKey | null;
    /** A brand and its endpoint path, which have nothing to translate. */
    plain?: string;
}> = [
    {
        value: "whisper",
        label: null,
        plain: "Whisper (/audio/transcriptions)",
    },
    { value: "chat", label: "providers.form.styleChatAudio" },
    { value: "minimax", label: null, plain: "MiniMax (/speech_to_text)" },
    { value: "gemini", label: null, plain: "Google Gemini" },
    { value: "elevenlabs", label: null, plain: "ElevenLabs Scribe" },
];

const CUSTOM_ENHANCEMENT_SENTINEL = "__custom_enhancement__";

/** Dropdown for selecting how audio is sent for transcription. */
export function TranscriptionStyleSelect({
    value,
    onChange,
    disabled,
    error,
}: {
    value: TranscriptionStyle;
    onChange: (value: TranscriptionStyle) => void;
    disabled?: boolean;
    error?: string | null;
}) {
    const { t } = useI18n();
    const fieldId = useId();
    return (
        <Field
            label={t("providers.form.styleLabel")}
            id={fieldId}
            error={error ?? undefined}
        >
            <Select
                value={value}
                onValueChange={(next) => onChange(next as TranscriptionStyle)}
                disabled={disabled}
            >
                <SettingsSelectTrigger
                    id={fieldId}
                    aria-invalid={error ? true : undefined}
                    className="h-10 w-full rounded-[var(--radius-inner)] border-input text-small font-normal data-[size=default]:h-10"
                >
                    <SelectValue
                        placeholder={t("providers.form.stylePlaceholder")}
                    />
                </SettingsSelectTrigger>
                <SelectContent>
                    {TRANSCRIPTION_STYLE_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                            {option.label ? t(option.label) : option.plain}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </Field>
    );
}

/** Picker/input for the separate chat model used for summaries and titles. */
export function EnhancementModelPicker({
    preset,
    value,
    onChange,
    disabled,
}: {
    preset: ProviderPreset | undefined;
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
}) {
    const { t } = useI18n();
    const fieldId = useId();
    const options = preset?.knownEnhancementModels ?? [];
    const hasOptions = options.length > 0;
    const providerName = preset?.name ?? "";
    const [useCustom, setUseCustom] = useState(false);

    // biome-ignore lint/correctness/useExhaustiveDependencies: reset when switching presets
    useEffect(() => {
        setUseCustom(false);
    }, [providerName]);

    useEffect(() => {
        if (!hasOptions) {
            setUseCustom(false);
            return;
        }
        if (value && !options.includes(value)) {
            setUseCustom(true);
        }
    }, [hasOptions, options, value]);

    const handleSelectChange = (selected: string) => {
        if (selected === CUSTOM_ENHANCEMENT_SENTINEL) {
            setUseCustom(true);
            onChange("");
            return;
        }
        setUseCustom(false);
        onChange(selected);
    };

    return (
        <Field label={t("providers.form.enhancementLabel")} id={fieldId}>
            {hasOptions && !useCustom ? (
                <Select
                    value={value || undefined}
                    onValueChange={handleSelectChange}
                    disabled={disabled}
                >
                    <SettingsSelectTrigger
                        id={fieldId}
                        className="h-10 w-full rounded-[var(--radius-inner)] border-input font-mono text-small font-normal data-[size=default]:h-10"
                    >
                        <SelectValue
                            placeholder={t(
                                "providers.form.enhancementPlaceholder",
                            )}
                        />
                    </SettingsSelectTrigger>
                    <SelectContent>
                        {options.map((modelId) => (
                            <SelectItem key={modelId} value={modelId}>
                                {modelId}
                            </SelectItem>
                        ))}
                        <SelectItem value={CUSTOM_ENHANCEMENT_SENTINEL}>
                            {t("providers.form.typeModelName")}
                        </SelectItem>
                    </SelectContent>
                </Select>
            ) : (
                <div className="flex flex-col gap-1.5">
                    <FieldInput
                        id={fieldId}
                        type="text"
                        autoComplete="off"
                        spellCheck={false}
                        placeholder={
                            preset?.defaultEnhancementModel ||
                            "gpt-4o-mini, MiniMax-M4, glm-4.5"
                        }
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                        disabled={disabled}
                        className={cn(dialogInputClass, monoInputClass)}
                    />
                    {hasOptions && (
                        <button
                            type="button"
                            className="w-fit text-small text-subtle underline-offset-2 outline-none hover:text-strong hover:underline focus-visible:underline"
                            onClick={() => {
                                setUseCustom(false);
                                onChange(options[0] ?? "");
                            }}
                        >
                            {t("providers.form.pickFromList")}
                        </button>
                    )}
                </div>
            )}
        </Field>
    );
}

/** Tile copy for a preset; unknown names get their first two letters. */
export function presetTile(
    name: string,
    locale: UiLocale = "en",
): {
    mark: string;
    description: string;
} {
    const tile = PRESET_TILES[name];
    return tile
        ? {
              mark: tile.mark,
              description: translateMessage(locale, tile.description),
          }
        : {
              mark: name.slice(0, 2).toUpperCase(),
              description: "",
          };
}

/**
 * The add dialog's preset grid: cloud services, then servers you run
 * (hidden on hosted, where the app can't reach them). "Another service"
 * (`Custom`) is its own row and not part of either group.
 */
export function groupPresets(presets: readonly ProviderPreset[]): {
    cloud: ProviderPreset[];
    local: ProviderPreset[];
    custom: ProviderPreset | undefined;
} {
    return {
        cloud: presets.filter(
            (p) => !isLocalPreset(p.name) && p.name !== CUSTOM_PRESET,
        ),
        local: presets.filter((p) => isLocalPreset(p.name)),
        custom: presets.find((p) => p.name === CUSTOM_PRESET),
    };
}

/** An address as people read it: no scheme, no trailing slash. */
export function displayAddress(baseUrl: string): string {
    return baseUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

/**
 * The provider that writes summaries and titles, matching
 * `generate-summary`: the flagged default if it can chat, otherwise the
 * oldest provider that can.
 */
export function summariesProviderId(providers: Provider[]): string | undefined {
    const capable = credentialsInOrder(providers).filter((p) =>
        supportsEnhancement(p.provider),
    );
    return (capable.find((p) => p.isDefaultEnhancement) ?? capable[0])?.id;
}

/** Name of the transcription default, if any (a credential or Mynah). */
function transcriptionDefaultName(
    providers: Provider[],
    excludeId?: string,
): string | null {
    const current = providers.find(
        (p) => p.isDefaultTranscription && p.id !== excludeId,
    );
    return current?.provider ?? null;
}

function summariesDefaultName(
    providers: Provider[],
    excludeId?: string,
): string | null {
    const id = summariesProviderId(providers);
    if (!id || id === excludeId) return null;
    return providers.find((p) => p.id === id)?.provider ?? null;
}

/**
 * The line under "Transcription" / "Summaries and titles" in the Use it
 * for list: what ticking (or unticking) the box does to the defaults.
 */
export function defaultChangeLine(
    {
        checked,
        isCurrent,
        otherDefault,
    }: {
        checked: boolean;
        /** This provider is the default for this use right now. */
        isCurrent: boolean;
        /** Name of the provider that is the default now, if another one. */
        otherDefault: string | null;
    },
    locale: UiLocale = "en",
): string {
    if (isCurrent) {
        return translateMessage(
            locale,
            checked
                ? "providers.form.yourDefault"
                : "providers.form.stopsBeingDefault",
        );
    }
    if (otherDefault) {
        return translateMessage(locale, "providers.form.replacesDefault", {
            name: otherDefault,
        });
    }
    return translateMessage(locale, "providers.form.becomesDefault");
}

/**
 * What the confirm dialog says stops working when `provider` is deleted.
 * Transcription falls back to Mynah when the plan includes it; summaries
 * move to the oldest other provider that can write them.
 */
export function providerRemovalCopy(
    provider: Provider,
    providers: Provider[],
    locale: UiLocale = "en",
): string {
    const transcribes = provider.isDefaultTranscription;
    const summarizes = summariesProviderId(providers) === provider.id;
    const rest = providers.filter((p) => p.id !== provider.id);
    const mynah = rest.find((p) => p.managed === true && p.available);
    const nextSummaries = summariesDefaultName(rest);

    const parts: string[] = [];
    if (transcribes && summarizes && !mynah && !nextSummaries) {
        parts.push(translateMessage(locale, "providers.form.removalBoth"));
    } else {
        if (transcribes) {
            parts.push(
                mynah
                    ? translateMessage(
                          locale,
                          "providers.form.removalTranscriptionMynah",
                          { name: mynah.provider },
                      )
                    : translateMessage(
                          locale,
                          "providers.form.removalTranscription",
                      ),
            );
        }
        if (summarizes) {
            parts.push(
                nextSummaries
                    ? translateMessage(
                          locale,
                          "providers.form.removalSummariesMove",
                          { name: nextSummaries },
                      )
                    : translateMessage(
                          locale,
                          "providers.form.removalSummaries",
                      ),
            );
        }
    }
    if (parts.length === 0) {
        parts.push(translateMessage(locale, "providers.form.removalNothing"));
    }
    return `${parts.join(" ")} ${translateMessage(locale, "providers.form.removalStays")}`;
}

/** Copy for the "What gets sent" note, following the ticked uses. */
export function whatGetsSent(
    {
        transcription,
        summaries,
        onYourServer,
    }: {
        transcription: boolean;
        summaries: boolean;
        /** LM Studio, Ollama or another service you point at. */
        onYourServer: boolean;
    },
    locale: UiLocale = "en",
): string {
    const what = translateMessage(
        locale,
        transcription && summaries
            ? "providers.form.sentBoth"
            : transcription
              ? "providers.form.sentTranscription"
              : summaries
                ? "providers.form.sentSummaries"
                : "providers.form.sentNothing",
    );
    const tail = translateMessage(
        locale,
        onYourServer
            ? "providers.form.sentLocalTail"
            : "providers.form.sentKeyTail",
    );
    return `${what} ${tail}`;
}

/**
 * "Use it for": transcription and summaries as two checkbox rows, each
 * with a line saying what happens to the current default.
 */
export function UseItForRows({
    providerName,
    providers,
    providerId,
    transcription,
    summaries,
    onTranscriptionChange,
    onSummariesChange,
    disabled,
}: {
    providerName: string;
    /** The user's providers, to name the default being replaced. */
    providers: Provider[];
    /** Set when editing a saved provider. */
    providerId?: string;
    transcription: boolean;
    summaries: boolean;
    onTranscriptionChange: (checked: boolean) => void;
    onSummariesChange: (checked: boolean) => void;
    disabled?: boolean;
}) {
    const { t, locale } = useI18n();
    const current = providerId
        ? providers.find((p) => p.id === providerId)
        : undefined;
    const canSummarize = supportsEnhancement(providerName);
    const summariesIsCurrent =
        providerId !== undefined &&
        summariesProviderId(providers) === providerId;
    const summariesLocked =
        summariesIsCurrent &&
        summariesProviderId(
            providers.map((p) =>
                p.id === providerId ? { ...p, isDefaultEnhancement: false } : p,
            ),
        ) === providerId;
    return (
        <fieldset className="flex min-w-0 flex-col gap-1.5">
            <legend className="mb-1.5 text-sm leading-5 font-medium text-strong">
                {t("providers.form.useItFor")}
            </legend>
            <div className="squircle flex flex-col divide-y divide-border rounded-[var(--radius-control)] border border-border">
                <UseRow
                    title={t("settings.nav.transcription")}
                    line={defaultChangeLine(
                        {
                            checked: transcription,
                            isCurrent: current?.isDefaultTranscription === true,
                            otherDefault: transcriptionDefaultName(
                                providers,
                                providerId,
                            ),
                        },
                        locale,
                    )}
                    checked={transcription}
                    onCheckedChange={onTranscriptionChange}
                    disabled={disabled}
                />
                <UseRow
                    title={t("providers.form.summariesAndTitles")}
                    line={
                        !canSummarize
                            ? t("providers.form.transcribesOnlyName", {
                                  name: providerName,
                              })
                            : summariesLocked
                              ? t("providers.form.summariesLocked")
                              : defaultChangeLine(
                                    {
                                        checked: summaries,
                                        isCurrent: summariesIsCurrent,
                                        otherDefault: summariesDefaultName(
                                            providers,
                                            providerId,
                                        ),
                                    },
                                    locale,
                                )
                    }
                    checked={canSummarize && (summaries || summariesLocked)}
                    onCheckedChange={onSummariesChange}
                    disabled={disabled || !canSummarize || summariesLocked}
                />
            </div>
        </fieldset>
    );
}

function UseRow({
    title,
    line,
    checked,
    onCheckedChange,
    disabled,
}: {
    title: string;
    line: string;
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
    disabled?: boolean;
}) {
    const id = useId();
    return (
        <label
            htmlFor={id}
            className={cn(
                "flex items-center gap-3 py-3 pr-3 pl-3.5 select-none",
                disabled ? "cursor-default" : "cursor-pointer",
            )}
        >
            <Checkbox
                id={id}
                checked={checked}
                onCheckedChange={(value) => onCheckedChange(value === true)}
                disabled={disabled}
                aria-describedby={`${id}-line`}
            />
            <span
                className={cn(
                    "flex min-w-0 flex-col gap-px",
                    disabled && "opacity-60",
                )}
            >
                <span className="text-ui leading-5 font-medium text-strong">
                    {title}
                </span>
                <span
                    id={`${id}-line`}
                    className="text-xs leading-4 text-muted-foreground"
                >
                    {line}
                </span>
            </span>
        </label>
    );
}

/**
 * A preset's address as a quiet line with Change; Change (or an error on
 * the address) turns it into a field. Empty means the provider's own
 * default endpoint.
 */
export function AddressRow({
    value,
    onChange,
    error,
    hint,
    disabled,
}: {
    value: string;
    onChange: (value: string) => void;
    error?: string | null;
    hint?: React.ReactNode;
    disabled?: boolean;
}) {
    const { t } = useI18n();
    const [editing, setEditing] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const open = editing || Boolean(error);

    useEffect(() => {
        if (error) setEditing(true);
    }, [error]);

    if (!open) {
        return (
            <div className="flex items-center gap-3">
                <span className="w-16 shrink-0 text-small text-muted-foreground">
                    {t("providers.form.address")}
                </span>
                <span className="min-w-0 flex-1 truncate font-mono text-xs leading-4 text-subtle">
                    {value
                        ? displayAddress(value)
                        : t("providers.form.addressDefault")}
                </span>
                <button
                    type="button"
                    onClick={() => {
                        setEditing(true);
                        requestAnimationFrame(() => inputRef.current?.focus());
                    }}
                    disabled={disabled}
                    className={cn(
                        "squircle relative -mr-2 rounded-[var(--radius-small)] px-2 py-1 text-small font-medium text-strong outline-none select-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50",
                        touchTargetClass,
                    )}
                >
                    {t("providers.form.change")}
                </button>
            </div>
        );
    }

    return (
        <Field
            label={t("providers.form.address")}
            error={error ?? undefined}
            hint={hint}
        >
            <FieldInput
                ref={inputRef}
                type="url"
                inputMode="url"
                autoComplete="off"
                spellCheck={false}
                placeholder="https://api.example.com/v1"
                value={value}
                disabled={disabled}
                onChange={(e) => onChange(e.target.value)}
                className={cn(dialogInputClass, monoInputClass)}
            />
        </Field>
    );
}

/** The "What gets sent" note for a provider form. */
export function WhatGetsSentNote({
    providerName,
    transcription,
    summaries,
}: {
    providerName: string;
    transcription: boolean;
    summaries: boolean;
}) {
    const { t, locale } = useI18n();
    const onYourServer =
        isLocalPreset(providerName) || providerName === CUSTOM_PRESET;
    return (
        <InfoNote
            title={
                providerName === CUSTOM_PRESET
                    ? t("providers.form.whatGetsSentService")
                    : t("providers.form.whatGetsSentTo", { name: providerName })
            }
        >
            {whatGetsSent({ transcription, summaries, onYourServer }, locale)}
        </InfoNote>
    );
}
