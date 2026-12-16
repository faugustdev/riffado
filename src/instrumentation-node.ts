import { captureServerException, getPostHogClient } from "./lib/posthog-server";

/**
 * Process-level exception handlers for the Node server runtime. Loaded from
 * `instrumentation.ts` through a deferred `require` inside its `nodejs`
 * branch, so this module and its Node-only APIs are never part of the Edge
 * compile of `instrumentation.ts`.
 */
export function registerProcessHandlers(): void {
    // `uncaughtException` means the process is in an unknown state --
    // Node's own guidance is log then exit, never swallow-and-continue.
    // Without an explicit exit here, adding this listener would silently
    // change today's behavior from "process crashes, orchestrator restarts
    // it" to "process keeps running corrupted", which is worse than not
    // capturing at all. Capture is awaited (bounded) so the exception has
    // a chance to actually reach PostHog before the process dies --
    // `captureServerException`'s normal fire-and-forget shape can't
    // guarantee that here.
    process.on("uncaughtException", (error) => {
        console.error("[process] uncaughtException:", error);
        const client = getPostHogClient();
        const flush = client
            ? client
                  .captureExceptionImmediate(error, "server", {
                      source: "process:uncaughtException",
                  })
                  .catch(() => undefined)
            : Promise.resolve();
        Promise.race([flush, new Promise((r) => setTimeout(r, 3000))]).finally(
            () => process.exit(1),
        );
    });
    process.on("unhandledRejection", (reason) => {
        console.error("[process] unhandledRejection:", reason);
        captureServerException(reason, {
            source: "process:unhandledRejection",
        });
    });
}
