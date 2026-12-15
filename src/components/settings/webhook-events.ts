import {
    type MessageKey,
    translateMessage,
    type UiLocale,
} from "@/lib/i18n/messages";

/** Message for each webhook event this build knows, as the settings UI names it. */
const EVENT_KEYS: Record<string, MessageKey> = {
    "recording.synced": "api.event.recordingSynced",
    "recording.updated": "api.event.recordingUpdated",
    "recording.deleted": "api.event.recordingDeleted",
    "transcription.completed": "api.event.transcriptionCompleted",
    "transcription.failed": "api.event.transcriptionFailed",
    "summary.completed": "api.event.summaryCompleted",
    "summary.failed": "api.event.summaryFailed",
};

/**
 * "transcription.completed" -> "A transcript is ready". Events this build
 * doesn't know read as their id in words ("Recording archived").
 */
export function webhookEventLabel(
    event: string,
    locale: UiLocale = "en",
): string {
    const key = EVENT_KEYS[event];
    if (key) return translateMessage(locale, key);
    const words = event.replace(/[._]/g, " ");
    return words.charAt(0).toUpperCase() + words.slice(1);
}

/** How a delivery stands, in a word, with the dot tone that marks it. */
export function deliveryState(
    delivery: { status: string; attempts: number },
    locale: UiLocale = "en",
): {
    label: string;
    tone: "ready" | "working" | "attention" | "idle";
} {
    switch (delivery.status) {
        case "success":
            return {
                label: translateMessage(
                    locale,
                    "api.deliveries.stateDelivered",
                ),
                tone: "ready",
            };
        case "dead":
            return {
                label: translateMessage(locale, "api.deliveries.stateFailed"),
                tone: "attention",
            };
        case "processing":
            return {
                label: translateMessage(locale, "api.deliveries.stateSending"),
                tone: "working",
            };
        default:
            return delivery.attempts > 0
                ? {
                      label: translateMessage(
                          locale,
                          "api.deliveries.stateRetrying",
                      ),
                      tone: "working",
                  }
                : {
                      label: translateMessage(
                          locale,
                          "api.deliveries.stateQueued",
                      ),
                      tone: "idle",
                  };
    }
}

/** "1 try", "6 tries". */
export function triesLabel(attempts: number, locale: UiLocale = "en"): string {
    return attempts === 1
        ? translateMessage(locale, "api.deliveries.triesOne")
        : translateMessage(locale, "api.deliveries.tries", {
              count: attempts,
          });
}
