import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";

const { captureServerException, getPostHogClient } = vi.hoisted(() => ({
    captureServerException: vi.fn(),
    getPostHogClient: vi.fn(),
}));

vi.mock("@/lib/posthog-server", () => ({
    captureServerException,
    getPostHogClient,
}));

import { registerProcessHandlers } from "@/instrumentation-node";

type ProcessHandler = (...args: unknown[]) => void;

const onSpy = vi.spyOn(process, "on").mockImplementation(() => process);
const exitSpy = vi
    .spyOn(process, "exit")
    .mockImplementation((() => undefined) as never);
const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

function registeredHandlers(): Record<string, ProcessHandler> {
    return Object.fromEntries(
        (onSpy as unknown as Mock).mock.calls.map(([event, handler]) => [
            event,
            handler,
        ]),
    );
}

beforeEach(() => {
    vi.clearAllMocks();
    getPostHogClient.mockReturnValue(null);
});

describe("instrumentation process handlers", () => {
    it("registers uncaughtException and unhandledRejection on the Node process", () => {
        registerProcessHandlers();

        const handlers = registeredHandlers();
        expect(Object.keys(handlers).sort()).toEqual([
            "uncaughtException",
            "unhandledRejection",
        ]);
    });

    it("captures unhandled rejections through PostHog without exiting", () => {
        registerProcessHandlers();
        const reason = new Error("orphaned promise");

        registeredHandlers().unhandledRejection(reason);

        expect(captureServerException).toHaveBeenCalledWith(reason, {
            source: "process:unhandledRejection",
        });
        expect(exitSpy).not.toHaveBeenCalled();
    });

    it("logs, flushes (bounded) and exits with 1 on an uncaught exception", async () => {
        registerProcessHandlers();
        const error = new Error("boom");

        registeredHandlers().uncaughtException(error);

        expect(errorSpy).toHaveBeenCalledWith(
            "[process] uncaughtException:",
            error,
        );
        await vi.waitFor(() => expect(exitSpy).toHaveBeenCalledWith(1));
    });

    it("waits for the PostHog capture before exiting when a client is configured", async () => {
        const captureExceptionImmediate = vi.fn().mockResolvedValue(undefined);
        getPostHogClient.mockReturnValue({ captureExceptionImmediate });
        registerProcessHandlers();
        const error = new Error("boom");

        registeredHandlers().uncaughtException(error);

        expect(captureExceptionImmediate).toHaveBeenCalledWith(
            error,
            "server",
            { source: "process:uncaughtException" },
        );
        await vi.waitFor(() => expect(exitSpy).toHaveBeenCalledWith(1));
        expect(
            captureExceptionImmediate.mock.invocationCallOrder[0],
        ).toBeLessThan(exitSpy.mock.invocationCallOrder[0]);
    });
});

describe("instrumentation.ts Edge compile guard", () => {
    it("keeps Node-only process APIs out of the file Turbopack also builds for Edge", () => {
        const source = readFileSync(
            fileURLToPath(new URL("../instrumentation.ts", import.meta.url)),
            "utf-8",
        );

        // Turbopack compiles `instrumentation.ts` for the Edge Runtime too
        // and warns on any direct `process.on` / `process.exit` call it
        // finds there, even inside a `nodejs`-only branch. The handlers
        // must stay behind the deferred require of a Node-only module.
        expect(source).not.toMatch(/process\.on\(/);
        expect(source).not.toMatch(/process\.exit\(/);
        expect(source).toMatch(/require\("\.\/instrumentation-node"\)/);
    });
});
