import { and, eq, isNull } from "drizzle-orm";
import { nanoid } from "nanoid";
import { db } from "@/db";
import { aiEnhancements, recordings, transcriptions } from "@/db/schema";
import { encryptJsonField, encryptText } from "@/lib/encryption/fields";
import type {
    SpeakerNameMap,
    TranscriptSegment,
} from "@/lib/transcription/segments";

/**
 * Provenance of a transcript row, orthogonal to `transcriptionType`:
 *   - 'riffado' = produced by the user's own provider (server/browser)
 *   - 'plaud'   = imported from Plaud's native transcription
 *   - 'mixed'   = user-edited combination of the above
 * A recording can hold at most one row per source (enforced by the
 * `(recordingId, userId, source)` unique), so the sources coexist. See #204.
 */
export type TranscriptSource = "riffado" | "plaud" | "mixed";

/** Provenance of an AI note row (`riffado` generated or `plaud` imported). */
export type EnhancementSource = "riffado" | "plaud";

export interface UpsertTranscriptionArgs {
    userId: string;
    recordingId: string;
    /** Plaintext transcript; this helper encrypts it at rest. */
    text: string;
    /** Optional timestamped/diarized segments; encrypted at rest. */
    segments?: TranscriptSegment[] | null;
    /** Optional custom speaker name map; encrypted at rest. */
    speakerNames?: SpeakerNameMap | null;
    detectedLanguage: string | null;
    source: TranscriptSource;
    provider: string;
    model: string;
    /** Where it ran. Defaults to "server"; unrelated to `source`. */
    transcriptionType?: "server" | "browser";
}

export interface UpsertEnhancementArgs {
    userId: string;
    recordingId: string;
    /** Preset or custom prompt id. Defaults to `"plaud"` for Plaud imports, `"general"` otherwise. */
    promptId?: string;
    /** Human-readable note tab label; encrypted at rest. */
    title?: string | null;
    /** Plaintext summary; this helper encrypts it at rest. */
    summary: string;
    keyPoints: string[];
    actionItems: string[];
    source: EnhancementSource;
    provider: string;
    model: string;
}

/**
 * Result of a tombstone-aware upsert. `committed: false` means the recording
 * was soft-deleted mid-flight and nothing was written — callers should treat
 * that as a skip (e.g. RECORDING_DELETED), not a hard error.
 */
export interface UpsertResult {
    committed: boolean;
    id?: string;
}

const RECORDING_TOMBSTONED = Symbol("recording-tombstoned");

// Both upserts run inside a transaction that takes a row-level write lock
// (`FOR UPDATE`) on the recording and re-checks the soft-delete tombstone, so
// a concurrent DELETE can't be silently undone: either we see `deletedAt` set
// and abort, or our write commits before DELETE runs and DELETE then cleans up
// our row inside its own tx. Lifted verbatim from the transcribe + summary
// paths so all writers share one implementation. See PR #72.

/**
 * Insert-or-update the transcription row for `(recordingId, userId, source)`.
 * Source-scoped, so a Plaud-imported transcript and the user's own provider's
 * output upsert independently and coexist.
 */
export async function upsertTranscription(
    args: UpsertTranscriptionArgs,
): Promise<UpsertResult> {
    const {
        userId,
        recordingId,
        text,
        segments,
        speakerNames,
        detectedLanguage,
        source,
        provider,
        model,
        transcriptionType = "server",
    } = args;

    try {
        await db.transaction(async (tx) => {
            const [stillActive] = await tx
                .select({ deletedAt: recordings.deletedAt })
                .from(recordings)
                .where(
                    and(
                        eq(recordings.id, recordingId),
                        eq(recordings.userId, userId),
                    ),
                )
                .for("update")
                .limit(1);

            if (!stillActive || stillActive.deletedAt) {
                throw RECORDING_TOMBSTONED;
            }

            const [current] = await tx
                .select({ id: transcriptions.id })
                .from(transcriptions)
                .where(
                    and(
                        eq(transcriptions.recordingId, recordingId),
                        eq(transcriptions.userId, userId),
                        eq(transcriptions.source, source),
                    ),
                )
                .limit(1);

            const encryptedText = encryptText(text);
            const encryptedSegments =
                segments && segments.length > 0
                    ? encryptJsonField(segments)
                    : null;
            const encryptedSpeakerNames =
                speakerNames && Object.keys(speakerNames).length > 0
                    ? encryptJsonField(speakerNames)
                    : null;

            if (current) {
                await tx
                    .update(transcriptions)
                    .set({
                        text: encryptedText,
                        segments: encryptedSegments,
                        speakerNames: encryptedSpeakerNames,
                        detectedLanguage,
                        transcriptionType,
                        provider,
                        model,
                        source,
                    })
                    .where(
                        and(
                            eq(transcriptions.id, current.id),
                            eq(transcriptions.userId, userId),
                        ),
                    );
            } else {
                await tx.insert(transcriptions).values({
                    recordingId,
                    userId,
                    text: encryptedText,
                    segments: encryptedSegments,
                    speakerNames: encryptedSpeakerNames,
                    detectedLanguage,
                    transcriptionType,
                    provider,
                    model,
                    source,
                });
            }

            await tx
                .update(recordings)
                .set({ updatedAt: new Date() })
                .where(
                    and(
                        eq(recordings.id, recordingId),
                        eq(recordings.userId, userId),
                        isNull(recordings.deletedAt),
                    ),
                );
        });
    } catch (txError) {
        if (txError === RECORDING_TOMBSTONED) {
            return { committed: false };
        }
        throw txError;
    }

    return { committed: true };
}

/**
 * Insert-or-update an AI note row for `(recordingId, userId, promptId)`.
 * Distinct prompt templates coexist as separate notes on the same recording.
 */
export async function upsertEnhancement(
    args: UpsertEnhancementArgs,
): Promise<UpsertResult> {
    const {
        userId,
        recordingId,
        promptId: rawPromptId,
        title,
        summary,
        keyPoints,
        actionItems,
        source,
        provider,
        model,
    } = args;
    const promptId =
        rawPromptId?.trim() || (source === "plaud" ? "plaud" : "general");

    let noteId: string | undefined;

    try {
        await db.transaction(async (tx) => {
            const [stillActive] = await tx
                .select({ deletedAt: recordings.deletedAt })
                .from(recordings)
                .where(
                    and(
                        eq(recordings.id, recordingId),
                        eq(recordings.userId, userId),
                    ),
                )
                .for("update")
                .limit(1);

            if (!stillActive || stillActive.deletedAt) {
                throw RECORDING_TOMBSTONED;
            }

            const [existing] = await tx
                .select({ id: aiEnhancements.id })
                .from(aiEnhancements)
                .where(
                    and(
                        eq(aiEnhancements.recordingId, recordingId),
                        eq(aiEnhancements.userId, userId),
                        eq(aiEnhancements.promptId, promptId),
                    ),
                )
                .limit(1);

            const encryptedTitle = title ? encryptText(title) : null;
            const encryptedSummary = encryptText(summary);
            const encryptedKeyPoints = encryptJsonField(keyPoints);
            const encryptedActionItems = encryptJsonField(actionItems);
            const now = new Date();

            if (existing) {
                noteId = existing.id;
                await tx
                    .update(aiEnhancements)
                    .set({
                        title: encryptedTitle,
                        summary: encryptedSummary,
                        keyPoints: encryptedKeyPoints,
                        actionItems: encryptedActionItems,
                        provider,
                        model,
                        source,
                        updatedAt: now,
                    })
                    .where(
                        and(
                            eq(aiEnhancements.id, existing.id),
                            eq(aiEnhancements.userId, userId),
                        ),
                    );
            } else {
                noteId = nanoid();
                await tx.insert(aiEnhancements).values({
                    id: noteId,
                    recordingId,
                    userId,
                    promptId,
                    title: encryptedTitle,
                    summary: encryptedSummary,
                    keyPoints: encryptedKeyPoints,
                    actionItems: encryptedActionItems,
                    provider,
                    model,
                    source,
                    updatedAt: now,
                });
            }

            await tx
                .update(recordings)
                .set({ updatedAt: now })
                .where(
                    and(
                        eq(recordings.id, recordingId),
                        eq(recordings.userId, userId),
                        isNull(recordings.deletedAt),
                    ),
                );
        });
    } catch (txError) {
        if (txError === RECORDING_TOMBSTONED) {
            return { committed: false };
        }
        throw txError;
    }

    return { committed: true, id: noteId };
}
