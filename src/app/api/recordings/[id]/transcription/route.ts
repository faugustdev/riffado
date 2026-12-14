import { and, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { recordings, transcriptions } from "@/db/schema";
import { requireApiSession } from "@/lib/auth-server";
import {
    decryptJsonField,
    decryptText,
    encryptJsonField,
    encryptText,
} from "@/lib/encryption/fields";
import { isHostedLockedOut } from "@/lib/entitlements";
import { AppError, apiHandler, ErrorCode } from "@/lib/errors";
import {
    type SpeakerNameMap,
    speakerNameMapSchema,
    type TranscriptSegment,
    transcriptSegmentSchema,
} from "@/lib/transcription/segments";

type IdContext = { params: Promise<{ id: string }> };

const patchBodySchema = z
    .object({
        source: z.enum(["riffado", "plaud", "mixed"]).optional(),
        speakerNames: speakerNameMapSchema.optional(),
        text: z.string().trim().min(1).max(200_000).optional(),
        segments: z.array(transcriptSegmentSchema).max(50_000).optional(),
    })
    .refine(
        (data) =>
            data.speakerNames !== undefined ||
            data.text !== undefined ||
            data.segments !== undefined,
        {
            message:
                "At least one of speakerNames, text, or segments is required",
        },
    );

/**
 * Update a recording's stored transcript metadata or cleaned text.
 * Supports inline speaker renaming (`speakerNames`) and local browser
 * cleanup (`text` + optional `segments`), encrypted at rest.
 */
export const PATCH = apiHandler<IdContext>(async (request, context) => {
    const session = await requireApiSession(request);
    const { id } = await (context as IdContext).params;

    if (await isHostedLockedOut(session.user.id)) {
        throw new AppError(
            ErrorCode.ACCOUNT_LOCKED,
            "Your hosted plan has lapsed. Subscribe to edit transcripts.",
            403,
        );
    }

    const raw = await request.json().catch(() => null);
    const parsed = patchBodySchema.safeParse(raw);
    if (!parsed.success) {
        throw new AppError(
            ErrorCode.INVALID_INPUT,
            "Invalid transcript update payload",
            400,
            { issues: parsed.error.flatten() },
        );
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

    const conditions = [
        eq(transcriptions.recordingId, id),
        eq(transcriptions.userId, session.user.id),
    ];
    if (parsed.data.source) {
        conditions.push(eq(transcriptions.source, parsed.data.source));
    }

    const [existing] = await db
        .select()
        .from(transcriptions)
        .where(and(...conditions))
        .limit(1);

    if (!existing) {
        throw new AppError(ErrorCode.NOT_FOUND, "Transcription not found", 404);
    }

    let nextSpeakerNames =
        decryptJsonField<SpeakerNameMap>(existing.speakerNames) ?? {};
    if (parsed.data.speakerNames !== undefined) {
        const merged: SpeakerNameMap = { ...nextSpeakerNames };
        for (const [key, value] of Object.entries(parsed.data.speakerNames)) {
            const trimmed = value.trim();
            if (trimmed) {
                merged[key] = trimmed;
            } else {
                delete merged[key];
            }
        }
        nextSpeakerNames = merged;
    }

    const nextText = parsed.data.text ?? decryptText(existing.text);
    const nextSegments =
        parsed.data.segments ??
        decryptJsonField<TranscriptSegment[]>(existing.segments) ??
        null;

    await db
        .update(transcriptions)
        .set({
            ...(parsed.data.text !== undefined
                ? { text: encryptText(parsed.data.text) }
                : {}),
            ...(parsed.data.segments !== undefined
                ? {
                      segments:
                          parsed.data.segments.length > 0
                              ? encryptJsonField(parsed.data.segments)
                              : null,
                  }
                : {}),
            ...(parsed.data.speakerNames !== undefined
                ? {
                      speakerNames:
                          Object.keys(nextSpeakerNames).length > 0
                              ? encryptJsonField(nextSpeakerNames)
                              : null,
                  }
                : {}),
        })
        .where(
            and(
                eq(transcriptions.id, existing.id),
                eq(transcriptions.userId, session.user.id),
            ),
        );

    return NextResponse.json({
        source: existing.source,
        text: nextText,
        segments: nextSegments,
        speakerNames: nextSpeakerNames,
    });
});
