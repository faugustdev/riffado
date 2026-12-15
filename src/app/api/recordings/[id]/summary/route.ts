import { and, desc, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { aiEnhancements, recordings } from "@/db/schema";
import {
    getSummaryPromptLabel,
    MIND_MAP_PROMPT_ID,
} from "@/lib/ai/summary-presets";
import { requireApiSession } from "@/lib/auth-server";
import { DEMO_SUMMARIES, isDemoRecordingId } from "@/lib/demo/fixtures";
import { decryptJsonField, decryptText } from "@/lib/encryption/fields";
import {
    AppError,
    apiHandler,
    ErrorCode,
    mapErrorToAppError,
} from "@/lib/errors";
import { generateSummaryForRecording } from "@/lib/summary/generate-summary";
import {
    formatSseEvent,
    SSE_HEARTBEAT,
    type SummaryStreamEvent,
} from "@/lib/summary/stream-events";
import { upsertEnhancement } from "@/lib/transcription/persist";

type IdContext = { params: Promise<{ id: string }> };

const STREAM_HEARTBEAT_MS = 10_000;

export const POST = apiHandler<IdContext>(async (request, context) => {
    const session = await requireApiSession(request);

    const { id } = await (context as IdContext).params;
    const body = (await request.json().catch(() => ({}))) as {
        preset?: unknown;
        stream?: unknown;
    };
    const presetId =
        typeof body.preset === "string" && body.preset
            ? body.preset
            : undefined;
    const wantsStream =
        body.stream === true ||
        (request.headers.get("accept")?.includes("text/event-stream") ?? false);

    if (!wantsStream) {
        const result = await generateSummaryForRecording(session.user.id, id, {
            presetId,
            trigger: "manual",
            signal: request.signal,
        });

        return NextResponse.json(result);
    }

    const encoder = new TextEncoder();
    const abortController = new AbortController();
    const onRequestAbort = () => abortController.abort();
    request.signal.addEventListener("abort", onRequestAbort, { once: true });

    let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
    let closed = false;

    const stream = new ReadableStream<Uint8Array>({
        start(controller) {
            const safeEnqueue = (chunk: string) => {
                if (closed) return;
                try {
                    controller.enqueue(encoder.encode(chunk));
                } catch {
                    closed = true;
                }
            };

            const safeClose = () => {
                if (closed) return;
                closed = true;
                if (heartbeatTimer !== null) {
                    clearInterval(heartbeatTimer);
                    heartbeatTimer = null;
                }
                request.signal.removeEventListener("abort", onRequestAbort);
                try {
                    controller.close();
                } catch {
                    // Already closed
                }
            };

            const sendEvent = (event: SummaryStreamEvent) => {
                safeEnqueue(formatSseEvent(event));
            };

            sendEvent({ type: "status", phase: "preparing" });

            heartbeatTimer = setInterval(() => {
                safeEnqueue(SSE_HEARTBEAT);
            }, STREAM_HEARTBEAT_MS);

            void (async () => {
                try {
                    const result = await generateSummaryForRecording(
                        session.user.id,
                        id,
                        {
                            presetId,
                            trigger: "manual",
                            stream: true,
                            signal: abortController.signal,
                            onEvent: sendEvent,
                        },
                    );
                    sendEvent({ type: "done", result });
                } catch (err) {
                    if (!abortController.signal.aborted) {
                        const appError = mapErrorToAppError(err);
                        sendEvent({
                            type: "error",
                            code: appError.code,
                            message: appError.message,
                            statusCode: appError.statusCode,
                        });
                    }
                } finally {
                    safeClose();
                }
            })();
        },
        cancel() {
            closed = true;
            if (heartbeatTimer !== null) {
                clearInterval(heartbeatTimer);
                heartbeatTimer = null;
            }
            request.signal.removeEventListener("abort", onRequestAbort);
            abortController.abort();
        },
    });

    return new Response(stream, {
        status: 200,
        headers: {
            "Content-Type": "text/event-stream; charset=utf-8",
            "Cache-Control": "no-cache, no-transform",
            Connection: "keep-alive",
            "X-Accel-Buffering": "no",
        },
    });
});

// GET - Fetch existing summary
export const GET = apiHandler<IdContext>(async (request, context) => {
    const session = await requireApiSession(request);

    const { id } = await (context as IdContext).params;

    // Dev-only short-circuit for the `/dev/demo-dashboard` screenshot
    // route. Two gates -- `NODE_ENV !== production` AND a `demo-` id
    // prefix -- so this branch is literally unreachable in production
    // builds even if a caller invents a `demo-*` id. Never touches the
    // DB, never decrypts, never logs PII. See `src/lib/demo/fixtures.ts`.
    if (process.env.NODE_ENV !== "production" && isDemoRecordingId(id)) {
        const fixture = DEMO_SUMMARIES.get(id);
        if (!fixture) {
            return NextResponse.json({ summary: null, notes: [] });
        }
        const demoNote = {
            id: `demo-note-${id}`,
            promptId: "general",
            title: "General Summary",
            summary: fixture.summary,
            keyPoints: fixture.keyPoints,
            actionItems: fixture.actionItems,
            provider: fixture.provider,
            model: fixture.model,
            source: "riffado",
        };
        return NextResponse.json({
            ...demoNote,
            notes: [demoNote],
        });
    }

    const [recording] = await db
        .select({ id: recordings.id })
        .from(recordings)
        .where(
            and(
                eq(recordings.id, id),
                eq(recordings.userId, session.user.id),
                isNull(recordings.deletedAt),
            ),
        )
        .limit(1);

    if (!recording) {
        throw new AppError(
            ErrorCode.RECORDING_NOT_FOUND,
            "Recording not found",
            404,
        );
    }

    const enhancements = await db
        .select()
        .from(aiEnhancements)
        .where(
            and(
                eq(aiEnhancements.recordingId, id),
                eq(aiEnhancements.userId, session.user.id),
            ),
        )
        .orderBy(
            desc(aiEnhancements.updatedAt),
            desc(aiEnhancements.createdAt),
        );

    if (enhancements.length === 0) {
        return NextResponse.json({ summary: null, notes: [] });
    }

    const notes = enhancements
        .map((e) => {
            const decryptedTitle = e.title ? decryptText(e.title) : null;
            const decryptedSummary = decryptText(e.summary)?.trim() || "";
            return {
                id: e.id,
                promptId: e.promptId || "general",
                title:
                    decryptedTitle ||
                    getSummaryPromptLabel(e.promptId || "general"),
                summary: decryptedSummary,
                keyPoints: decryptJsonField<string[]>(e.keyPoints) ?? [],
                actionItems: decryptJsonField<string[]>(e.actionItems) ?? [],
                provider: e.provider,
                model: e.model,
                source: e.source,
                createdAt: e.createdAt,
                updatedAt: e.updatedAt,
            };
        })
        .filter((n) => n.summary.length > 0);

    if (notes.length === 0) {
        return NextResponse.json({ summary: null, notes: [] });
    }

    const primary =
        notes.find((n) => n.promptId !== MIND_MAP_PROMPT_ID) ?? notes[0];
    return NextResponse.json({
        id: primary.id,
        promptId: primary.promptId,
        title: primary.title,
        summary: primary.summary,
        keyPoints: primary.keyPoints,
        actionItems: primary.actionItems,
        provider: primary.provider,
        model: primary.model,
        source: primary.source,
        createdAt: primary.createdAt,
        updatedAt: primary.updatedAt,
        notes,
    });
});

// PATCH - Update an existing note's Markdown content (e.g. edited mind map)
export const PATCH = apiHandler<IdContext>(async (request, context) => {
    const session = await requireApiSession(request);
    const { id } = await (context as IdContext).params;

    const body = (await request.json().catch(() => null)) as {
        promptId?: unknown;
        summary?: unknown;
    } | null;

    const promptId =
        typeof body?.promptId === "string" && body.promptId.trim()
            ? body.promptId.trim()
            : MIND_MAP_PROMPT_ID;
    const nextSummary =
        typeof body?.summary === "string" ? body.summary.trim() : "";

    if (!nextSummary) {
        throw new AppError(
            ErrorCode.INVALID_INPUT,
            "Summary content cannot be empty",
            400,
        );
    }

    const [existing] = await db
        .select()
        .from(aiEnhancements)
        .where(
            and(
                eq(aiEnhancements.recordingId, id),
                eq(aiEnhancements.userId, session.user.id),
                eq(aiEnhancements.promptId, promptId),
            ),
        )
        .limit(1);

    const title = existing?.title
        ? decryptText(existing.title)
        : getSummaryPromptLabel(promptId);
    const keyPoints = existing?.keyPoints
        ? (decryptJsonField<string[]>(existing.keyPoints) ?? [])
        : [];
    const actionItems = existing?.actionItems
        ? (decryptJsonField<string[]>(existing.actionItems) ?? [])
        : [];

    const source = existing?.source === "plaud" ? "plaud" : "riffado";

    const { committed, id: noteId } = await upsertEnhancement({
        userId: session.user.id,
        recordingId: id,
        promptId,
        title: title || getSummaryPromptLabel(promptId),
        summary: nextSummary,
        keyPoints,
        actionItems,
        source,
        provider: existing?.provider || "manual",
        model: existing?.model || "edited",
    });

    if (!committed) {
        throw new AppError(
            ErrorCode.RECORDING_NOT_FOUND,
            "Recording not found",
            404,
        );
    }

    return NextResponse.json({
        id: noteId || existing?.id || promptId,
        promptId,
        title: title || getSummaryPromptLabel(promptId),
        summary: nextSummary,
        keyPoints,
        actionItems,
        provider: existing?.provider || "manual",
        model: existing?.model || "edited",
        source,
    });
});

// DELETE - Remove one note (when ?noteId or ?promptId is provided) or all summaries
export const DELETE = apiHandler<IdContext>(async (request, context) => {
    const session = await requireApiSession(request);

    const { id } = await (context as IdContext).params;
    const { searchParams } = new URL(request.url);
    const noteId = searchParams.get("noteId")?.trim() || null;
    const promptId = searchParams.get("promptId")?.trim() || null;

    const deleteConditions = [
        eq(aiEnhancements.recordingId, id),
        eq(aiEnhancements.userId, session.user.id),
    ];
    if (noteId) {
        deleteConditions.push(eq(aiEnhancements.id, noteId));
    } else if (promptId) {
        deleteConditions.push(eq(aiEnhancements.promptId, promptId));
    }

    await db.transaction(async (tx) => {
        const deleted = await tx
            .delete(aiEnhancements)
            .where(and(...deleteConditions))
            .returning({ id: aiEnhancements.id });

        if (deleted.length > 0) {
            await tx
                .update(recordings)
                .set({ updatedAt: new Date() })
                .where(
                    and(
                        eq(recordings.id, id),
                        eq(recordings.userId, session.user.id),
                        isNull(recordings.deletedAt),
                    ),
                );
        }
    });

    return NextResponse.json({ success: true });
});
