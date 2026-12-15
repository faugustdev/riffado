export const EN_SETTINGS_API = {
    // Shared by the API key and webhook dialogs
    "api.common.cancel": "Cancel",
    "api.common.done": "Done",
    "api.common.createKey": "Create key",
    "api.common.unreachable":
        "Couldn't reach Riffado. Check your connection, then try again",

    // API keys section on the API & webhooks page
    "api.keys.title": "API keys",
    "api.keys.description":
        "Read access to your recordings for scripts and other apps",
    "api.keys.empty": "No keys yet",
    "api.keys.noAccess": "No access",
    "api.keys.scopeRead": "Read",
    "api.keys.scopeJoin": " and ",
    "api.keys.usedAgo": "Used {when}",
    "api.keys.neverUsed": "Never used",
    "api.keys.expiresOn": "Expires {date}",
    "api.keys.createdOn": "Created {date}",
    "api.keys.revoked": "Revoked",
    "api.keys.revoke": "Revoke",
    "api.keys.revokeAria": "Revoke {name}",
    "api.keys.fetchFailed": "Failed to fetch API keys",
    "api.keys.loadFailed": "Failed to load API keys",
    "api.keys.revokeFailed": "Failed to revoke API key",
    "api.keys.revokedToast": "API key revoked",

    // API key dialog: form
    "api.keyDialog.title": "Create an API key",
    "api.keyDialog.description":
        "For scripts and apps that read your recordings",
    "api.keyDialog.nameLabel": "Name",
    "api.keyDialog.nameHint": "So you know which key to revoke later",
    "api.keyDialog.namePlaceholder": "Weekly digest script",
    "api.keyDialog.nameRequired":
        "Name it so you know which key to revoke later",
    "api.keyDialog.expires": "Expires",
    "api.keyDialog.stopsOnAria": "Stops working on",
    "api.keyDialog.worksUntilRevoke": "Works until you revoke it",
    "api.keyDialog.stopsWorkingOn": "Stops working on {date}",
    "api.keyDialog.pickDay": "Pick the day it stops working",
    "api.keyDialog.dateRequired": "Pick the day it stops",
    "api.keyDialog.datePast": "Pick a day after today",
    "api.keyDialog.readOnly": "Read only",
    "api.keyDialog.readOnlyBody":
        "It can list your recordings and download their audio, transcripts and summaries. It can't change or delete anything.",
    "api.keyDialog.createFailed": "Couldn't create the key",
    "api.keyDialog.creating": "Creating…",

    // Expiry chips
    "api.expiry.days30": "30 days",
    "api.expiry.days90": "90 days",
    "api.expiry.year1": "1 year",
    "api.expiry.never": "Never",
    "api.expiry.pickDate": "Pick a date",

    // API key dialog: the key shown once
    "api.keyDialog.copyTitle": "Copy your new key",
    "api.keyDialog.until": "Until {date}",
    "api.keyDialog.noExpiry": "No expiry",
    "api.keyDialog.copied": "Key copied",
    "api.keyDialog.sendWithRequest": "Send it with each request",
    "api.keyDialog.lostIt": "Lost it? Revoke this key and create a new one.",

    // Webhooks section on the API & webhooks page
    "api.webhooks.title": "Webhooks",
    "api.webhooks.description":
        "Tell another app when something happens, like a transcript being ready",
    "api.webhooks.empty": "No webhooks yet",
    "api.webhooks.fetchFailed": "Failed to fetch webhooks",
    "api.webhooks.loadFailed": "Failed to load webhooks",
    "api.webhooks.andMore": "{events} and {count} more",
    "api.webhooks.pausedPrefix": "Paused · ",
    "api.webhooks.neverDelivered": "Never delivered",
    "api.webhooks.lastDeliveryFailed": "Last delivery failed {when}",
    "api.webhooks.lastDelivered": "Last delivered {when}",
    "api.webhooks.editAria": "Edit webhook",

    // Delete webhook confirm (section and editor)
    "api.webhooks.deleteTitle": "Delete this webhook?",
    "api.webhooks.deleteBody":
        "Riffado stops posting to it right away. To use it again, add it again and copy the new signing secret into the app that receives it.",
    "api.webhooks.deleteBodyBefore": "Riffado stops posting to",
    "api.webhooks.deleteBodyAfter":
        "right away. To use it again, add it again and copy the new signing secret into the app that receives it.",
    "api.webhooks.deleteConfirm": "Delete webhook",
    "api.webhooks.deletePending": "Deleting…",
    "api.webhooks.deleteFailed": "Failed to delete webhook",
    "api.webhooks.couldntDelete": "Couldn't delete the webhook",
    "api.webhooks.deleted": "Webhook deleted",

    // Webhook editor dialog
    "api.editor.addTitle": "Add webhook",
    "api.editor.editTitle": "Edit webhook",
    "api.editor.description":
        "Riffado posts to this address when something you pick happens",
    "api.editor.addressLabel": "Address",
    "api.editor.addressRequired": "Enter the address Riffado should post to",
    "api.editor.nameLabel": "Name",
    "api.editor.namePlaceholder": "n8n automations",
    "api.editor.sendWhen": "Send when",
    "api.editor.eventCount": "{selected} of {total}",
    "api.editor.eventsRequired": "Pick at least one event",
    "api.editor.saveFailed": "Couldn't save the webhook",
    "api.editor.saved": "Webhook saved",
    "api.editor.signingSecret": "Signing secret",
    "api.editor.signingSecretHint":
        "Verifies the X-Riffado-Signature header. It was shown once, when you added this webhook.",
    "api.editor.sendEvents": "Send events",
    "api.editor.sendEventsHint":
        "Turn off to pause it without losing the setup",
    "api.editor.saving": "Saving…",
    "api.editor.saveChanges": "Save changes",

    // Webhook editor dialog: the signing secret shown once
    "api.editor.secretTitle": "Copy the signing secret",
    "api.editor.secretDescription":
        "Webhook added. Paste this into the app that receives it",
    "api.editor.secretCopied": "Secret copied",
    "api.editor.signedNote": "Each request carries a signature made with it",
    "api.editor.secretLost": "Lost it? Delete the webhook and add it again.",

    // Webhook events in plain words (ids stay untranslated)
    "api.event.recordingSynced": "A recording syncs",
    "api.event.recordingUpdated": "A recording is renamed or changed",
    "api.event.recordingDeleted": "A recording is deleted",
    "api.event.transcriptionCompleted": "A transcript is ready",
    "api.event.transcriptionFailed": "Transcription fails",
    "api.event.summaryCompleted": "A summary is ready",
    "api.event.summaryFailed": "A summary fails",

    // Deliveries dialog
    "api.deliveries.title": "Deliveries",
    "api.deliveries.yesterdayAt": "Yesterday {time}",
    "api.deliveries.gaveUpAfter": "Gave up after {tries}.",
    "api.deliveries.lastEndedWith": " The last one ended with: {error}",
    "api.deliveries.nextTryAt": "Next try at {time}",
    "api.deliveries.fetchFailed": "Failed to fetch deliveries",
    "api.deliveries.pausedNote":
        "Paused. Turn on Send events for this webhook to send or redeliver anything",
    "api.deliveries.loadFailed": "Couldn't load the deliveries",
    "api.deliveries.emptyTitle": "No deliveries yet",
    "api.deliveries.emptyBody":
        "They show up here once something you picked happens",
    "api.deliveries.colStatus": "Status",
    "api.deliveries.colEvent": "Event",
    "api.deliveries.colResponse": "Response",
    "api.deliveries.colSent": "Sent",
    "api.deliveries.srResponse": "Response ",
    "api.deliveries.queuing": "Queuing…",
    "api.deliveries.redeliver": "Redeliver",
    "api.deliveries.redeliverQueued": "Queued to send again",
    "api.deliveries.redeliverFailed": "Couldn't redeliver",
    "api.deliveries.loadingAria": "Loading deliveries",
    "api.deliveries.stateDelivered": "Delivered",
    "api.deliveries.stateFailed": "Failed",
    "api.deliveries.stateSending": "Sending",
    "api.deliveries.stateRetrying": "Retrying",
    "api.deliveries.stateQueued": "Queued",
    "api.deliveries.triesOne": "1 try",
    "api.deliveries.tries": "{count} tries",
} as const;
