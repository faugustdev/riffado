import { and, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import {
    aiEnhancements,
    recordingAskConversations,
    recordings,
    transcriptions,
    userSettings,
} from "@/db/schema";
import {
    type StoredAskMessage,
    sanitizeStoredAskMessages,
} from "@/lib/ask/history";
import { requireApiSession } from "@/lib/auth-server";
import { decryptJsonField, decryptText } from "@/lib/encryption/fields";
import { AppError, apiHandler, ErrorCode } from "@/lib/errors";
import { captureServerEvent } from "@/lib/posthog-server";

// GET - Export recordings in specified format
export const GET = apiHandler(async (request: Request) => {
    const session = await requireApiSession(request);

    const { searchParams } = new URL(request.url);
    // Read the raw query param (may be null) so the user-settings
    // fallback below actually has a chance to apply. Defaulting `format`
    // to "json" up here would mask `settings.defaultExportFormat`
    // entirely.
    const formatParam = searchParams.get("format");

    // Get user settings for default format
    const [settings] = await db
        .select()
        .from(userSettings)
        .where(eq(userSettings.userId, session.user.id))
        .limit(1);

    const exportFormat = formatParam || settings?.defaultExportFormat || "json";

    // Get all recordings for user
    const userRecordings = await db
        .select()
        .from(recordings)
        .where(
            and(
                eq(recordings.userId, session.user.id),
                isNull(recordings.deletedAt),
            ),
        );

    // Get transcriptions for all recordings
    const recordingIds = userRecordings.map((r) => r.id);
    const userTranscriptions =
        recordingIds.length > 0
            ? await db
                  .select()
                  .from(transcriptions)
                  .where(eq(transcriptions.userId, session.user.id))
            : [];

    const userEnhancements =
        recordingIds.length > 0
            ? await db
                  .select()
                  .from(aiEnhancements)
                  .where(eq(aiEnhancements.userId, session.user.id))
            : [];
    const enhancementsByRecording = new Map<
        string,
        Array<{
            id: string;
            promptId: string;
            title: string | null;
            summary: string | null;
            actionItems: string[] | null;
            keyPoints: string[] | null;
            provider: string;
            model: string;
            createdAt: Date;
            updatedAt: Date;
        }>
    >();
    for (const e of userEnhancements) {
        const list = enhancementsByRecording.get(e.recordingId) ?? [];
        list.push({
            id: e.id,
            promptId: e.promptId ?? "general",
            title: e.title ? (decryptText(e.title) ?? null) : null,
            summary: decryptText(e.summary) ?? null,
            actionItems: decryptJsonField<string[]>(e.actionItems),
            keyPoints: decryptJsonField<string[]>(e.keyPoints),
            provider: e.provider,
            model: e.model,
            createdAt: e.createdAt,
            updatedAt: e.updatedAt ?? e.createdAt,
        });
        enhancementsByRecording.set(e.recordingId, list);
    }
    for (const list of enhancementsByRecording.values()) {
        list.sort(
            (a, b) =>
                b.updatedAt.getTime() - a.updatedAt.getTime() ||
                b.createdAt.getTime() - a.createdAt.getTime(),
        );
    }

    const userAskConversations =
        recordingIds.length > 0
            ? await db
                  .select({
                      recordingId: recordingAskConversations.recordingId,
                      messages: recordingAskConversations.messages,
                  })
                  .from(recordingAskConversations)
                  .where(eq(recordingAskConversations.userId, session.user.id))
            : [];
    const askConversations = new Map<string, StoredAskMessage[]>();
    for (const row of userAskConversations) {
        const messages = sanitizeStoredAskMessages(
            decryptJsonField<StoredAskMessage[]>(row.messages),
        );
        if (messages.length > 0) {
            askConversations.set(row.recordingId, messages);
        }
    }

    const transcriptionMap = new Map(
        userTranscriptions.map((t) => [
            t.recordingId,
            { ...t, text: decryptText(t.text) },
        ]),
    );
    const decryptedRecordings = userRecordings.map((r) => ({
        ...r,
        filename: decryptText(r.filename),
    }));

    // Format export data
    let exportData: string;
    let contentType: string;
    let filename: string;

    switch (exportFormat) {
        case "json":
            exportData = JSON.stringify(
                decryptedRecordings.map((recording) => {
                    const notes =
                        enhancementsByRecording.get(recording.id) ?? [];
                    const enhancement = notes[0];
                    return {
                        id: recording.id,
                        filename: recording.filename,
                        duration: recording.duration,
                        startTime: recording.startTime,
                        filesize: recording.filesize,
                        transcription:
                            transcriptionMap.get(recording.id)?.text || null,
                        summary: enhancement
                            ? {
                                  promptId: enhancement.promptId,
                                  title: enhancement.title,
                                  summary: enhancement.summary,
                                  actionItems: enhancement.actionItems,
                                  keyPoints: enhancement.keyPoints,
                              }
                            : null,
                        notes: notes.map((note) => ({
                            id: note.id,
                            promptId: note.promptId,
                            title: note.title,
                            summary: note.summary,
                            actionItems: note.actionItems,
                            keyPoints: note.keyPoints,
                            provider: note.provider,
                            model: note.model,
                            createdAt: note.createdAt,
                        })),
                        askAi: askConversations.get(recording.id) ?? [],
                    };
                }),
                null,
                2,
            );
            contentType = "application/json";
            filename = `recordings-${new Date().toISOString().split("T")[0]}.json`;
            break;

        case "txt":
            exportData = decryptedRecordings
                .map((recording) => {
                    const transcription = transcriptionMap.get(recording.id);
                    return `${recording.filename}\n${new Date(recording.startTime).toISOString()}\n${transcription?.text || "No transcription"}\n\n---\n\n`;
                })
                .join("");
            contentType = "text/plain";
            filename = `recordings-${new Date().toISOString().split("T")[0]}.txt`;
            break;

        case "srt":
            // SRT format for subtitles
            exportData = decryptedRecordings
                .flatMap((recording, index) => {
                    const transcription = transcriptionMap.get(recording.id);
                    if (!transcription?.text) return [];
                    const startTime = new Date(recording.startTime);
                    const endTime = new Date(
                        startTime.getTime() + recording.duration,
                    );
                    const formatSRTTime = (date: Date) => {
                        const hours = date
                            .getUTCHours()
                            .toString()
                            .padStart(2, "0");
                        const minutes = date
                            .getUTCMinutes()
                            .toString()
                            .padStart(2, "0");
                        const seconds = date
                            .getUTCSeconds()
                            .toString()
                            .padStart(2, "0");
                        const ms = date
                            .getUTCMilliseconds()
                            .toString()
                            .padStart(3, "0");
                        return `${hours}:${minutes}:${seconds},${ms}`;
                    };
                    return [
                        `${index + 1}\n${formatSRTTime(startTime)} --> ${formatSRTTime(endTime)}\n${transcription.text}\n\n`,
                    ];
                })
                .join("");
            contentType = "text/plain";
            filename = `recordings-${new Date().toISOString().split("T")[0]}.srt`;
            break;

        case "vtt":
            // WebVTT format
            exportData = `WEBVTT\n\n${decryptedRecordings
                .flatMap((recording) => {
                    const transcription = transcriptionMap.get(recording.id);
                    if (!transcription?.text) return [];
                    const startTime = new Date(recording.startTime);
                    const endTime = new Date(
                        startTime.getTime() + recording.duration,
                    );
                    const formatVTTTime = (date: Date) => {
                        const hours = date
                            .getUTCHours()
                            .toString()
                            .padStart(2, "0");
                        const minutes = date
                            .getUTCMinutes()
                            .toString()
                            .padStart(2, "0");
                        const seconds = date
                            .getUTCSeconds()
                            .toString()
                            .padStart(2, "0");
                        const ms = date
                            .getUTCMilliseconds()
                            .toString()
                            .padStart(3, "0");
                        return `${hours}:${minutes}:${seconds}.${ms}`;
                    };
                    return [
                        `${formatVTTTime(startTime)} --> ${formatVTTTime(endTime)}\n${transcription.text}\n\n`,
                    ];
                })
                .join("")}`;
            contentType = "text/vtt";
            filename = `recordings-${new Date().toISOString().split("T")[0]}.vtt`;
            break;

        default:
            throw new AppError(
                ErrorCode.INVALID_INPUT,
                "Invalid export format",
                400,
                { field: "format" },
            );
    }

    await captureServerEvent({
        distinctId: session.user.id,
        event: "data_exported",
        properties: {
            format: exportFormat,
            recording_count: userRecordings.length,
        },
    });

    return new NextResponse(exportData, {
        headers: {
            "Content-Type": contentType,
            "Content-Disposition": `attachment; filename="${filename}"`,
        },
    });
});
