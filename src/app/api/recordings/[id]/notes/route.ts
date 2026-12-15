import { and, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { recordings } from "@/db/schema";
import { requireApiSession } from "@/lib/auth-server";
import { decryptJsonField, encryptJsonField } from "@/lib/encryption/fields";
import { AppError, apiHandler, ErrorCode } from "@/lib/errors";
import {
    type RecordingLiveContext,
    sanitizeLiveContext,
} from "@/lib/ocr/live-context";

type IdContext = { params: Promise<{ id: string }> };

export const GET = apiHandler<IdContext>(async (request, context) => {
    const session = await requireApiSession(request);
    const { id } = await (context as IdContext).params;

    const [recording] = await db
        .select({ id: recordings.id, liveContext: recordings.liveContext })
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

    const liveContext = recording.liveContext
        ? decryptJsonField<RecordingLiveContext>(recording.liveContext)
        : null;

    return NextResponse.json({
        highlights: liveContext?.highlights ?? [],
        slides: liveContext?.slides ?? [],
    });
});

export const PATCH = apiHandler<IdContext>(async (request, context) => {
    const session = await requireApiSession(request);
    const { id } = await (context as IdContext).params;

    const body = (await request.json().catch(() => null)) as unknown;
    const sanitized = sanitizeLiveContext(body);

    const [updated] = await db
        .update(recordings)
        .set({
            liveContext: sanitized ? encryptJsonField(sanitized) : null,
            updatedAt: new Date(),
        })
        .where(
            and(
                eq(recordings.id, id),
                eq(recordings.userId, session.user.id),
                isNull(recordings.deletedAt),
            ),
        )
        .returning({ id: recordings.id });

    if (!updated) {
        throw new AppError(
            ErrorCode.RECORDING_NOT_FOUND,
            "Recording not found",
            404,
        );
    }

    return NextResponse.json({
        highlights: sanitized?.highlights ?? [],
        slides: sanitized?.slides ?? [],
    });
});
