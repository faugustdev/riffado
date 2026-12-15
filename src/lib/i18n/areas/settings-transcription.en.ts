export const EN_SETTINGS_TRANSCRIPTION = {
    // Prompt list (summary and title prompts)
    "transcription.promptList.inUse": "· In use",
    "transcription.promptList.view": "View",
    "transcription.promptList.editAria": "Edit {name}",
    "transcription.promptList.deleteAria": "Delete {name}",
    "transcription.promptList.newPrompt": "New prompt",

    // Custom prompt dialog (create / edit / delete confirm)
    "transcription.promptDialog.editTitle": "Edit Custom Prompt",
    "transcription.promptDialog.createTitle": "Create Custom Prompt",
    "transcription.promptDialog.name": "Name",
    "transcription.promptDialog.namePlaceholder": "My Custom Prompt",
    "transcription.promptDialog.prompt": "Prompt",
    "transcription.promptDialog.namePromptRequired":
        "Name and prompt are required",
    "transcription.promptDialog.cancel": "Cancel",
    "transcription.promptDialog.save": "Save",
    "transcription.promptDialog.create": "Create",
    "transcription.promptDialog.customDescription": "Custom prompt",
    "transcription.promptDialog.deleteTitle": "Delete this custom prompt?",
    "transcription.promptDialog.deleteBody":
        "Recordings already summarized with this prompt keep their existing summaries, but you won't be able to apply it again.",
    "transcription.promptDialog.deleteConfirm": "Delete",

    // Title prompts (prompt manager)
    "transcription.titlePrompts.title": "Titles",
    "transcription.titlePrompts.description":
        "The prompt used to name recordings",
    "transcription.titlePrompts.selectLabel": "Title prompt",
    "transcription.titlePrompts.selectDescription":
        "Used when Riffado names a recording",
    "transcription.titlePrompts.customSuffix": "{name} (yours)",
    "transcription.titlePrompts.builtInTitle": "Built-in title prompts",
    "transcription.titlePrompts.yoursTitle": "Your title prompts",
    "transcription.titlePrompts.empty":
        "None yet. Write one when the built-in prompts don't fit",
    "transcription.titlePrompts.saved": "Prompt settings saved",
    "transcription.titlePrompts.saveFailed": "Failed to save prompt settings",
    "transcription.titlePrompts.dialogUse":
        "Create a custom prompt for title generation. Use",
    "transcription.titlePrompts.dialogAsPlaceholder":
        "as a placeholder for the transcription text.",

    // Summaries group
    "transcription.summary.title": "Summaries",
    "transcription.summary.description": "How summaries are written, and when",
    "transcription.summary.styleLabel": "Summary style",
    "transcription.summary.styleDescription":
        "Your default. You can pick another for each recording",
    "transcription.summary.outputLanguageLabel": "Output language",
    "transcription.summary.outputLanguageDescription":
        "For summaries and titles. Auto matches the transcript",
    "transcription.summary.autoLabel": "Summarize after transcription",
    "transcription.summary.autoDescription":
        "Runs after every transcription, including re-transcribing. Each summary is one more call to your provider",
    "transcription.summary.autoStyleLabel": "Style for automatic summaries",
    "transcription.summary.autoStyleDescription":
        "Lets them differ from your default, e.g. Action Items for meetings",
    "transcription.summary.sameAsDefault": "Same as default",
    "transcription.summary.sameAsDefaultDescription":
        "Uses the summary style above",
    "transcription.summary.appearOnceYou":
        "Automatic summaries appear once you",

    // Summary prompts list and dialog
    "transcription.summaryPrompts.yoursTitle": "Your summary prompts",
    "transcription.summaryPrompts.empty":
        "None yet. Write one when the built-in styles don't fit",
    "transcription.summaryPrompts.promptSaved": "Prompt saved",
    "transcription.summaryPrompts.saveFailed":
        "Failed to save prompt. Changes reverted.",
    "transcription.summaryPrompts.deleteFailed":
        "Failed to delete prompt. Changes reverted.",
    "transcription.summaryPrompts.dialogUse":
        "Create a custom prompt for summary generation. Use",
    "transcription.summaryPrompts.dialogAsPlaceholder":
        "as a placeholder for the transcription text. The model must respond with a JSON object containing",
    "transcription.summaryPrompts.dialogAnd": ", and",
    "transcription.summaryPrompts.dialogFields": "fields.",
    "transcription.summaryPrompts.missingPlaceholderLead":
        "This prompt doesn't include",
    "transcription.summaryPrompts.missingPlaceholderTail":
        "-- the transcript won't be inserted, and the model will only see this literal text.",

    // Transcription provider cards
    "transcription.provider.loadingAria": "Loading providers",
    "transcription.provider.groupLabel": "Transcription provider",
    "transcription.provider.notInPlan":
        "Not part of your current plan. Resubscribe to use it again",
    "transcription.provider.includedInPlan": "Included with your Riffado plan",
    "transcription.provider.includedUnlimited":
        "Included with your subscription",
    "transcription.provider.includedHours":
        "Up to {hours}h of transcription per month",
    "transcription.provider.audioSent": "Audio is sent to this provider",
    "transcription.provider.ownTitle": "Your own provider",
    "transcription.provider.ownDescription":
        "Any OpenAI-compatible service, or a model on your own server. Audio is sent to it",
    "transcription.provider.add": "add a provider",
    "transcription.provider.addForSummaries": "add a provider for summaries",
    "transcription.provider.summariesShare":
        "Summaries use the same providers.",
    "transcription.provider.addOrEdit": "Add or edit providers",
    "transcription.provider.missingBoth":
        "Automatic transcription and titles appear once you ",
    "transcription.provider.missingTranscription":
        "Automatic transcription appears once you ",
    "transcription.provider.missingTitles": "Automatic titles appear once you ",
    "transcription.provider.updateDefaultFailed": "Failed to update default",

    // Transcription defaults
    "transcription.defaults.autoTranscribeLabel":
        "Transcribe new recordings automatically",
    "transcription.defaults.autoTranscribeDescription":
        "As soon as they sync from your recorder",
    "transcription.defaults.languageDescription":
        "Set one if auto-detect gets it wrong",
    "transcription.defaults.detectLanguage": "Detect automatically",
    "transcription.defaults.diarizationLabel": "Separate speakers",
    "transcription.defaults.diarizationDescription":
        "Labels who is talking (Speaker 1, Speaker 2). ElevenLabs Scribe supports it; other providers ignore it",
    "transcription.defaults.speakerCountLabel": "Expected speakers",
    "transcription.defaults.speakerCountDescription":
        "A hint, not a hard limit. Auto works for most recordings",
    "transcription.defaults.auto": "Auto",
    "transcription.defaults.autoTitleLabel": "Name recordings automatically",
    "transcription.defaults.autoTitleDescription":
        "Writes a title from the transcript with your AI provider",
    "transcription.defaults.syncTitleLabel": "Send titles to Plaud",
    "transcription.defaults.syncTitleDescription":
        "Renames the recording in your Plaud account too",

    // Transcription quality
    "transcription.quality.label": "Quality",
    "transcription.quality.description": "Trades speed for accuracy",
    "transcription.quality.fast": "Fast",
    "transcription.quality.fastDescription":
        "Faster transcription, lower accuracy",
    "transcription.quality.balanced": "Balanced",
    "transcription.quality.balancedDescription":
        "Good balance of speed and accuracy",
    "transcription.quality.accurate": "Accurate",
    "transcription.quality.accurateDescription":
        "Highest accuracy, slower transcription",

    // Plaud transcripts
    "transcription.plaud.title": "Plaud transcripts",
    "transcription.plaud.description":
        "For recordings Plaud already transcribed",
    "transcription.plaud.importLabel": "Import Plaud transcripts and summaries",
    "transcription.plaud.importDescription":
        "Brings them in on sync instead of redoing the work with your own provider",
    "transcription.plaud.modeLabel": "When Plaud has a transcript",
    "transcription.plaud.modeDescription":
        "Keeping both also transcribes with your provider so you can compare",
    "transcription.plaud.modePlaudOnly": "Use Plaud only",
    "transcription.plaud.modeKeepBoth": "Keep both",
    "transcription.plaud.primaryLabel": "Primary transcript",
    "transcription.plaud.primaryDescription":
        "Shown first and used for summaries when both exist",
    "transcription.plaud.primaryMine": "My provider",

    // Output language
    "transcription.summary.outputLanguageAuto": "Auto (match transcript)",

    // Built-in summary presets (the English names are also persisted as note titles)
    "transcription.preset.summaryLabel": "Summary",
    "transcription.preset.plaudSummary": "Plaud Summary",
    "transcription.preset.general.name": "General Summary",
    "transcription.preset.general.description":
        "Concise summary of any audio transcription",
    "transcription.preset.meetingNotes.name": "Meeting Notes",
    "transcription.preset.meetingNotes.description":
        "Structured meeting summary with attendees, decisions, and action items",
    "transcription.preset.keyPoints.description":
        "Extract the key points as a bullet list",
    "transcription.preset.actionItems.description":
        "Extract all action items, tasks, and follow-ups mentioned",
    "transcription.preset.chaptersTimeline.name": "Chapters & Timeline",
    "transcription.preset.chaptersTimeline.description":
        "Chronological chapters with clickable [mm:ss] timestamps and topic summaries",
    "transcription.preset.decisionsMatrix.name": "Decisions & Risks",
    "transcription.preset.decisionsMatrix.description":
        "Markdown tables of decisions, owners, open questions, and risks",
    "transcription.preset.lectureNotes.name": "Lecture / Class Notes",
    "transcription.preset.lectureNotes.description":
        "Structured study guide with concepts, glossary table, examples, and review questions",
    "transcription.preset.interviewNotes.name": "Interview Notes",
    "transcription.preset.interviewNotes.description":
        "Structured interview debrief with themes, notable quotes, and evaluation table",
    "transcription.preset.oneOnOne.name": "1-on-1 Check-in",
    "transcription.preset.oneOnOne.description":
        "Progress, blockers, feedback, and agreements table from a 1-on-1",

    // Built-in title presets
    "transcription.titlePreset.default.name": "Default",
    "transcription.titlePreset.default.description":
        "General purpose title generation for any recording type",
    "transcription.titlePreset.meetings.name": "Meetings",
    "transcription.titlePreset.meetings.description":
        "Optimized for business meetings, standups, and team discussions",
    "transcription.titlePreset.lectures.name": "Lectures",
    "transcription.titlePreset.lectures.description":
        "Designed for educational content, courses, and presentations",
    "transcription.titlePreset.phoneCalls.name": "Phone Calls",
    "transcription.titlePreset.phoneCalls.description":
        "Tailored for phone conversations and interviews",
    "transcription.titlePreset.audioBlog.name": "Casual Audio Blog",
    "transcription.titlePreset.audioBlog.description":
        "Perfect for personal notes, vlogs, and casual recordings",
    "transcription.titlePreset.ideaStormer.name": "Idea Stormer",
    "transcription.titlePreset.ideaStormer.description":
        "Optimized for brainstorming sessions and creative thinking",
} as const;
