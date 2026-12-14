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
import { AppError, apiHandler, ErrorCode } from "@/lib/errors";
import { generateSummaryForRecording } from "@/lib/summary/generate-summary";

type IdContext = { params: Promise<{ id: string }> };

export const POST = apiHandler<IdContext>(async (request, context) => {
    const session = await requireApiSession(request);

    const { id } = await (context as IdContext).params;
    const body = await request.json().catch(() => ({}));
    const presetId = (body.preset as string) || undefined;

    const result = await generateSummaryForRecording(session.user.id, id, {
        presetId,
        trigger: "manual",
    });

    return NextResponse.json(result);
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
