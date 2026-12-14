import type { Readable } from "node:stream";

/**
 * Convert a Node.js `Readable` into a Web `ReadableStream` without letting
 * late `data`/`end`/`close`/`error` events throw `ERR_INVALID_STATE` when the
 * HTTP client cancels or disconnects mid-stream (e.g. browser `<audio>` range
 * probes over a reverse proxy).
 */
export function nodeStreamToWeb(stream: Readable): ReadableStream<Uint8Array> {
    let closed = false;

    const cleanup = () => {
        closed = true;
        stream.removeAllListeners("data");
        stream.removeAllListeners("end");
        stream.removeAllListeners("close");
        stream.removeAllListeners("error");
        // Keep a no-op error listener after detach so destroying the underlying
        // stream never emits an uncaught `error` event on the Node process.
        stream.on("error", () => {});
    };

    return new ReadableStream<Uint8Array>({
        start(controller) {
            stream.on("data", (chunk: Buffer | Uint8Array | string) => {
                if (closed) return;
                try {
                    const bytes =
                        typeof chunk === "string"
                            ? Buffer.from(chunk)
                            : chunk instanceof Uint8Array
                              ? chunk
                              : Buffer.from(chunk);
                    controller.enqueue(bytes);
                    if (
                        controller.desiredSize !== null &&
                        controller.desiredSize <= 0
                    ) {
                        stream.pause();
                    }
                } catch {
                    cleanup();
                    if (!stream.destroyed) {
                        stream.destroy();
                    }
                }
            });

            stream.once("end", () => {
                if (closed) return;
                cleanup();
                try {
                    controller.close();
                } catch {
                    // Stream was already closed/cancelled by client disconnect.
                }
            });

            stream.once("close", () => {
                if (closed) return;
                cleanup();
                try {
                    controller.close();
                } catch {
                    // Stream was already closed/cancelled.
                }
            });

            stream.once("error", (err) => {
                if (closed) return;
                cleanup();
                try {
                    controller.error(err);
                } catch {
                    // Stream was already closed/cancelled.
                }
            });
        },
        pull() {
            if (!closed) {
                stream.resume();
            }
        },
        cancel() {
            cleanup();
            if (!stream.destroyed) {
                stream.destroy();
            }
        },
    });
}
