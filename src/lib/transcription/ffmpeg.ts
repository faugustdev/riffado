import { spawn } from "node:child_process";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";

const DEFAULT_MP3_BITRATE_KBPS = 64;

export interface SplitAudioSegmentsOptions {
    /** Maximum duration of each output segment in seconds. */
    segmentSeconds: number;
    /** Target MP3 bitrate in kbit/s. Defaults to 64. */
    bitrateKbps?: number;
}

export interface AudioSegment {
    buffer: Buffer;
    index: number;
    count: number;
    /** Start offset of this segment in the source audio, in seconds. */
    startSeconds: number;
    /** Duration of this segment in seconds. */
    durationSeconds: number;
    contentType: "audio/mpeg";
    extension: "mp3";
}

interface SegmentEntry {
    filename: string;
    startSeconds: number;
    durationSeconds: number;
}

/**
 * Run ffmpeg against a seekable temporary file written from `input`.
 * Any `"pipe:0"` entry in `args` is replaced with the temporary file path.
 */
export function runFfmpeg(
    input: Buffer,
    args: readonly string[],
): Promise<Buffer> {
    return withTempInput(input, (inputPath) => {
        const resolvedArgs = args.map((arg) =>
            arg === "pipe:0" ? inputPath : arg,
        );
        return spawnFfmpeg(resolvedArgs);
    });
}

/** Re-encode audio to mono VoIP Opus inside an Ogg container. */
export async function ffmpegToOpus(
    input: Buffer,
    bitrateKbps: number,
): Promise<Buffer> {
    assertPositiveFinite(bitrateKbps, "bitrateKbps");
    const output = await withTempInput(input, (inputPath) =>
        spawnFfmpeg([
            ...ffmpegInputArgs(inputPath),
            "-map",
            "0:a:0",
            "-vn",
            "-map_metadata",
            "-1",
            "-ac",
            "1",
            "-c:a",
            "libopus",
            "-b:a",
            `${bitrateKbps}k`,
            "-application",
            "voip",
            "-f",
            "ogg",
            "pipe:1",
        ]),
    );
    if (output.length === 0) {
        throw new Error("ffmpeg produced empty Opus output");
    }
    return output;
}

/** Mono 16 kHz MP3 for chat-style providers that reject Ogg/Opus. */
export async function transcodeToMp3(
    input: Buffer,
    bitrateKbps = DEFAULT_MP3_BITRATE_KBPS,
): Promise<Buffer> {
    assertPositiveFinite(bitrateKbps, "bitrateKbps");
    const output = await withTempInput(input, (inputPath) =>
        spawnFfmpeg([
            ...ffmpegInputArgs(inputPath),
            ...mp3EncodingArgs(bitrateKbps),
            "-f",
            "mp3",
            "pipe:1",
        ]),
    );
    if (output.length === 0) {
        throw new Error("ffmpeg produced empty MP3 output");
    }
    return output;
}

/**
 * Split audio into mono 16 kHz MP3 segments bounded by `segmentSeconds` in a
 * single ffmpeg pass, returning all segments and cleaning up temporary files.
 */
export async function splitAudioSegments(
    buffer: Buffer,
    options: SplitAudioSegmentsOptions,
): Promise<AudioSegment[]> {
    const { segmentSeconds, bitrateKbps = DEFAULT_MP3_BITRATE_KBPS } = options;
    assertPositiveFinite(segmentSeconds, "segmentSeconds");
    assertPositiveFinite(bitrateKbps, "bitrateKbps");

    return withTempInput(buffer, async (inputPath, workDir) => {
        const entries = await encodeMp3Segments(
            inputPath,
            workDir,
            segmentSeconds,
            bitrateKbps,
        );
        const segments: AudioSegment[] = [];
        for (const [index, entry] of entries.entries()) {
            const segBuffer = await readFile(join(workDir, entry.filename));
            if (segBuffer.length === 0) {
                throw new Error(
                    `ffmpeg produced empty MP3 segment: ${entry.filename}`,
                );
            }
            segments.push({
                buffer: segBuffer,
                index,
                count: entries.length,
                startSeconds: entry.startSeconds,
                durationSeconds: entry.durationSeconds,
                contentType: "audio/mpeg",
                extension: "mp3",
            });
        }
        return segments;
    });
}

/** Encode and yield mono 16 kHz MP3 segments from one ffmpeg pass. */
export async function* transcodeToMp3Segments(
    input: Buffer,
    segmentSeconds: number,
): AsyncGenerator<{ buffer: Buffer; index: number; count: number }> {
    assertPositiveFinite(segmentSeconds, "segmentSeconds");
    const workDir = await mkdtemp(join(tmpdir(), "riffado-diarize-"));
    try {
        const inputPath = join(workDir, "input");
        await writeFile(inputPath, input);
        const entries = await encodeMp3Segments(
            inputPath,
            workDir,
            segmentSeconds,
            DEFAULT_MP3_BITRATE_KBPS,
        );
        for (const [index, entry] of entries.entries()) {
            const segBuffer = await readFile(join(workDir, entry.filename));
            if (segBuffer.length === 0) {
                throw new Error(
                    `ffmpeg produced empty MP3 segment: ${entry.filename}`,
                );
            }
            yield {
                buffer: segBuffer,
                index,
                count: entries.length,
            };
        }
    } finally {
        await rm(workDir, { recursive: true, force: true });
    }
}

function assertPositiveFinite(value: number, name: string): void {
    if (!Number.isFinite(value) || value <= 0) {
        throw new RangeError(`${name} must be a positive finite number`);
    }
}

async function withTempInput<T>(
    input: Buffer,
    fn: (inputPath: string, workDir: string) => Promise<T>,
): Promise<T> {
    const workDir = await mkdtemp(join(tmpdir(), "riffado-ffmpeg-"));
    try {
        const inputPath = join(workDir, "input");
        await writeFile(inputPath, input);
        return await fn(inputPath, workDir);
    } finally {
        await rm(workDir, { recursive: true, force: true });
    }
}

function spawnFfmpeg(args: readonly string[]): Promise<Buffer> {
    return new Promise((resolve, reject) => {
        const ff = spawn("ffmpeg", [...args], {
            stdio: ["ignore", "pipe", "pipe"],
        });

        const stdoutChunks: Buffer[] = [];
        const stderrChunks: Buffer[] = [];
        let settled = false;

        const settleReject = (err: Error) => {
            if (settled) return;
            settled = true;
            reject(err);
        };

        ff.stdout.on("data", (c: Buffer) => stdoutChunks.push(c));
        ff.stderr.on("data", (c: Buffer) => stderrChunks.push(c));

        ff.on("error", (err) => {
            settleReject(
                new Error(
                    `ffmpeg spawn failed (binary missing from runtime image?): ${err.message}`,
                ),
            );
        });

        ff.on("close", (code) => {
            if (settled) return;
            if (code !== 0) {
                const stderr = Buffer.concat(stderrChunks).toString("utf8");
                settleReject(
                    new Error(
                        `ffmpeg exited with code ${code}: ${stderr.trim() || "(no stderr)"}`,
                    ),
                );
                return;
            }
            settled = true;
            resolve(Buffer.concat(stdoutChunks));
        });
    });
}

async function encodeMp3Segments(
    inputPath: string,
    workDir: string,
    segmentSeconds: number,
    bitrateKbps: number,
): Promise<SegmentEntry[]> {
    const outputPattern = join(workDir, "part-%06d.mp3");
    const listPath = join(workDir, "segments.csv");
    await spawnFfmpeg([
        ...ffmpegInputArgs(inputPath),
        ...mp3EncodingArgs(bitrateKbps),
        "-f",
        "segment",
        "-segment_time",
        segmentSeconds.toFixed(3),
        "-reset_timestamps",
        "1",
        "-segment_list",
        listPath,
        "-segment_list_type",
        "csv",
        outputPattern,
    ]);

    const csvEntries = await parseSegmentCsv(listPath);
    if (csvEntries.length > 0) {
        return csvEntries;
    }

    const filenames = (await readdir(workDir))
        .filter((name) => name.endsWith(".mp3"))
        .sort();
    if (filenames.length === 0) {
        throw new Error("ffmpeg produced no MP3 segments");
    }
    return filenames.map((filename, index) => ({
        filename,
        startSeconds: index * segmentSeconds,
        durationSeconds: segmentSeconds,
    }));
}

async function parseSegmentCsv(listPath: string): Promise<SegmentEntry[]> {
    let raw: string;
    try {
        raw = await readFile(listPath, "utf8");
    } catch {
        return [];
    }

    const entries: SegmentEntry[] = [];
    for (const line of raw.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        const [rawName, startStr, endStr] = trimmed.split(",");
        if (!rawName || startStr === undefined || endStr === undefined) {
            continue;
        }
        const filename = basename(rawName.trim());
        const startSeconds = Number(startStr);
        const endSeconds = Number(endStr);
        if (
            !filename.endsWith(".mp3") ||
            !Number.isFinite(startSeconds) ||
            !Number.isFinite(endSeconds)
        ) {
            continue;
        }
        entries.push({
            filename,
            startSeconds,
            durationSeconds: Math.max(0, endSeconds - startSeconds),
        });
    }
    return entries;
}

function ffmpegInputArgs(inputPath: string): string[] {
    return ["-hide_banner", "-loglevel", "error", "-i", inputPath];
}

function mp3EncodingArgs(bitrateKbps: number): string[] {
    return [
        "-map",
        "0:a:0",
        "-vn",
        "-map_metadata",
        "-1",
        "-ac",
        "1",
        "-ar",
        "16000",
        "-c:a",
        "libmp3lame",
        "-b:a",
        `${bitrateKbps}k`,
    ];
}
