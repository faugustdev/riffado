import { PassThrough, Readable } from "node:stream";
import { describe, expect, it } from "vitest";
import { nodeStreamToWeb } from "@/lib/storage/web-stream";

describe("nodeStreamToWeb", () => {
    it("streams all bytes cleanly until EOF", async () => {
        const source = Readable.from([
            Buffer.from("hello "),
            Buffer.from("riffado"),
        ]);
        const webStream = nodeStreamToWeb(source);
        const text = await new Response(webStream).text();
        expect(text).toBe("hello riffado");
    });

    it("swallows late data/end/error events after client cancellation without throwing ERR_INVALID_STATE", async () => {
        const source = new PassThrough();
        const webStream = nodeStreamToWeb(source);
        const reader = webStream.getReader();

        source.write(Buffer.from("chunk-1"));
        const first = await reader.read();
        expect(Buffer.from(first.value ?? []).toString("utf8")).toBe("chunk-1");

        await reader.cancel();
        expect(source.destroyed).toBe(true);

        // Emitting late events after cancel must never throw Controller-is-already-closed.
        expect(() => {
            source.emit("data", Buffer.from("late-chunk"));
            source.emit("end");
            source.emit("close");
            source.emit("error", new Error("late error"));
        }).not.toThrow();
    });
});
