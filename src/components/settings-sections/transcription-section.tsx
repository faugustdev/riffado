"use client";

import { KeyRound, Monitor, Server } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { languageName } from "@/components/recording/format";
import {
    summaryProviderStateFor,
    transcriptionProviderStateFor,
} from "@/components/recording/summary-provider";
import {
    OptionCard,
    OptionCardGroup,
    OptionCardPanel,
} from "@/components/settings/option-card";
import {
    credentialsInOrder,
    fetchProviders,
    isLocalProvider,
    providerSummaryLine,
    saveDefaultTranscription,
} from "@/components/settings/provider-actions";
import { SettingsGroup } from "@/components/settings/section-header";
import { SettingsCard } from "@/components/settings/settings-card";
import { SettingsSelectTrigger } from "@/components/settings/settings-select";
import {
    SettingsRow,
    SettingsRows,
    SettingsRowsSkeleton,
    ToggleRow,
} from "@/components/settings/toggle-row";
import type { Provider } from "@/components/settings-sections/providers-section";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectValue,
} from "@/components/ui/select";
import { useSettings } from "@/hooks/use-settings";
import type { UiLocale } from "@/lib/i18n/messages";
import { toast } from "@/lib/toast";

// ISO-639-1 codes from Whisper's supported-languages list. Sticking to
// languages with non-trivial user populations to keep the dropdown
// scannable. Auto-detect already covers everything Whisper handles —
// these entries just let users force a language for noisy recordings
// or when auto-detect mis-routes (Slavic / Romance neighbours). `null`
// is auto-detect.
const languageOptions: ReadonlyArray<string | null> = [
    null,
    "en",
    "es",
    "fr",
    "de",
    "it",
    "pt",
    "nl",
    "sv",
    "da",
    "no",
    "fi",
    "pl",
    "cs",
    "uk",
    "ru",
    "ro",
    "hu",
    "el",
    "tr",
    "ar",
    "he",
    "hi",
    "id",
    "vi",
    "th",
    "zh",
    "ja",
    "ko",
];

const qualityOptions = [
    {
        value: "fast",
        labelKey: "transcription.quality.fast",
        descriptionKey: "transcription.quality.fastDescription",
    },
    {
        value: "balanced",
        labelKey: "transcription.quality.balanced",
        descriptionKey: "transcription.quality.balancedDescription",
    },
    {
        value: "accurate",
        labelKey: "transcription.quality.accurate",
        descriptionKey: "transcription.quality.accurateDescription",
    },
] as const;

type Translate = ReturnType<typeof useI18n>["t"];

function formatIncludedSeconds(
    seconds: number | undefined,
    t: Translate,
): string {
    if (!seconds) return t("transcription.provider.includedUnlimited");
    return t("transcription.provider.includedHours", {
        hours: Math.round(seconds / 3600),
    });
}

/** Start of the line that replaces settings hidden until a provider exists. */
function missingProviderLead(
    canTranscribe: boolean,
    canWriteTitles: boolean,
    t: Translate,
): string {
    if (!canTranscribe && !canWriteTitles) {
        return t("transcription.provider.missingBoth");
    }
    if (!canTranscribe) {
        return t("transcription.provider.missingTranscription");
    }
    return t("transcription.provider.missingTitles");
}

/** Dropdown label for a Whisper language code; `null` (or unknown) is auto-detect. */
function languageOptionLabel(
    code: string | null,
    t: Translate,
    locale: UiLocale,
): string {
    if (code === null || !languageOptions.includes(code)) {
        return t("transcription.defaults.detectLanguage");
    }
    return languageName(code, locale);
}

interface TranscriptionSectionProps {
    /** The shared provider list (also managed on AI for summaries); null while loading. */
    providers: Provider[] | null;
    /** Receives the list re-read after the transcription default changes. */
    onProvidersChange: (providers: Provider[]) => void;
}

/**
 * Which provider transcribes, as option cards over the shared provider
 * list, plus the transcription defaults. Providers are added and edited
 * on AI for summaries; the "Your own provider" card links there.
 */
export function TranscriptionSection({
    providers,
    onProvidersChange,
}: TranscriptionSectionProps) {
    const { t, locale } = useI18n();
    const { isLoadingSettings, isSavingSettings, setIsLoadingSettings } =
        useSettings();
    const [isSaving, setIsSaving] = useState(false);
    const [autoTranscribe, setAutoTranscribe] = useState(false);
    const [defaultTranscriptionLanguage, setDefaultTranscriptionLanguage] =
        useState<string | null>(null);
    const [transcriptionQuality, setTranscriptionQuality] =
        useState("balanced");
    const [speakerDiarization, setSpeakerDiarization] = useState(true);
    const [diarizationSpeakerCount, setDiarizationSpeakerCount] = useState<
        number | null
    >(null);
    const [autoGenerateTitle, setAutoGenerateTitle] = useState(true);
    const [syncTitleToPlaud, setSyncTitleToPlaud] = useState(false);
    const [importPlaudContent, setImportPlaudContent] = useState(false);
    const [transcriptMode, setTranscriptMode] = useState("plaud_only");
    const [preferredTranscriptSource, setPreferredTranscriptSource] =
        useState("plaud");
    const pendingChangesRef = useRef<Map<string, unknown>>(new Map());

    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const response = await fetch("/api/settings/user");
                if (response.ok) {
                    const data = await response.json();
                    setAutoTranscribe(data.autoTranscribe ?? false);
                    setDefaultTranscriptionLanguage(
                        data.defaultTranscriptionLanguage ?? null,
                    );
                    setTranscriptionQuality(
                        data.transcriptionQuality ?? "balanced",
                    );
                    setSpeakerDiarization(data.speakerDiarization ?? true);
                    setDiarizationSpeakerCount(
                        data.diarizationSpeakerCount ?? null,
                    );
                    setAutoGenerateTitle(data.autoGenerateTitle ?? true);
                    setSyncTitleToPlaud(data.syncTitleToPlaud ?? false);
                    setImportPlaudContent(data.importPlaudContent ?? false);
                    setTranscriptMode(data.transcriptMode ?? "plaud_only");
                    setPreferredTranscriptSource(
                        data.preferredTranscriptSource ?? "plaud",
                    );
                }
            } catch (error) {
                console.error("Failed to fetch settings:", error);
            } finally {
                setIsLoadingSettings(false);
            }
        };
        fetchSettings();
    }, [setIsLoadingSettings]);

    const handleSelectProvider = (providerId: string) => {
        if (!providers) return;
        const previous = providers;
        onProvidersChange(
            providers.map((p) => ({
                ...p,
                isDefaultTranscription: p.id === providerId,
            })),
        );
        void (async () => {
            try {
                await saveDefaultTranscription(providerId);
                onProvidersChange(await fetchProviders());
            } catch (e) {
                onProvidersChange(previous);
                toast.error(
                    e instanceof Error
                        ? e.message
                        : t("transcription.provider.updateDefaultFailed"),
                );
            }
        })();
    };

    const handleAutoTranscribeChange = async (checked: boolean) => {
        const previous = autoTranscribe;
        setAutoTranscribe(checked);
        pendingChangesRef.current.set("autoTranscribe", previous);

        setIsSaving(true);
        try {
            const response = await fetch("/api/settings/user", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ autoTranscribe: checked }),
            });

            if (!response.ok) {
                throw new Error("Failed to save settings");
            }

            pendingChangesRef.current.delete("autoTranscribe");
        } catch {
            setAutoTranscribe(previous);
            pendingChangesRef.current.delete("autoTranscribe");
            toast.error(t("settings.display.saveError"));
        } finally {
            setIsSaving(false);
        }
    };

    const handleImportSettingChange = async (updates: {
        importPlaudContent?: boolean;
        transcriptMode?: string;
        preferredTranscriptSource?: string;
    }) => {
        const prev = {
            importPlaudContent,
            transcriptMode,
            preferredTranscriptSource,
        };
        if (updates.importPlaudContent !== undefined) {
            setImportPlaudContent(updates.importPlaudContent);
        }
        if (updates.transcriptMode !== undefined) {
            setTranscriptMode(updates.transcriptMode);
        }
        if (updates.preferredTranscriptSource !== undefined) {
            setPreferredTranscriptSource(updates.preferredTranscriptSource);
        }

        setIsSaving(true);
        try {
            const response = await fetch("/api/settings/user", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(updates),
            });
            if (!response.ok) {
                throw new Error("Failed to save settings");
            }
        } catch {
            setImportPlaudContent(prev.importPlaudContent);
            setTranscriptMode(prev.transcriptMode);
            setPreferredTranscriptSource(prev.preferredTranscriptSource);
            toast.error(t("settings.display.saveError"));
        } finally {
            setIsSaving(false);
        }
    };

    const handleTranscriptionSettingChange = async (updates: {
        defaultTranscriptionLanguage?: string | null;
        transcriptionQuality?: string;
        speakerDiarization?: boolean;
        diarizationSpeakerCount?: number | null;
        autoGenerateTitle?: boolean;
        syncTitleToPlaud?: boolean;
    }) => {
        if (updates.defaultTranscriptionLanguage !== undefined) {
            const previous = defaultTranscriptionLanguage;
            setDefaultTranscriptionLanguage(
                updates.defaultTranscriptionLanguage,
            );
            pendingChangesRef.current.set(
                "defaultTranscriptionLanguage",
                previous,
            );
        }
        if (updates.transcriptionQuality !== undefined) {
            const previous = transcriptionQuality;
            setTranscriptionQuality(updates.transcriptionQuality);
            pendingChangesRef.current.set("transcriptionQuality", previous);
        }
        if (updates.speakerDiarization !== undefined) {
            const previous = speakerDiarization;
            setSpeakerDiarization(updates.speakerDiarization);
            pendingChangesRef.current.set("speakerDiarization", previous);
        }
        if (updates.diarizationSpeakerCount !== undefined) {
            const previous = diarizationSpeakerCount;
            setDiarizationSpeakerCount(updates.diarizationSpeakerCount);
            pendingChangesRef.current.set("diarizationSpeakerCount", previous);
        }
        if (updates.autoGenerateTitle !== undefined) {
            const previous = autoGenerateTitle;
            setAutoGenerateTitle(updates.autoGenerateTitle);
            pendingChangesRef.current.set("autoGenerateTitle", previous);
        }
        if (updates.syncTitleToPlaud !== undefined) {
            const previous = syncTitleToPlaud;
            setSyncTitleToPlaud(updates.syncTitleToPlaud);
            pendingChangesRef.current.set("syncTitleToPlaud", previous);
        }

        setIsSaving(true);
        try {
            const response = await fetch("/api/settings/user", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(updates),
            });

            if (!response.ok) {
                throw new Error("Failed to save settings");
            }

            if (updates.defaultTranscriptionLanguage !== undefined) {
                pendingChangesRef.current.delete(
                    "defaultTranscriptionLanguage",
                );
            }
            if (updates.transcriptionQuality !== undefined) {
                pendingChangesRef.current.delete("transcriptionQuality");
            }
            if (updates.speakerDiarization !== undefined) {
                pendingChangesRef.current.delete("speakerDiarization");
            }
            if (updates.diarizationSpeakerCount !== undefined) {
                pendingChangesRef.current.delete("diarizationSpeakerCount");
            }
            if (updates.autoGenerateTitle !== undefined) {
                pendingChangesRef.current.delete("autoGenerateTitle");
            }
            if (updates.syncTitleToPlaud !== undefined) {
                pendingChangesRef.current.delete("syncTitleToPlaud");
            }
        } catch {
            if (updates.defaultTranscriptionLanguage !== undefined) {
                const previous = pendingChangesRef.current.get(
                    "defaultTranscriptionLanguage",
                );
                if (
                    previous !== undefined &&
                    (typeof previous === "string" || previous === null)
                ) {
                    setDefaultTranscriptionLanguage(previous);
                    pendingChangesRef.current.delete(
                        "defaultTranscriptionLanguage",
                    );
                }
            }
            if (updates.transcriptionQuality !== undefined) {
                const previous = pendingChangesRef.current.get(
                    "transcriptionQuality",
                );
                if (previous !== undefined && typeof previous === "string") {
                    setTranscriptionQuality(previous);
                    pendingChangesRef.current.delete("transcriptionQuality");
                }
            }
            if (updates.speakerDiarization !== undefined) {
                const previous =
                    pendingChangesRef.current.get("speakerDiarization");
                if (previous !== undefined && typeof previous === "boolean") {
                    setSpeakerDiarization(previous);
                    pendingChangesRef.current.delete("speakerDiarization");
                }
            }
            if (updates.diarizationSpeakerCount !== undefined) {
                const previous = pendingChangesRef.current.get(
                    "diarizationSpeakerCount",
                );
                if (
                    previous !== undefined &&
                    (typeof previous === "number" || previous === null)
                ) {
                    setDiarizationSpeakerCount(previous);
                    pendingChangesRef.current.delete("diarizationSpeakerCount");
                }
            }
            if (updates.autoGenerateTitle !== undefined) {
                const previous =
                    pendingChangesRef.current.get("autoGenerateTitle");
                if (previous !== undefined && typeof previous === "boolean") {
                    setAutoGenerateTitle(previous);
                    pendingChangesRef.current.delete("autoGenerateTitle");
                }
            }
            if (updates.syncTitleToPlaud !== undefined) {
                const previous =
                    pendingChangesRef.current.get("syncTitleToPlaud");
                if (previous !== undefined && typeof previous === "boolean") {
                    setSyncTitleToPlaud(previous);
                    pendingChangesRef.current.delete("syncTitleToPlaud");
                }
            }
            toast.error(t("settings.display.saveError"));
        } finally {
            setIsSaving(false);
        }
    };

    const disabled = isSavingSettings || isSaving;
    const managed = providers?.find((p) => p.managed === true) ?? null;
    const credentials = providers ? credentialsInOrder(providers) : [];
    const selectedId = providers?.find((p) => p.isDefaultTranscription)?.id;
    const canTranscribe =
        transcriptionProviderStateFor(providers) !== "missing";
    const canWriteTitles = summaryProviderStateFor(providers) !== "missing";
    const selectedQuality = qualityOptions.find(
        (opt) => opt.value === transcriptionQuality,
    );

    return (
        <div className="flex flex-col gap-11">
            <SettingsGroup>
                {providers === null ? (
                    <output
                        className="squircle block h-27 animate-pulse rounded-[var(--radius-card)] border border-border bg-surface"
                        aria-busy="true"
                        aria-label={t("transcription.provider.loadingAria")}
                    />
                ) : managed || credentials.length > 0 ? (
                    <OptionCardGroup
                        label={t("transcription.provider.groupLabel")}
                        value={selectedId}
                        onValueChange={handleSelectProvider}
                    >
                        {managed && (
                            <OptionCard
                                value={managed.id}
                                selected={managed.isDefaultTranscription}
                                icon={Server}
                                title={managed.provider}
                                description={
                                    managed.available === false
                                        ? t("transcription.provider.notInPlan")
                                        : t(
                                              "transcription.provider.includedInPlan",
                                          )
                                }
                                disabled={managed.available === false}
                                onSelect={handleSelectProvider}
                            >
                                <OptionCardPanel>
                                    {formatIncludedSeconds(
                                        managed.includedSeconds,
                                        t,
                                    )}
                                </OptionCardPanel>
                            </OptionCard>
                        )}
                        {credentials.map((provider) => (
                            <OptionCard
                                key={provider.id}
                                value={provider.id}
                                selected={provider.isDefaultTranscription}
                                icon={
                                    isLocalProvider(provider)
                                        ? Monitor
                                        : KeyRound
                                }
                                title={provider.provider}
                                description={
                                    providerSummaryLine(provider) ??
                                    t("transcription.provider.audioSent")
                                }
                                onSelect={handleSelectProvider}
                            />
                        ))}
                    </OptionCardGroup>
                ) : null}
                {providers !== null && credentials.length === 0 ? (
                    <SettingsCard
                        title={t("transcription.provider.ownTitle")}
                        description={t("transcription.provider.ownDescription")}
                        action={
                            <Button asChild variant="quiet" size="compact">
                                <a href="#providers">
                                    {t("transcript.addProvider")}
                                </a>
                            </Button>
                        }
                    />
                ) : (
                    <p className="text-ui text-subtle">
                        {t("transcription.provider.summariesShare")}{" "}
                        <a
                            href="#providers"
                            className="font-medium text-strong underline-offset-4 hover:underline"
                        >
                            {t("transcription.provider.addOrEdit")}
                        </a>
                    </p>
                )}
            </SettingsGroup>

            {isLoadingSettings ? (
                <SettingsRowsSkeleton rows={5} />
            ) : (
                <>
                    <div className="flex flex-col gap-3">
                        <SettingsRows>
                            {canTranscribe ? (
                                <ToggleRow
                                    id="auto-transcribe"
                                    label={t(
                                        "transcription.defaults.autoTranscribeLabel",
                                    )}
                                    description={t(
                                        "transcription.defaults.autoTranscribeDescription",
                                    )}
                                    checked={autoTranscribe}
                                    onCheckedChange={handleAutoTranscribeChange}
                                    disabled={disabled}
                                />
                            ) : null}
                            <SettingsRow
                                label={t("nav.language")}
                                description={t(
                                    "transcription.defaults.languageDescription",
                                )}
                                controlId="transcription-language"
                                control={
                                    <Select
                                        value={
                                            defaultTranscriptionLanguage ||
                                            "auto"
                                        }
                                        onValueChange={(value) => {
                                            const lang =
                                                value === "auto" ? null : value;
                                            setDefaultTranscriptionLanguage(
                                                lang,
                                            );
                                            handleTranscriptionSettingChange({
                                                defaultTranscriptionLanguage:
                                                    lang,
                                            });
                                        }}
                                        disabled={disabled}
                                    >
                                        <SettingsSelectTrigger id="transcription-language">
                                            <SelectValue>
                                                {languageOptionLabel(
                                                    defaultTranscriptionLanguage,
                                                    t,
                                                    locale,
                                                )}
                                            </SelectValue>
                                        </SettingsSelectTrigger>
                                        <SelectContent align="end">
                                            {languageOptions.map((code) => (
                                                <SelectItem
                                                    key={code || "auto"}
                                                    value={code || "auto"}
                                                >
                                                    {languageOptionLabel(
                                                        code,
                                                        t,
                                                        locale,
                                                    )}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                }
                            />
                            <ToggleRow
                                id="speaker-diarization"
                                label={t(
                                    "transcription.defaults.diarizationLabel",
                                )}
                                description={t(
                                    "transcription.defaults.diarizationDescription",
                                )}
                                checked={speakerDiarization}
                                onCheckedChange={(checked) => {
                                    setSpeakerDiarization(checked);
                                    handleTranscriptionSettingChange({
                                        speakerDiarization: checked,
                                    });
                                }}
                                disabled={disabled}
                            />
                            {speakerDiarization && (
                                <SettingsRow
                                    label={t(
                                        "transcription.defaults.speakerCountLabel",
                                    )}
                                    description={t(
                                        "transcription.defaults.speakerCountDescription",
                                    )}
                                    controlId="diarization-speaker-count"
                                    control={
                                        <Select
                                            value={
                                                diarizationSpeakerCount === null
                                                    ? "auto"
                                                    : String(
                                                          diarizationSpeakerCount,
                                                      )
                                            }
                                            onValueChange={(value) => {
                                                const count =
                                                    value === "auto"
                                                        ? null
                                                        : Number(value);
                                                handleTranscriptionSettingChange(
                                                    {
                                                        diarizationSpeakerCount:
                                                            count,
                                                    },
                                                );
                                            }}
                                            disabled={disabled}
                                        >
                                            <SettingsSelectTrigger id="diarization-speaker-count">
                                                <SelectValue>
                                                    {diarizationSpeakerCount ===
                                                    null
                                                        ? t(
                                                              "transcription.defaults.auto",
                                                          )
                                                        : String(
                                                              diarizationSpeakerCount,
                                                          )}
                                                </SelectValue>
                                            </SettingsSelectTrigger>
                                            <SelectContent align="end">
                                                <SelectItem value="auto">
                                                    {t(
                                                        "transcription.defaults.auto",
                                                    )}
                                                </SelectItem>
                                                {Array.from(
                                                    { length: 32 },
                                                    (_, i) => i + 1,
                                                ).map((count) => (
                                                    <SelectItem
                                                        key={count}
                                                        value={String(count)}
                                                    >
                                                        {count}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    }
                                />
                            )}
                            <SettingsRow
                                label={t("transcription.quality.label")}
                                description={t(
                                    "transcription.quality.description",
                                )}
                                controlId="transcription-quality"
                                control={
                                    <Select
                                        value={transcriptionQuality}
                                        onValueChange={(value) => {
                                            setTranscriptionQuality(value);
                                            handleTranscriptionSettingChange({
                                                transcriptionQuality: value,
                                            });
                                        }}
                                        disabled={disabled}
                                    >
                                        <SettingsSelectTrigger id="transcription-quality">
                                            <SelectValue>
                                                {selectedQuality?.labelKey ??
                                                    t(
                                                        "transcription.quality.balanced",
                                                    )}
                                            </SelectValue>
                                        </SettingsSelectTrigger>
                                        <SelectContent align="end">
                                            {qualityOptions.map((option) => (
                                                <SelectItem
                                                    key={option.value}
                                                    value={option.value}
                                                >
                                                    <div>
                                                        <div>
                                                            {t(option.labelKey)}
                                                        </div>
                                                        <div className="text-xs text-muted-foreground">
                                                            {t(
                                                                option.descriptionKey,
                                                            )}
                                                        </div>
                                                    </div>
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                }
                            />
                            {canWriteTitles ? (
                                <ToggleRow
                                    id="auto-generate-title"
                                    label={t(
                                        "transcription.defaults.autoTitleLabel",
                                    )}
                                    description={t(
                                        "transcription.defaults.autoTitleDescription",
                                    )}
                                    checked={autoGenerateTitle}
                                    onCheckedChange={(checked) => {
                                        setAutoGenerateTitle(checked);
                                        handleTranscriptionSettingChange({
                                            autoGenerateTitle: checked,
                                        });
                                    }}
                                    disabled={disabled}
                                />
                            ) : null}
                            {canWriteTitles && autoGenerateTitle && (
                                <ToggleRow
                                    id="sync-title-plaud"
                                    label={t(
                                        "transcription.defaults.syncTitleLabel",
                                    )}
                                    description={t(
                                        "transcription.defaults.syncTitleDescription",
                                    )}
                                    checked={syncTitleToPlaud}
                                    onCheckedChange={(checked) => {
                                        setSyncTitleToPlaud(checked);
                                        handleTranscriptionSettingChange({
                                            syncTitleToPlaud: checked,
                                        });
                                    }}
                                    disabled={disabled}
                                />
                            )}
                        </SettingsRows>
                        {canTranscribe && canWriteTitles ? null : (
                            <p className="text-ui text-subtle">
                                {missingProviderLead(
                                    canTranscribe,
                                    canWriteTitles,
                                    t,
                                )}
                                <a
                                    href="#providers"
                                    className="font-medium text-strong underline-offset-4 hover:underline"
                                >
                                    {canTranscribe
                                        ? t(
                                              "transcription.provider.addForSummaries",
                                          )
                                        : t("transcription.provider.add")}
                                </a>
                            </p>
                        )}
                    </div>

                    <SettingsGroup
                        title={t("transcription.plaud.title")}
                        description={t("transcription.plaud.description")}
                    >
                        <SettingsRows>
                            <ToggleRow
                                id="import-plaud-content"
                                label={t("transcription.plaud.importLabel")}
                                description={t(
                                    "transcription.plaud.importDescription",
                                )}
                                checked={importPlaudContent}
                                onCheckedChange={(checked) =>
                                    handleImportSettingChange({
                                        importPlaudContent: checked,
                                    })
                                }
                                disabled={disabled}
                            />
                            {importPlaudContent && (
                                <SettingsRow
                                    label={t("transcription.plaud.modeLabel")}
                                    description={t(
                                        "transcription.plaud.modeDescription",
                                    )}
                                    controlId="transcript-mode"
                                    control={
                                        <Select
                                            value={transcriptMode}
                                            onValueChange={(value) =>
                                                handleImportSettingChange({
                                                    transcriptMode: value,
                                                })
                                            }
                                            disabled={disabled}
                                        >
                                            <SettingsSelectTrigger id="transcript-mode">
                                                <SelectValue />
                                            </SettingsSelectTrigger>
                                            <SelectContent align="end">
                                                <SelectItem value="plaud_only">
                                                    {t(
                                                        "transcription.plaud.modePlaudOnly",
                                                    )}
                                                </SelectItem>
                                                <SelectItem value="keep_both">
                                                    {t(
                                                        "transcription.plaud.modeKeepBoth",
                                                    )}
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                    }
                                />
                            )}
                            {importPlaudContent && (
                                <SettingsRow
                                    label={t(
                                        "transcription.plaud.primaryLabel",
                                    )}
                                    description={t(
                                        "transcription.plaud.primaryDescription",
                                    )}
                                    controlId="preferred-transcript-source"
                                    control={
                                        <Select
                                            value={preferredTranscriptSource}
                                            onValueChange={(value) =>
                                                handleImportSettingChange({
                                                    preferredTranscriptSource:
                                                        value,
                                                })
                                            }
                                            disabled={disabled}
                                        >
                                            <SettingsSelectTrigger id="preferred-transcript-source">
                                                <SelectValue />
                                            </SettingsSelectTrigger>
                                            <SelectContent align="end">
                                                <SelectItem value="plaud">
                                                    Plaud
                                                </SelectItem>
                                                <SelectItem value="riffado">
                                                    {t(
                                                        "transcription.plaud.primaryMine",
                                                    )}
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                    }
                                />
                            )}
                        </SettingsRows>
                    </SettingsGroup>
                </>
            )}
        </div>
    );
}
