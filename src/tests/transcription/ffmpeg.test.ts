import { spawnSync } from "node:child_process";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { sniffAudio } from "@/lib/audio/sniff";
import {
    ffmpegToOpus,
    runFfmpeg,
    splitAudioSegments,
    transcodeToMp3,
    transcodeToMp3Segments,
} from "@/lib/transcription/ffmpeg";

interface AudioProbe {
    streams?: Array<{
        codec_name?: string;
        sample_rate?: string;
        channels?: number;
        bit_rate?: string;
    }>;
    format?: {
        duration?: string;
    };
}

function hasCommand(command: string): boolean {
    return spawnSync(command, ["-version"], { stdio: "ignore" }).status === 0;
}

async function generateM4aFixture(durationSeconds: number): Promise<Buffer> {
    const dir = await mkdtemp(join(tmpdir(), "riffado-test-m4a-"));
    try {
        const outPath = join(dir, "fixture.m4a");
        const result = spawnSync("ffmpeg", [
            "-hide_banner",
            "-loglevel",
            "error",
            "-f",
            "lavfi",
            "-i",
            `sine=frequency=440:duration=${durationSeconds}`,
            "-c:a",
            "aac",
            "-b:a",
            "64k",
            outPath,
        ]);
        if (result.status !== 0) {
            throw new Error(
                result.stderr.toString() || "failed to generate m4a fixture",
            );
        }
        return await readFile(outPath);
    } finally {
        await rm(dir, { recursive: true, force: true });
    }
}

function probeAudio(input: Buffer): AudioProbe {
    const result = spawnSync(
        "ffprobe",
        [
            "-v",
            "error",
            "-select_streams",
            "a:0",
            "-show_entries",
            "stream=codec_name,sample_rate,channels,bit_rate:format=duration",
            "-of",
            "json",
            "pipe:0",
        ],
        { input },
    );
    if (result.status !== 0) {
        throw new Error(result.stderr.toString() || "ffprobe failed");
    }
    return JSON.parse(result.stdout.toString()) as AudioProbe;
}

function decodedDurationSeconds(input: Buffer): number {
    const result = spawnSync(
        "ffmpeg",
        [
            "-hide_banner",
            "-loglevel",
            "error",
            "-i",
            "pipe:0",
            "-f",
            "s16le",
            "-ac",
            "1",
            "-ar",
            "16000",
            "pipe:1",
        ],
        { input, maxBuffer: 64 * 1024 * 1024 },
    );
    if (result.status !== 0) {
        throw new Error(result.stderr.toString() || "ffmpeg decode failed");
    }
    return result.stdout.length / (2 * 16_000);
}

async function listRiffadoFfmpegTempDirs(): Promise<string[]> {
    const entries = await readdir(tmpdir());
    return entries.filter((name) => name.startsWith("riffado-ffmpeg-"));
}

const itIfAudioTools =
    hasCommand("ffmpeg") && hasCommand("ffprobe") ? it : it.skip;

describe("ffmpeg transcription helpers", () => {
    it("rejects non-positive segmentSeconds and bitrateKbps", async () => {
        const buf = Buffer.from("dummy");
        await expect(
            splitAudioSegments(buf, { segmentSeconds: 0 }),
        ).rejects.toThrow(RangeError);
        await expect(
            splitAudioSegments(buf, { segmentSeconds: -10 }),
        ).rejects.toThrow(RangeError);
        await expect(
            splitAudioSegments(buf, { segmentSeconds: Number.NaN }),
        ).rejects.toThrow(RangeError);
        await expect(
            splitAudioSegments(buf, { segmentSeconds: 30, bitrateKbps: 0 }),
        ).rejects.toThrow(RangeError);
        await expect(ffmpegToOpus(buf, 0)).rejects.toThrow(RangeError);
        await expect(transcodeToMp3(buf, -64)).rejects.toThrow(RangeError);
    });

    itIfAudioTools(
        "transcodes a non-faststart m4a (moov at end) without truncating to 0 MiB",
        async () => {
            const m4a = await generateM4aFixture(180);
            expect(sniffAudio(m4a).container).toBe("mp4");
            expect(m4a.length).toBeGreaterThan(1_000_000);

            const opus = await ffmpegToOpus(m4a, 12);
            expect(sniffAudio(opus).container).toBe("ogg");
            expect(opus.length).toBeGreaterThan(100_000);

            const opusProbe = probeAudio(opus);
            expect(opusProbe.streams?.[0]?.codec_name).toBe("opus");
            expect(decodedDurationSeconds(opus)).toBeGreaterThan(175);

            const mp3 = await transcodeToMp3(m4a);
            expect(sniffAudio(mp3).container).toBe("mp3");
            const mp3Probe = probeAudio(mp3);
            expect(mp3Probe.streams?.[0]).toMatchObject({
                codec_name: "mp3",
                sample_rate: "16000",
                channels: 1,
            });
            expect(decodedDurationSeconds(mp3)).toBeGreaterThan(175);
        },
        30_000,
    );

    itIfAudioTools(
        "replaces pipe:0 with a seekable temp input in runFfmpeg",
        async () => {
            const m4a = await generateM4aFixture(180);
            const opus = await runFfmpeg(m4a, [
                "-hide_banner",
                "-loglevel",
                "error",
                "-i",
                "pipe:0",
                "-map",
                "0:a:0",
                "-vn",
                "-ac",
                "1",
                "-c:a",
                "libopus",
                "-b:a",
                "12k",
                "-f",
                "ogg",
                "pipe:1",
            ]);
            expect(sniffAudio(opus).container).toBe("ogg");
            expect(opus.length).toBeGreaterThan(100_000);
        },
        30_000,
    );

    itIfAudioTools(
        "splitAudioSegments chunks m4a with accurate offsets and configurable bitrate",
        async () => {
            const m4a = await generateM4aFixture(7);
            const lowBitrate = await splitAudioSegments(m4a, {
                segmentSeconds: 3,
                bitrateKbps: 32,
            });
            const highBitrate = await splitAudioSegments(m4a, {
                segmentSeconds: 3,
                bitrateKbps: 96,
            });

            expect(lowBitrate.length).toBe(3);
            expect(highBitrate.length).toBe(3);

            let totalDuration = 0;
            for (const [index, segment] of lowBitrate.entries()) {
                expect(segment.index).toBe(index);
                expect(segment.count).toBe(3);
                expect(segment.contentType).toBe("audio/mpeg");
                expect(segment.extension).toBe("mp3");
                expect(sniffAudio(segment.buffer).container).toBe("mp3");
                expect(segment.buffer.length).toBeGreaterThan(0);
                expect(segment.durationSeconds).toBeGreaterThan(0);
                if (index === 0) {
                    expect(segment.startSeconds).toBe(0);
                } else {
                    expect(segment.startSeconds).toBeCloseTo(
                        lowBitrate[index - 1].startSeconds +
                            lowBitrate[index - 1].durationSeconds,
                        2,
                    );
                }
                totalDuration += segment.durationSeconds;

                const stream = probeAudio(segment.buffer).streams?.[0];
                expect(stream).toMatchObject({
                    codec_name: "mp3",
                    sample_rate: "16000",
                    channels: 1,
                });
            }

            expect(totalDuration).toBeGreaterThan(6.5);
            expect(totalDuration).toBeLessThan(7.5);

            const lowBytes = lowBitrate.reduce(
                (sum, seg) => sum + seg.buffer.length,
                0,
            );
            const highBytes = highBitrate.reduce(
                (sum, seg) => sum + seg.buffer.length,
                0,
            );
            expect(highBytes).toBeGreaterThan(lowBytes * 2);
        },
        30_000,
    );

    itIfAudioTools(
        "splitAudioSegments returns a single segment when audio fits within segmentSeconds",
        async () => {
            const m4a = await generateM4aFixture(2);
            const segments = await splitAudioSegments(m4a, {
                segmentSeconds: 25,
            });

            expect(segments).toHaveLength(1);
            expect(segments[0]?.index).toBe(0);
            expect(segments[0]?.count).toBe(1);
            expect(segments[0]?.startSeconds).toBe(0);
            expect(segments[0]?.durationSeconds).toBeGreaterThan(1.5);
        },
        20_000,
    );

    itIfAudioTools(
        "transcodeToMp3Segments handles non-faststart m4a cleanly",
        async () => {
            const m4a = await generateM4aFixture(6);
            const segments: Buffer[] = [];
            for await (const seg of transcodeToMp3Segments(m4a, 2.5)) {
                segments.push(seg.buffer);
            }
            expect(segments.length).toBeGreaterThanOrEqual(2);
            for (const buf of segments) {
                expect(sniffAudio(buf).container).toBe("mp3");
                expect(buf.length).toBeGreaterThan(0);
            }
        },
        20_000,
    );

    itIfAudioTools(
        "cleans up temporary directories on both success and failure",
        async () => {
            const before = new Set(await listRiffadoFfmpegTempDirs());

            const m4a = await generateM4aFixture(2);
            await splitAudioSegments(m4a, { segmentSeconds: 1 });
            await expect(
                splitAudioSegments(Buffer.from("not-valid-audio-data"), {
                    segmentSeconds: 1,
                }),
            ).rejects.toThrow(/ffmpeg exited with code/);

            const after = await listRiffadoFfmpegTempDirs();
            const leaked = after.filter((dir) => !before.has(dir));
            expect(leaked).toEqual([]);
        },
        20_000,
    );
});
