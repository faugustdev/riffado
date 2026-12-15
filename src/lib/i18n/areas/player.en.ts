export const EN_PLAYER = {
    // Player bar
    "player.sectionAria": "Player",
    "player.controls.play": "Play",
    "player.controls.pause": "Pause",
    "player.controls.backSeconds": "Back {seconds} seconds",
    "player.controls.forwardSeconds": "Forward {seconds} seconds",
    "player.controls.seek": "Seek",
    "player.controls.scrubberValue": "{current} of {total}",
    "player.controls.generateWaveform": "Generate waveform",
    "player.controls.retryWaveform": "Retry waveform",
    "player.controls.speedAria": "Playback speed {speed}. Click to change.",
    "player.controls.volume": "Volume",
    "player.controls.mute": "Mute",
    "player.controls.unmute": "Unmute",

    // Rich markdown chrome
    "player.richContent.imageAlt": "summary graphic",

    // Local Audio Overview (browser TTS)
    "player.tts.collapsed": "Listen (local)",
    "player.tts.collapsedTooltip":
        "Listen to this summary aloud offline in your browser (Supertonic 2 / Kokoro 82M, $0)",
    "player.tts.voiceAria": "TTS voice",
    "player.tts.speedAria": "Speech speed",
    "player.tts.resume": "Resume",
    "player.tts.stop": "Stop",
    "player.tts.stopAria": "Stop local TTS",
    "player.tts.loadingPct": "Loading TTS ({pct}%)…",
    "player.tts.loadingModel": "Loading TTS model…",
    "player.tts.downloadWavTitle": "Download generated Audio Overview as WAV",
    "player.tts.closeAria": "Close local audio overview",
    "player.tts.noReadableText": "No readable text in this note.",

    // Standalone recording page
    "player.workstation.transcriptionComplete": "Transcription complete",
    "player.workstation.transcriptionFailed": "Transcription failed",
    "player.workstation.transcribeFailed": "Failed to transcribe recording",
    "player.workstation.deleteFailed": "Failed to delete recording",
    "player.workstation.recordingDeleted": "Recording deleted",

    // Overview tab: note tabs and loading placeholder
    "player.overview.deleteNoteAria": "Delete {name} note",
    "player.overview.deleteNoteTitle": "Delete {name}",
    "player.overview.generatedAria": "Generated",
    "player.overview.loadingAria": "Loading summary",

    // Summary generation toasts
    "player.summary.generated": "Summary generated",
    "player.summary.mindMapGenerated": "Mind map generated",
    "player.summary.styleFallback":
        "That summary style no longer exists, so your default style was used",
    "player.summary.generationFailed": "Summary generation failed",
    "player.summary.streamEnded":
        "The summary stream ended unexpectedly. Please try again.",
    "player.summary.generateFailed": "Failed to generate summary",
    "player.summary.mindMapGenerateFailed": "Failed to generate mind map",
    "player.summary.network": "Couldn't reach the server.",
    "player.summary.noteDeleted": "Note deleted",
    "player.summary.mindMapDeleted": "Mind map deleted",
    "player.summary.deleted": "Summary deleted",
    "player.summary.deleteFailed": "Failed to delete summary",

    // Ask AI tab: local RAG progress and fallbacks
    "player.ask.loadingEmbeddingsPct": "Loading embeddings ({pct}%)…",
    "player.ask.loadingEmbeddings": "Loading local embeddings…",
    "player.ask.indexingChunks": "Indexing chunks {completed}/{total}…",
    "player.ask.searchingExcerpts": "Searching relevant excerpts…",
    "player.ask.answerFailed": "Failed to answer question",
    "player.ask.askFailed": "Failed to ask AI",
    "player.ask.localRagTitle":
        "Use local browser embeddings (runonweb/embed) to select the most relevant excerpts before calling your AI provider (~80% fewer tokens).",
    "player.ask.localRagFact": "Local RAG",
    "player.ask.excerpt": "Excerpt",

    // Mind map tab: zoom, layout, search, edit, and export controls
    "player.mindmap.exportPngFailed": "Failed to export PNG",
    "player.mindmap.zoomIn": "Zoom in",
    "player.mindmap.zoomOut": "Zoom out",
    "player.mindmap.fitAria": "Fit mind map",
    "player.mindmap.fitTitle": "Fit to view",
    "player.mindmap.expandAllTitle": "Expand all branches",
    "player.mindmap.collapseSubTitle": "Collapse sub-branches",
    "player.mindmap.forRecordingAria": "Mind map for {title}",
    "player.mindmap.layoutBalanced": "Balanced",
    "player.mindmap.layoutTree": "Tree",
    "player.mindmap.layoutToggleTitle":
        "Switch between balanced mind map and left-to-right tree",
    "player.mindmap.searchPlaceholder": "Search nodes…",
    "player.mindmap.searchAria": "Search mind map nodes",
    "player.mindmap.searchClear": "Clear search",
    "player.mindmap.searchMatches": "{current}/{total}",
    "player.mindmap.searchNoMatches": "No matches",
    "player.mindmap.nextMatch": "Next match",
    "player.mindmap.nodeCount": "{visible}/{total} nodes",
    "player.mindmap.jumpToAudio": "Play from {time}",
    "player.mindmap.editNode": "Edit",
    "player.mindmap.addChild": "Add child",
    "player.mindmap.deleteNode": "Delete",
    "player.mindmap.saveChanges": "Save",
    "player.mindmap.cancel": "Cancel",
    "player.mindmap.editPlaceholder": "Node text (optional [mm:ss])",
    "player.mindmap.addChildPlaceholder": "New branch item…",
    "player.mindmap.saved": "Mind map saved",
    "player.mindmap.saveFailed": "Failed to save mind map",
    "player.mindmap.expandBranchAria": "Expand {label}",
    "player.mindmap.collapseBranchAria": "Collapse {label}",
    "player.mindmap.hintOverhaul":
        "Scroll to zoom · Drag to pan · Click a node to edit · Click timestamps to play",

    // Highlights & slides on a recording
    "player.liveNotes.saveFailed": "Failed to save notes",
    "player.liveNotes.slideOcrSaved":
        "Slide OCR saved ({count} lines). Included in future summaries.",
    "player.liveNotes.addSlideTitle":
        "Extract text from a slide or whiteboard image locally with PP-OCRv6 ($0) and inject it into AI summaries",
    "player.liveNotes.deleteHighlightAria": "Delete highlight",
    "player.liveNotes.deleteSlideAria": "Delete slide",
} as const;
