import { and, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { recordingAskConversations, recordings } from "@/db/schema";
import {
    type StoredAskMessage,
    sanitizeStoredAskMessages,
} from "@/lib/ask/history";
import { requireApiSession } from "@/lib/auth-server";
import { decryptJsonField, encryptJsonField } from "@/lib/encryption/fields";
import { AppError, apiHandler, ErrorCode } from "@/lib/errors";

type IdContext = { params: Promise<{ id: string }> };

/** Upper bound on the request body; the sanitized conversation is far smaller. */
const MAX_BODY_BYTES = 4 * 1024 * 1024;

async function requireOwnedRecording(
    recordingId: string,
    userId: string,
): Promise<void> {
    const [recording] = await db
        .select({ id: recordings.id })
        .from(recordings)
        .where(
            and(
                eq(recordings.id, recordingId),
                eq(recordings.userId, userId),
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
}

async function loadConversation(recordingId: string, userId: string) {
    const [row] = await db
        .select({
            messages: recordingAskConversations.messages,
            updatedAt: recordingAskConversations.updatedAt,
        })
        .from(recordingAskConversations)
        .where(
            and(
                eq(recordingAskConversations.recordingId, recordingId),
                eq(recordingAskConversations.userId, userId),
            ),
        )
        .limit(1);
    if (!row) return null;
    return {
        messages: sanitizeStoredAskMessages(
            decryptJsonField<StoredAskMessage[]>(row.messages),
        ),
        updatedAt: row.updatedAt,
    };
}

async function deleteConversation(
    recordingId: string,
    userId: string,
): Promise<void> {
    await db
        .delete(recordingAskConversations)
        .where(
            and(
                eq(recordingAskConversations.recordingId, recordingId),
                eq(recordingAskConversations.userId, userId),
            ),
        );
}

function conversationResponse(
    messages: StoredAskMessage[],
    updatedAt: Date | null,
) {
    return NextResponse.json({
        messages,
        updatedAt: updatedAt ? updatedAt.toISOString() : null,
    });
}

/** Restore the saved Ask AI conversation for a recording. */
export const GET = apiHandler<IdContext>(async (request, context) => {
    const session = await requireApiSession(request);
    const { id } = await (context as IdContext).params;
    await requireOwnedRecording(id, session.user.id);
    const conversation = await loadConversation(id, session.user.id);
    return conversationResponse(
        conversation?.messages ?? [],
        conversation?.updatedAt ?? null,
    );
});

/** Replace the saved conversation. An empty list removes it. */
export const PUT = apiHandler<IdContext>(async (request, context) => {
    const session = await requireApiSession(request);
    const { id } = await (context as IdContext).params;

    const contentLength = Number(request.headers.get("content-length") ?? "0");
    if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
        throw new AppError(
            ErrorCode.INVALID_INPUT,
            "Conversation is too large to save",
            413,
            { field: "messages" },
        );
    }

    await requireOwnedRecording(id, session.user.id);

    const body = (await request.json().catch(() => null)) as unknown;
    if (
        body === null ||
        typeof body !== "object" ||
        !Array.isArray((body as { messages?: unknown }).messages)
    ) {
        throw new AppError(
            ErrorCode.INVALID_INPUT,
            "messages must be an array",
            400,
            { field: "messages" },
        );
    }

    const messages = sanitizeStoredAskMessages(
        (body as { messages: unknown[] }).messages,
    );
    if (messages.length === 0) {
        await deleteConversation(id, session.user.id);
        return conversationResponse([], null);
    }

    const encrypted = encryptJsonField(messages);
    const now = new Date();
    await db
        .insert(recordingAskConversations)
        .values({
            recordingId: id,
            userId: session.user.id,
            messages: encrypted,
            createdAt: now,
            updatedAt: now,
        })
        .onConflictDoUpdate({
            target: [
                recordingAskConversations.recordingId,
                recordingAskConversations.userId,
            ],
            set: { messages: encrypted, updatedAt: now },
        });

    return conversationResponse(messages, now);
});

/** Remove the saved conversation (ephemeral mode / clear). Idempotent. */
export const DELETE = apiHandler<IdContext>(async (request, context) => {
    const session = await requireApiSession(request);
    const { id } = await (context as IdContext).params;
    await requireOwnedRecording(id, session.user.id);
    await deleteConversation(id, session.user.id);
    return conversationResponse([], null);
});
