export const EN_SETTINGS_PROVIDERS = {
    // Providers section on the AI for summaries page
    "providers.section.title": "Providers",
    "providers.section.description": "Shared by transcription and summaries",
    "providers.section.add": "Add provider",
    "providers.section.loadingAria": "Loading providers",
    "providers.section.loadFailed": "Couldn't load your AI providers.",
    "providers.section.emptyTitle": "No providers yet",
    "providers.section.emptyDescription":
        "Add one to write summaries and titles. Any OpenAI-compatible service works, or a model on your own server",
    "providers.section.groupLabel": "Provider for summaries and titles",
    "providers.section.transcribesOnly": "Transcribes only",
    "providers.section.usedForTranscription": "Used for transcription",
    "providers.section.editAria": "Edit {name}",
    "providers.section.deleteAria": "Delete {name}",
    "providers.section.whatGetsSentTitle": "What gets sent",
    "providers.section.whatGetsSentBody":
        "For summaries and titles, only transcript text, never audio. It goes to the provider selected above.",
    "providers.section.refreshFailed": "Failed to refresh providers",
    "providers.section.updateFailed": "Failed to update provider",
    "providers.section.deleteTitle": "Delete this provider?",
    "providers.section.deleteBody":
        "Its API key will be removed from this account. Recordings transcribed or summarized through it keep their data, but you'll need to re-add the provider to use it again.",
    "providers.section.deleteConfirm": "Delete",
    "providers.section.deleteFailed": "Failed to delete",
    "providers.section.deleted": "Provider deleted successfully",

    // Preset tiles in the Add provider dialog
    "providers.preset.openai": "Whisper and GPT-4o models",
    "providers.preset.groq": "Fast Whisper models",
    "providers.preset.together": "Whisper and Parakeet",
    "providers.preset.openrouter": "Many models with one key",
    "providers.preset.minimax": "ASR 1.0 and M4 models",
    "providers.preset.zhipu": "GLM-ASR and GLM-4.5",
    "providers.preset.mimo": "MiMo audio and chat models",
    "providers.preset.gemini": "Gemini models",
    "providers.preset.elevenlabs": "Scribe. Transcription only",
    "providers.preset.local": "Nothing leaves your network",

    // Add provider dialog
    "providers.add.description":
        "Transcribe or write summaries with your own key",
    "providers.add.cloudServices": "Cloud services",
    "providers.add.onYourServer": "On your server",
    "providers.add.anotherService": "Another service",
    "providers.add.anotherServiceDescription":
        "Any OpenAI-compatible address and key",
    "providers.add.anotherTitle": "Add another service",
    "providers.add.anotherDescription":
        "Any service with an OpenAI-compatible address",
    "providers.add.presetTitle": "Add {name}",
    "providers.add.serviceWord": "service",
    "providers.add.localDescription":
        "A model running in {name} on your server",
    "providers.add.pasteKeyFrom": "Paste a key from your {name} account",
    "providers.add.back": "Choose another provider",
    "providers.add.hostedAddressHint":
        "The hosted app can only reach public addresses",
    "providers.add.addressRequired": "Enter the service's address",
    "providers.add.serviceKeyRequired": "Paste the service's key",
    "providers.add.localKeyHint":
        "Any text works if your server doesn't check keys",
    "providers.add.hintZhipu":
        "Global: api.z.ai/api/paas/v4 · China: open.bigmodel.cn/api/paas/v4",
    "providers.add.hintMimo":
        "Token Plan: token-plan-sgp / token-plan-ams / token-plan-cn.xiaomimimo.com/v1, or api.xiaomimimo.com/v1",
    "providers.add.transcriptionModel": "Transcription model",
    "providers.add.serviceAdded": "Service added",
    "providers.add.presetAdded": "{name} added",
    "providers.add.couldNotAdd": "Couldn't add it",
    "providers.add.adding": "Adding…",

    // Edit provider dialog
    "providers.edit.roleBoth": "Your provider for transcription and summaries",
    "providers.edit.roleTranscription": "Your provider for transcription",
    "providers.edit.roleSummaries": "Your provider for summaries and titles",
    "providers.edit.roleNone": "Saved, not your default for anything",
    "providers.edit.hostedLocalTitle": "The hosted app can't reach it",
    "providers.edit.hostedLocalBody":
        "{name} runs on your own machine. Delete it and add a service with a public address, or self-host Riffado",
    "providers.edit.keyHint":
        "Riffado never shows a saved key. Replace it if you made a new one",
    "providers.edit.newKeyRequired": "Paste the new key, or keep the saved one",
    "providers.edit.newKeyPlaceholder": "Your new key",
    "providers.edit.keepSavedKey": "Keep the saved key",
    "providers.edit.savedKeyHidden": "Saved key, hidden",
    "providers.edit.replace": "Replace",
    "providers.edit.saved": "Changes saved",
    "providers.edit.couldNotSave": "Couldn't save the changes",
    "providers.edit.deleteTitle": "Delete {name}?",
    "providers.edit.deleteBody": "and its saved key are removed from Riffado.",
    "providers.edit.deleteConfirm": "Delete provider",
    "providers.edit.deleteFailed": "Couldn't delete {name}",
    "providers.edit.deleted": "{name} deleted",
    "providers.edit.saving": "Saving…",
    "providers.edit.saveChanges": "Save changes",

    // Provider form shared by both dialogs
    "providers.form.apiKey": "API key",
    "providers.form.model": "Model",
    "providers.form.styleLabel": "Transcription API",
    "providers.form.stylePlaceholder": "Pick a transcription API",
    "providers.form.styleChatAudio": "Chat audio (/chat/completions)",
    "providers.form.enhancementLabel": "Summary & chat model",
    "providers.form.enhancementPlaceholder": "Pick a summary model",
    "providers.form.typeModelName": "Type a model name…",
    "providers.form.pickFromList": "Pick from the list instead",
    "providers.form.useItFor": "Use it for",
    "providers.form.summariesAndTitles": "Summaries and titles",
    "providers.form.transcribesOnlyName": "{name} transcribes only",
    "providers.form.summariesLocked":
        "Your default. To change it, pick another provider in the list",
    "providers.form.address": "Address",
    "providers.form.addressDefault": "The provider's default",
    "providers.form.change": "Change",
    "providers.form.whatGetsSentService": "What gets sent to this service",
    "providers.form.whatGetsSentTo": "What gets sent to {name}",
    "providers.form.yourDefault": "Your default",
    "providers.form.stopsBeingDefault": "Stops being your default",
    "providers.form.replacesDefault": "Replaces {name} as your default",
    "providers.form.becomesDefault": "Becomes your default",
    "providers.form.removalBoth":
        "It's your provider for transcription and summaries, so new recordings won't be transcribed or summarized until you choose another one.",
    "providers.form.removalTranscriptionMynah":
        "It's your provider for transcription, so new recordings go back to {name}.",
    "providers.form.removalTranscription":
        "It's your provider for transcription, so new recordings won't be transcribed until you choose another one.",
    "providers.form.removalSummariesMove":
        "Summaries and titles move to {name}.",
    "providers.form.removalSummaries":
        "It writes your summaries and titles, so new recordings won't get them until you add another provider.",
    "providers.form.removalNothing":
        "It isn't your default for anything, so nothing else changes.",
    "providers.form.removalStays": "Transcripts it already made stay.",
    "providers.form.sentBoth":
        "The audio of each recording it transcribes, and transcript text when it writes a summary.",
    "providers.form.sentTranscription":
        "The audio of each recording it transcribes.",
    "providers.form.sentSummaries":
        "Transcript text when it writes a summary or title, never audio.",
    "providers.form.sentNothing":
        "Nothing until you use it for transcription or summaries.",
    "providers.form.sentLocalTail": "On your own network, nothing leaves it.",
    "providers.form.sentKeyTail": "Your key is stored encrypted.",
    "providers.form.cancel": "Cancel",
    "providers.form.unreachable":
        "Couldn't reach Riffado. Check your connection, then try again",

    // Transcription model picker
    "providers.model.pick": "Pick a model",
    "providers.model.loading": "Loading the models that take audio…",
    "providers.model.listedHint":
        "Only models that take audio are listed. They transcribe mp3 and wav recordings",
    "providers.model.pasteKeyHint":
        "Paste your key to see the models that take audio",
    "providers.model.loadFailed":
        "Couldn't load the models. Check the key, then try again",
    "providers.model.reachFailed":
        "Couldn't reach {name}. Check your connection, then try again",
    "providers.model.theProvider": "the provider",

    // Shared settings controls (form-controls, toggle-row)
    "providers.controls.optional": "Optional",
    "providers.controls.back": "Back",
    "providers.controls.loading": "Loading",
    "providers.controls.copyFailed":
        "Couldn't copy. Select the text and copy it instead",
    "providers.controls.secretOnceWarning":
        "You won't see it again after you close this",
    "providers.controls.copied": "Copied",
    "providers.controls.copy": "Copy",
} as const;
