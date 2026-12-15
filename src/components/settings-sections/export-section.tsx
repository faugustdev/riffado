"use client";

import { Download, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/i18n-provider";
import { SettingsGroup } from "@/components/settings/section-header";
import { SettingsSelectTrigger } from "@/components/settings/settings-select";
import { SettingsRow, SettingsRows } from "@/components/settings/toggle-row";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectValue,
} from "@/components/ui/select";
import { StatusDot } from "@/components/ui/status-dot";
import { useSettings } from "@/hooks/use-settings";
import { toast } from "@/lib/toast";

interface ExportJobStatus {
    id: string;
    // "expired" is a client-facing derived status: the server reports it
    // instead of "completed" once `expiresAt` has passed, even if the
    // row hasn't been swept from the DB yet (the cleanup worker keeps it
    // until the storage delete actually succeeds).
    status: "pending" | "processing" | "completed" | "failed" | "expired";
    createdAt: string;
    completedAt: string | null;
    expiresAt: string | null;
    recordingCount: number | null;
    fileSize: number | null;
    errorMessage: string | null;
}

const ACTIVE_STATUSES = new Set(["pending", "processing"]);
const POLL_INTERVAL_MS = 4000;

function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    const units = ["KB", "MB", "GB"];
    let value = bytes / 1024;
    let unitIndex = 0;
    while (value >= 1024 && unitIndex < units.length - 1) {
        value /= 1024;
        unitIndex += 1;
    }
    return `${value.toFixed(1)} ${units[unitIndex]}`;
}

export function ExportSection() {
    const { t } = useI18n();
    const { isLoadingSettings, isSavingSettings, setIsLoadingSettings } =
        useSettings();
    const [defaultExportFormat, setDefaultExportFormat] = useState("json");
    const [isExporting, setIsExporting] = useState(false);
    const [isStartingBackup, setIsStartingBackup] = useState(false);
    const [backupJob, setBackupJob] = useState<ExportJobStatus | null>(null);

    const exportFormatOptions = [
        {
            label: "JSON",
            value: "json",
            description: t("account.export.formatJson"),
        },
        {
            label: "TXT",
            value: "txt",
            description: t("account.export.formatTxt"),
        },
        {
            label: "SRT",
            value: "srt",
            description: t("account.export.formatSrt"),
        },
        {
            label: "VTT",
            value: "vtt",
            description: t("account.export.formatVtt"),
        },
    ];

    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const response = await fetch("/api/settings/user");
                if (response.ok) {
                    const data = await response.json();
                    setDefaultExportFormat(data.defaultExportFormat ?? "json");
                }
            } catch (error) {
                console.error("Failed to fetch settings:", error);
            } finally {
                setIsLoadingSettings(false);
            }
        };
        fetchSettings();
    }, [setIsLoadingSettings]);

    // Pick up the most recent job on load -- covers reopening Settings
    // after starting a backup elsewhere, or arriving from the
    // "export ready" email.
    useEffect(() => {
        const fetchJobs = async () => {
            try {
                const response = await fetch("/api/backup");
                if (!response.ok) return;
                const data = await response.json();
                if (data.jobs?.[0]) setBackupJob(data.jobs[0]);
            } catch {
                // Non-fatal -- the user can still start a fresh backup.
            }
        };
        fetchJobs();
    }, []);

    // Poll while a job is active. Stops itself once the job leaves
    // pending/processing, so there's no polling overhead once idle.
    // Single-flight by construction: the next poll is only scheduled
    // from the previous one's `finally`, so a slow response (>4s)
    // can't cause overlapping in-flight requests and duplicate
    // terminal-state handling (extra toasts).
    useEffect(() => {
        if (!backupJob || !ACTIVE_STATUSES.has(backupJob.status)) return;
        let cancelled = false;
        let timer: ReturnType<typeof setTimeout>;

        const poll = async () => {
            try {
                const response = await fetch(`/api/backup/${backupJob.id}`);
                if (!cancelled && response.ok) {
                    const data = await response.json();
                    if (!cancelled) {
                        setBackupJob(data.job);
                        if (data.job.status === "completed") {
                            toast.success(t("account.export.backupReadyToast"));
                        } else if (data.job.status === "failed") {
                            toast.error(t("account.export.backupFailedToast"));
                        }
                    }
                }
            } catch {
                // Transient -- the next tick will retry.
            } finally {
                if (!cancelled) {
                    timer = setTimeout(poll, POLL_INTERVAL_MS);
                }
            }
        };
        timer = setTimeout(poll, POLL_INTERVAL_MS);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [backupJob, t]);

    const handleExportFormatChange = async (value: string) => {
        const previous = defaultExportFormat;
        setDefaultExportFormat(value);
        try {
            const response = await fetch("/api/settings/user", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ defaultExportFormat: value }),
            });

            if (!response.ok) {
                throw new Error("Failed to save settings");
            }
        } catch {
            setDefaultExportFormat(previous);
            toast.error(t("settings.display.saveError"));
        }
    };

    const handleExport = async () => {
        setIsExporting(true);
        try {
            const response = await fetch(
                `/api/export?format=${defaultExportFormat}`,
            );
            if (!response.ok) throw new Error("Export failed");

            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download =
                response.headers
                    .get("Content-Disposition")
                    ?.split("filename=")[1]
                    ?.replace(/"/g, "") || `export.${defaultExportFormat}`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);

            toast.success(t("account.export.completed"));
        } catch {
            toast.error(t("account.export.failed"));
        } finally {
            setIsExporting(false);
        }
    };

    const handleStartBackup = async () => {
        setIsStartingBackup(true);
        try {
            const response = await fetch("/api/backup", { method: "POST" });
            if (!response.ok) throw new Error("Backup request failed");
            const data = await response.json();
            setBackupJob(data.job);
            toast.success(
                ACTIVE_STATUSES.has(data.job.status)
                    ? t("account.export.backupStarted")
                    : t("account.export.backupReadyToast"),
            );
        } catch {
            toast.error(t("account.export.backupStartFailed"));
        } finally {
            setIsStartingBackup(false);
        }
    };

    const backupBusy =
        isStartingBackup ||
        (backupJob !== null && ACTIVE_STATUSES.has(backupJob.status));

    return (
        <div className="flex flex-col gap-11">
            <SettingsGroup
                title={t("account.export.title")}
                description={t("account.export.desc")}
            >
                <SettingsRows>
                    <SettingsRow
                        label={t("account.export.formatLabel")}
                        description={t("account.export.formatDesc")}
                        controlId="export-format"
                        control={
                            <Select
                                value={defaultExportFormat}
                                onValueChange={(value) => {
                                    void handleExportFormatChange(value);
                                }}
                                disabled={isSavingSettings || isLoadingSettings}
                            >
                                <SettingsSelectTrigger id="export-format">
                                    <SelectValue>
                                        {exportFormatOptions.find(
                                            (opt) =>
                                                opt.value ===
                                                defaultExportFormat,
                                        )?.label || "JSON"}
                                    </SelectValue>
                                </SettingsSelectTrigger>
                                <SelectContent align="end">
                                    {exportFormatOptions.map((option) => (
                                        <SelectItem
                                            key={option.value}
                                            value={option.value}
                                        >
                                            <div>
                                                <div>{option.label}</div>
                                                <div className="text-xs text-muted-foreground">
                                                    {option.description}
                                                </div>
                                            </div>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        }
                    />
                    <SettingsRow
                        label={t("account.export.textLabel")}
                        description={t("account.export.textDesc")}
                        control={
                            <Button
                                onClick={handleExport}
                                disabled={isExporting}
                                variant="quiet"
                                size="compact"
                            >
                                {isExporting ? (
                                    <Loader2 className="animate-spin" />
                                ) : (
                                    <Download />
                                )}
                                {isExporting
                                    ? t("account.export.exporting")
                                    : t("account.export.textLabel")}
                            </Button>
                        }
                    />
                    <SettingsRow
                        label={t("account.export.backupLabel")}
                        description={t("account.export.backupDesc")}
                        control={
                            <Button
                                onClick={handleStartBackup}
                                disabled={backupBusy}
                                variant="ink"
                                size="compact"
                            >
                                {backupBusy ? (
                                    <Loader2 className="animate-spin" />
                                ) : (
                                    <Download />
                                )}
                                {backupBusy
                                    ? t("account.export.backupBuilding")
                                    : t("account.export.backupCreate")}
                            </Button>
                        }
                    >
                        {backupJob && (
                            <div className="squircle flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-item)] bg-background px-4 py-3 text-ui">
                                {backupJob.status === "completed" && (
                                    <>
                                        <span className="flex items-center gap-2 text-strong">
                                            <StatusDot tone="ready" />
                                            {t("account.export.backupReady")}
                                            {backupJob.recordingCount !==
                                                null &&
                                                (backupJob.recordingCount === 1
                                                    ? t(
                                                          "account.export.backupCountOne",
                                                          {
                                                              count: backupJob.recordingCount,
                                                          },
                                                      )
                                                    : t(
                                                          "account.export.backupCount",
                                                          {
                                                              count: backupJob.recordingCount,
                                                          },
                                                      ))}
                                            {backupJob.fileSize !== null &&
                                                ` (${formatBytes(backupJob.fileSize)})`}
                                        </span>
                                        <Button
                                            asChild
                                            variant="quiet"
                                            size="compact"
                                        >
                                            <a
                                                href={`/api/backup/${backupJob.id}/download`}
                                            >
                                                <Download />
                                                {t("account.export.download")}
                                            </a>
                                        </Button>
                                    </>
                                )}
                                {ACTIVE_STATUSES.has(backupJob.status) && (
                                    <span className="flex items-center gap-2 text-subtle">
                                        <StatusDot tone="working" />
                                        {t(
                                            "account.export.buildingYourArchive",
                                        )}
                                        {backupJob.status === "pending"
                                            ? t("account.export.queued")
                                            : ""}
                                        …
                                    </span>
                                )}
                                {backupJob.status === "failed" && (
                                    <span className="flex items-center gap-2 text-strong">
                                        <StatusDot tone="attention" />
                                        {t("account.export.backupFailedStatus")}
                                    </span>
                                )}
                                {backupJob.status === "expired" && (
                                    <span className="flex items-center gap-2 text-subtle">
                                        <StatusDot tone="idle" />
                                        {t("account.export.backupExpired")}
                                    </span>
                                )}
                            </div>
                        )}
                    </SettingsRow>
                </SettingsRows>
            </SettingsGroup>
        </div>
    );
}
