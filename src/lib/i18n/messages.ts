import { EN_CONNECT } from "./areas/connect.en";
import { ES_CONNECT } from "./areas/connect.es";
import { EN_LIBRARY } from "./areas/library.en";
import { ES_LIBRARY } from "./areas/library.es";
import { EN_PLAYER } from "./areas/player.en";
import { ES_PLAYER } from "./areas/player.es";
import { EN_SETTINGS_ACCOUNT } from "./areas/settings-account.en";
import { ES_SETTINGS_ACCOUNT } from "./areas/settings-account.es";
import { EN_SETTINGS_API } from "./areas/settings-api.en";
import { ES_SETTINGS_API } from "./areas/settings-api.es";
import { EN_SETTINGS_BILLING } from "./areas/settings-billing.en";
import { ES_SETTINGS_BILLING } from "./areas/settings-billing.es";
import { EN_SETTINGS_PROVIDERS } from "./areas/settings-providers.en";
import { ES_SETTINGS_PROVIDERS } from "./areas/settings-providers.es";
import { EN_SETTINGS_TRANSCRIPTION } from "./areas/settings-transcription.en";
import { ES_SETTINGS_TRANSCRIPTION } from "./areas/settings-transcription.es";

export type UiLocale = "en" | "es";

export const DEFAULT_UI_LOCALE: UiLocale = "en";

export const SUPPORTED_UI_LOCALES = [
    { code: "en", label: "English", nativeLabel: "English" },
    { code: "es", label: "Spanish", nativeLabel: "Español" },
] as const;

export const UI_LOCALE_STORAGE_KEY = "riffado-ui-locale";

/** Normalize an untrusted locale string (`"es-ES"`, `"es"`, `"en"`) to a supported `UiLocale`. */
export function normalizeUiLocale(value: unknown): UiLocale | null {
    if (typeof value !== "string") return null;
    const base = value.trim().toLowerCase().split(/[-_]/)[0];
    if (base === "en" || base === "es") return base;
    return null;
}

const EN_BASE = {
    // Navigation & sidebar
    "nav.library": "Library",
    "nav.recorders": "Recorders",
    "nav.search": "Search",
    "nav.searchAria": "Search recordings and transcripts",
    "nav.clearSearch": "Clear search",
    "nav.settings": "Settings",
    "nav.viaPlaud": "Via Plaud",
    "nav.notSyncing": "Not syncing",
    "nav.account": "Account",
    "nav.accountMenu": "Account menu",
    "nav.keyboardShortcuts": "Keyboard shortcuts",
    "nav.adminDashboard": "Admin dashboard",
    "nav.logOut": "Log out",
    "nav.language": "Language",
    "nav.openMenu": "Open menu",

    // Library list & header
    "library.filterAll": "All",
    "library.filterUntranscribed": "Untranscribed",
    "library.emptyNoMatch": "No recordings match your search.",
    "library.emptyAllTranscribed": "Every recording is transcribed.",
    "library.emptyNone": "No recordings yet.",
    "library.recordAudio": "Record audio",
    "library.recordAudioTooltip": "Record audio from microphone or meeting tab",
    "library.uploadAudio": "Upload audio",
    "library.uploadingAudio": "Uploading audio",
    "library.uploadAudioTooltip": "Upload an audio file from your computer",
    "library.syncNow": "Sync now",
    "library.retrySync": "Retry sync",
    "library.syncing": "Syncing…",
    "library.syncFailed": "Sync failed",

    // Command palette
    "palette.title": "Command palette",
    "palette.searchPlaceholder": "Search recordings, transcripts and actions",
    "palette.semanticPlaceholder":
        "Semantic search by concept across transcripts (local)",
    "palette.semantic": "Semantic",
    "palette.semanticTooltip":
        "Toggle local semantic search powered by runonweb/embed (all-MiniLM-L6-v2, $0)",
    "palette.noMatches": "No matches.",
    "palette.emptyHintDefault":
        "Try searching by something you talked about, or enable Semantic.",
    "palette.emptyHintSemantic":
        "Describe an idea or topic even without exact keywords.",
    "palette.semanticMatches": "Semantic matches",
    "palette.groupRecordings": "Recordings",
    "palette.groupRecent": "Recent",
    "palette.groupActions": "Actions",
    "palette.groupTheme": "Theme",
    "palette.groupLanguage": "Language",
    "palette.actionSync": "Sync now",
    "palette.actionRecord": "Record audio",
    "palette.actionUpload": "Upload audio",
    "palette.actionSettings": "Open settings",
    "palette.actionShortcuts": "Keyboard shortcuts",
    "palette.themeLight": "Light",
    "palette.themeDark": "Dark",
    "palette.themeAuto": "Auto",
    "palette.footerMove": "Move",
    "palette.footerOpen": "Open",
    "palette.footerTranscribe": "Transcribe",
    "palette.footerClose": "Close",

    // Recording tabs
    "recording.sectionsAria": "Recording sections",
    "recording.tabOverview": "Overview",
    "recording.tabMindMap": "Mind Map",
    "recording.tabAskAi": "Ask AI",
    "recording.tabTranscript": "Transcript",

    // Recording actions, title & meta
    "recording.moreActions": "More actions",
    "recording.action.rename": "Rename",
    "recording.action.downloadAudio": "Download audio",
    "recording.action.transcribingBrowser": "Transcribing in browser…",
    "recording.action.retranscribe": "Re-transcribe",
    "recording.action.regenerateSummary": "Regenerate summary",
    "recording.action.deleteSummary": "Delete summary",
    "recording.action.deleteRecording": "Delete recording",
    "recording.action.currentStyle": "(current style)",
    "recording.delete.title": "Delete this recording?",
    "recording.delete.bodyBoth":
        " and its transcript and summary are removed from Riffado.",
    "recording.delete.bodyTranscript":
        " and its transcript are removed from Riffado.",
    "recording.delete.bodyNone": " is removed from Riffado.",
    "recording.delete.fromPlaud":
        " A copy in your Plaud account stays there and won't sync back.",
    "recording.delete.cantUndo": " This can't be undone.",
    "recording.delete.deleting": "Deleting…",
    "recording.title.inputAria": "Recording name",
    "recording.title.renameAria": "Rename {name}",
    "recording.title.nameEmpty": "Name cannot be empty",
    "recording.title.tooLong": "Name must be {max} characters or fewer",
    "recording.title.renameFailed": "Failed to rename",
    "recording.meta.today": "Today, {time}",
    "recording.meta.yesterday": "Yesterday, {time}",

    // Transcript tab, browser transcription & local translation
    "transcript.notTranscribed": "Not transcribed yet",
    "transcript.transcribing": "Transcribing…",
    "transcript.transcribe": "Transcribe",
    "transcript.addProvider": "Add a provider",
    "transcript.browserHint":
        "In your browser, the audio stays on this device and no API key is needed. Uses WebGPU when available (with WASM fallback) and caches Whisper locally after the first download.",
    "transcript.sourceAria": "Transcript source",
    "transcript.cleanInBrowser": "Clean in browser",
    "transcript.cleanTooltip":
        "Clean filler words and punctuation locally in your browser with S1-mini ($0, ~350 MB one-time download).",
    "transcript.cleanLoadingModel": "Loading S1-mini ({pct}%)…",
    "transcript.cleanLoadingOnce": "Loading S1-mini (one-time download)…",
    "transcript.cleaningChunk": "Cleaning {current}/{total}…",
    "transcript.cleaning": "Cleaning in browser…",
    "transcript.localPreview": "Local preview (S1-mini)",
    "transcript.cleanedInBrowser": "Transcript cleaned in browser",
    "transcript.saveCleanFailed": "Failed to save cleaned transcript",
    "transcript.cleanFailed": "Browser cleanup failed",
    "transcript.localTranslationFailed": "Local translation failed",
    "transcript.clickToRename": "Click to rename speaker",
    "transcript.renameSpeakerAria": "Rename {name}",
    "transcript.saveSpeakerNameAria": "Save speaker name",
    "transcript.cancelRenameAria": "Cancel rename",
    "transcript.speakerRenamed": "Speaker renamed",
    "transcript.renameSpeakerFailed": "Failed to rename speaker",
    "transcript.playFromAria": "Play from {time}",
    "transcript.wordCountOne": "1 word",
    "transcript.wordCount": "{count} words",
    "transcript.sourcePlaud": "Plaud",
    "transcript.sourceEdited": "Edited",
    "transcript.sourceProvider": "Your provider",
    "transcript.originPlaud": "Imported from Plaud",
    "transcript.originEdited": "Edited transcript",
    "transcript.originBrowser": "Transcribed in your browser",
    "transcript.originMynah": "Transcribed with Mynah",
    "transcript.originServer": "Transcribed on your server",
    "transcript.originProvider": "Transcribed with {name}",
    "transcript.originCustom": "Transcribed with your provider",

    // Browser transcription
    "browserTranscribe.button": "Transcribe in browser",
    "browserTranscribe.tooltip":
        "Run Whisper in your browser. No API key required; audio never leaves your machine.",
    "browserTranscribe.phaseDownloading": "Downloading audio…",
    "browserTranscribe.phaseDecoding": "Decoding audio…",
    "browserTranscribe.phaseLoadingModel":
        "Loading Whisper (one-time download)…",
    "browserTranscribe.phaseTranscribing": "Transcribing in your browser…",
    "browserTranscribe.fetchAudioFailed": "Failed to fetch audio ({status})",
    "browserTranscribe.saveFailed": "Failed to save transcription",
    "browserTranscribe.success": "Transcribed in browser",
    "browserTranscribe.failed": "Browser transcription failed",

    // Local translation
    "localTranslate.collapsed": "Translate (local)",
    "localTranslate.collapsedTooltip":
        "Translate offline in your browser with Firefox Translations (Bergamot WASM, $0)",
    "localTranslate.sourceAria": "Source language",
    "localTranslate.swapAria": "Swap languages",
    "localTranslate.swapTitle": "Swap source and target languages",
    "localTranslate.targetAria": "Target language",
    "localTranslate.translate": "Translate",
    "localTranslate.loadingModelPct": "Loading model ({pct}%)…",
    "localTranslate.loadingModel": "Loading translation model…",
    "localTranslate.chunk": "Translating {current}/{total}…",
    "localTranslate.translating": "Translating…",
    "localTranslate.viewAria": "Translation view",
    "localTranslate.original": "Original",
    "localTranslate.closeAria": "Close local translation",

    // Overview & summary
    "overview.notesAria": "Recording notes",
    "overview.addNote": "Add note",
    "overview.chooseTemplate": "Choose template",
    "overview.templates": "Templates",
    "overview.customPrompts": "Custom prompts",
    "overview.keyPoints": "Key points",
    "overview.actionItems": "Action items",
    "overview.summarizedWith": "Summarized with {facts}",
    "overview.translatedLocally": "Translated locally to {lang}",
    "overview.noSummary": "No summary yet",
    "overview.summarize": "Summarize",
    "overview.retry": "Retry",
    "overview.tryAgain": "Try again",
    "overview.loadFailed": "Couldn't load the summary",
    "overview.summarizeFailed": "Couldn't summarize this recording. {message}",
    "overview.needProvider":
        "Summaries need an AI provider. Add one in Settings under AI for summaries.",
    "overview.openAiSettings": "Open AI for summaries",
    "overview.needTranscript": "Transcribe this recording to get a summary",
    "overview.streamPreparing": "Preparing summary{model}…",
    "overview.streamReasoning": "Reasoning{model}{detail}…",
    "overview.streamWriting": "Writing summary{model}…",
    "overview.streamSaving": "Saving summary…",
    "overview.summarizing": "Summarizing…",

    // Mind Map
    "mindmap.needTranscript":
        "Transcribe this recording to generate a mind map",
    "mindmap.needProvider":
        "Mind maps need an AI provider. Add one in Settings under AI for summaries.",
    "mindmap.emptyDescription":
        "Visualize the key themes and branches of this recording as an interactive mind map.",
    "mindmap.generateFailed": "Couldn't generate mind map. {message}",
    "mindmap.generate": "Generate mind map",
    "mindmap.generating": "Generating mind map…",
    "mindmap.streamPreparing": "Preparing mind map{model}…",
    "mindmap.streamWriting": "Building mind map{model}…",
    "mindmap.streamSaving": "Saving mind map…",
    "mindmap.expand": "Expand",
    "mindmap.collapse": "Collapse",
    "mindmap.diagram": "Diagram",
    "mindmap.markdown": "Markdown",
    "mindmap.export": "Export",
    "mindmap.exportSvg": "Export SVG",
    "mindmap.exportPng": "Export PNG",
    "mindmap.exportMd": "Export Markdown (.md)",
    "mindmap.regenerate": "Regenerate mind map",
    "mindmap.delete": "Delete mind map",
    "mindmap.fullscreen": "Fullscreen",
    "mindmap.exitFullscreen": "Exit fullscreen",
    "mindmap.hint":
        "Scroll to zoom · Drag to pan · Click any circle to collapse/expand",
    "mindmap.generatedWith": "Generated with {facts}",

    // Ask AI
    "ask.needTranscript": "Transcribe this recording to ask questions about it",
    "ask.needProvider":
        "Ask AI needs an AI provider. Add one in Settings under AI for summaries.",
    "ask.localRagOn": "Local RAG (on)",
    "ask.localRagChunks": "Local RAG ({count} chunks)",
    "ask.fullTranscript": "Full transcript",
    "ask.clear": "Clear",
    "ask.emptyTitle": "Ask anything about this recording",
    "ask.emptySubtitle":
        "Answers cite clickable [mm:ss] timestamps that jump straight to that moment in the audio.",
    "ask.starter1": "What are the main ideas and key takeaways?",
    "ask.starter2":
        "What decisions, conclusions, or next steps were mentioned?",
    "ask.starter3":
        "Summarize the most important quotes or examples with timestamps.",
    "ask.sources": "Sources ({count})",
    "ask.matchPct": "{pct}% match",
    "ask.aiAnswer": "AI answer",
    "ask.thinking": "Thinking…",
    "ask.placeholder": "Ask a question about this recording…",
    "ask.inputAria": "Ask AI question",
    "ask.sendAria": "Send question",
    "ask.saveHistory": "Save history",
    "ask.saveHistoryAria": "Save chat history for this recording",
    "ask.saveHistoryTitle":
        "The conversation is saved encrypted with this recording and restored when you come back.",
    "ask.ephemeral": "Ephemeral",
    "ask.ephemeralTitle":
        "Ephemeral mode: nothing about this chat is saved on the server. It disappears when you leave.",
    "ask.historySaving": "Saving history",
    "ask.historyNotSaved": "Not saved",
    "ask.historyLoading": "Loading conversation…",
    "ask.historyLoadFailed": "Couldn't load the chat history",
    "ask.historySaveFailed": "Couldn't save the chat history",
    "ask.historyDeleteFailed": "Couldn't delete the saved chat history",
    "ask.emptySaveNote":
        "This conversation is saved with the recording. Turn off “Save history” for a chat that leaves no trace.",
    "ask.emptyEphemeralNote":
        "Ephemeral mode: this chat is not saved and disappears when you leave.",
    "ask.ephemeralConfirm.title": "Turn on ephemeral mode?",
    "ask.ephemeralConfirm.body":
        "The chat history saved with this recording will be deleted from the server. New messages won't be saved. This can't be undone.",
    "ask.ephemeralConfirm.confirm": "Delete and turn on",
    "ask.ephemeralConfirm.pending": "Deleting…",
    "ask.clearConfirm.title": "Clear this conversation?",
    "ask.clearConfirm.body":
        "The messages on screen and the chat history saved with this recording will be deleted. This can't be undone.",
    "ask.clearConfirm.pending": "Clearing…",

    // Live highlights & OCR
    "liveNotes.title": "Highlights & slides (OCR)",
    "liveNotes.addSlide": "Add slide (OCR)",
    "liveNotes.readingSlide": "Reading slide…",
    "liveNotes.placeholder": "Add highlight at {time}…",
    "liveNotes.inputAria": "Add highlight note",
    "liveNotes.add": "Add",
    "liveNotes.hint":
        "Saved highlights and OCR slide text are automatically included when generating summaries, mind maps, or Ask AI answers.",

    // Web Recorder dialog
    "recorder.title": "Record audio",
    "recorder.description":
        "Record directly in your browser, bookmark highlights, and extract slide text locally with PP-OCRv6 ($0).",
    "recorder.fieldTitle": "Title",
    "recorder.modeMic": "Microphone",
    "recorder.modeMicDesc": "Voice notes & in-person",
    "recorder.modeTab": "Meeting tab + Mic",
    "recorder.modeTabDesc": "Mix tab audio + snap slides",
    "recorder.inputLabel": "Input",
    "recorder.defaultMic": "System default microphone",
    "recorder.start": "Start recording",
    "recorder.pause": "Pause",
    "recorder.resume": "Resume",
    "recorder.stop": "Stop",
    "recorder.discard": "Discard",
    "recorder.save": "Save to library",
    "recorder.saving": "Saving…",
    "recorder.statusReady": "Ready",
    "recorder.statusRecording": "Recording",
    "recorder.statusPaused": "Paused",
    "recorder.statusUploading": "Uploading…",
    "recorder.previewTitle": "Preview recording",
    "recorder.voiceDetected": "Voice detected",
    "recorder.listening": "Listening…",
    "recorder.liveHighlights": "Live highlights & slides (OCR)",
    "recorder.snapTab": "Snap tab",
    "recorder.slideOcr": "Slide OCR",
    "recorder.mark": "Mark",
    "recorder.highlightPlaceholder":
        "Add highlight at {time} (or paste a slide screenshot with Cmd+V)…",
    "recorder.silentPreviewWarning":
        "Audio level stayed silent during recording. Play it back to confirm before saving.",
    "recorder.noSignalWarning":
        "No audio signal detected{device}. Check if your mic is muted or stop and pick a different input device.",
    "recorder.emptyBlobWarning":
        "No audio data was captured (0 bytes). Discard and try selecting a different microphone.",

    // Settings navigation & Display section
    "settings.title": "Settings",
    "settings.backToLibrary": "Library",
    "settings.nav.plan": "Plan & usage",
    "settings.nav.planDesc": "Your plan, and how much of it you've used",
    "settings.nav.account": "Account",
    "settings.nav.accountDesc":
        "Your name, the email you sign in with, and your password",
    "settings.nav.recorders": "Recorders",
    "settings.nav.recordersDesc":
        "Where your recordings come from, and how often Riffado checks for new ones",
    "settings.nav.transcription": "Transcription",
    "settings.nav.transcriptionDesc":
        "Turns audio into text. Summaries have their own setting",
    "settings.nav.ai": "AI for summaries",
    "settings.nav.aiDesc":
        "Choose the model that writes summaries and titles. Transcription has its own setting",
    "settings.nav.storage": "Server & storage",
    "settings.nav.storageDesc":
        "Where your audio files are kept, and for how long",
    "settings.nav.api": "API & webhooks",
    "settings.nav.apiDesc":
        "Let scripts and other apps read your recordings, or get told when something is ready",
    "settings.nav.export": "Export & backup",
    "settings.nav.exportDesc":
        "Take your recordings, transcripts and summaries with you",
    "settings.nav.preferences": "Preferences",
    "settings.nav.preferencesDesc":
        "How the player, lists and notifications behave",
    "settings.nav.dev": "Developer tools",
    "settings.nav.devDesc":
        "Diagnostics that only appear in development builds",
    "settings.display.title": "Display",
    "settings.display.description":
        "How language, dates, lists and the app look",
    "settings.display.language": "Interface language",
    "settings.display.languageDesc": "Language used across menus and buttons",
    "settings.display.dates": "Dates and times",
    "settings.display.order": "Recording order",
    "settings.display.perPage": "Recordings per page",
    "settings.display.perPageDesc": "Between 10 and 100",
    "settings.display.theme": "Theme",
    "settings.display.relative": "Relative",
    "settings.display.relativeDesc": "e.g., 2 hours ago",
    "settings.display.absolute": "Absolute",
    "settings.display.absoluteDesc": "e.g., Jan 15, 2024 3:45 PM",
    "settings.display.iso": "ISO",
    "settings.display.isoDesc": "e.g., 2024-01-15T15:45:00Z",
    "settings.display.newest": "Newest first",
    "settings.display.oldest": "Oldest first",
    "settings.display.byName": "By name",
    "settings.display.light": "Light",
    "settings.display.dark": "Dark",
    "settings.display.system": "System",
    "settings.display.systemDesc": "Follow system preference",
    "settings.display.saveError": "Failed to save settings. Changes reverted.",
} as const;

const ES_BASE: Record<keyof typeof EN_BASE, string> = {
    // Navigation & sidebar
    "nav.library": "Biblioteca",
    "nav.recorders": "Grabadoras",
    "nav.search": "Buscar",
    "nav.searchAria": "Buscar grabaciones y transcripciones",
    "nav.clearSearch": "Limpiar búsqueda",
    "nav.settings": "Ajustes",
    "nav.viaPlaud": "Vía Plaud",
    "nav.notSyncing": "Sin sincronizar",
    "nav.account": "Cuenta",
    "nav.accountMenu": "Menú de cuenta",
    "nav.keyboardShortcuts": "Atajos de teclado",
    "nav.adminDashboard": "Panel de administración",
    "nav.logOut": "Cerrar sesión",
    "nav.language": "Idioma",
    "nav.openMenu": "Abrir menú",

    // Library list & header
    "library.filterAll": "Todas",
    "library.filterUntranscribed": "Sin transcribir",
    "library.emptyNoMatch": "Ninguna grabación coincide con tu búsqueda.",
    "library.emptyAllTranscribed": "Todas las grabaciones están transcritas.",
    "library.emptyNone": "Aún no hay grabaciones.",
    "library.recordAudio": "Grabar audio",
    "library.recordAudioTooltip":
        "Grabar audio desde micrófono o pestaña de reunión",
    "library.uploadAudio": "Subir audio",
    "library.uploadingAudio": "Subiendo audio",
    "library.uploadAudioTooltip": "Subir un archivo de audio desde tu equipo",
    "library.syncNow": "Sincronizar ahora",
    "library.retrySync": "Reintentar sincronización",
    "library.syncing": "Sincronizando…",
    "library.syncFailed": "Error al sincronizar",

    // Command palette
    "palette.title": "Paleta de comandos",
    "palette.searchPlaceholder":
        "Buscar grabaciones, transcripciones y acciones",
    "palette.semanticPlaceholder":
        "Búsqueda semántica por concepto en transcripciones (local)",
    "palette.semantic": "Semántica",
    "palette.semanticTooltip":
        "Activar búsqueda semántica local con runonweb/embed (all-MiniLM-L6-v2, $0)",
    "palette.noMatches": "Sin coincidencias.",
    "palette.emptyHintDefault":
        "Prueba buscando algo que mencionaste o activa Semántica.",
    "palette.emptyHintSemantic":
        "Describe una idea o tema aunque no recuerdes las palabras exactas.",
    "palette.semanticMatches": "Coincidencias semánticas",
    "palette.groupRecordings": "Grabaciones",
    "palette.groupRecent": "Recientes",
    "palette.groupActions": "Acciones",
    "palette.groupTheme": "Tema",
    "palette.groupLanguage": "Idioma",
    "palette.actionSync": "Sincronizar ahora",
    "palette.actionRecord": "Grabar audio",
    "palette.actionUpload": "Subir audio",
    "palette.actionSettings": "Abrir ajustes",
    "palette.actionShortcuts": "Atajos de teclado",
    "palette.themeLight": "Claro",
    "palette.themeDark": "Oscuro",
    "palette.themeAuto": "Automático",
    "palette.footerMove": "Mover",
    "palette.footerOpen": "Abrir",
    "palette.footerTranscribe": "Transcribir",
    "palette.footerClose": "Cerrar",

    // Recording tabs
    "recording.sectionsAria": "Secciones de la grabación",
    "recording.tabOverview": "Resumen",
    "recording.tabMindMap": "Mapa mental",
    "recording.tabAskAi": "Preguntar IA",
    "recording.tabTranscript": "Transcripción",

    // Recording actions, title & meta
    "recording.moreActions": "Más acciones",
    "recording.action.rename": "Renombrar",
    "recording.action.downloadAudio": "Descargar audio",
    "recording.action.transcribingBrowser": "Transcribiendo en el navegador…",
    "recording.action.retranscribe": "Transcribir de nuevo",
    "recording.action.regenerateSummary": "Regenerar resumen",
    "recording.action.deleteSummary": "Eliminar resumen",
    "recording.action.deleteRecording": "Eliminar grabación",
    "recording.action.currentStyle": "(estilo actual)",
    "recording.delete.title": "¿Eliminar esta grabación?",
    "recording.delete.bodyBoth":
        " y su transcripción y resumen se eliminarán de Riffado.",
    "recording.delete.bodyTranscript":
        " y su transcripción se eliminarán de Riffado.",
    "recording.delete.bodyNone": " se eliminará de Riffado.",
    "recording.delete.fromPlaud":
        " Una copia en tu cuenta de Plaud permanece allí y no se volverá a sincronizar.",
    "recording.delete.cantUndo": " Esto no se puede deshacer.",
    "recording.delete.deleting": "Eliminando…",
    "recording.title.inputAria": "Nombre de la grabación",
    "recording.title.renameAria": "Renombrar {name}",
    "recording.title.nameEmpty": "El nombre no puede estar vacío",
    "recording.title.tooLong": "El nombre debe tener {max} caracteres o menos",
    "recording.title.renameFailed": "No se pudo renombrar",
    "recording.meta.today": "Hoy, {time}",
    "recording.meta.yesterday": "Ayer, {time}",

    // Transcript tab, browser transcription & local translation
    "transcript.notTranscribed": "Aún sin transcribir",
    "transcript.transcribing": "Transcribiendo…",
    "transcript.transcribe": "Transcribir",
    "transcript.addProvider": "Añadir un proveedor",
    "transcript.browserHint":
        "En tu navegador, el audio se queda en este dispositivo y no necesitas clave de API. Usa WebGPU cuando está disponible (con respaldo WASM) y guarda Whisper en caché local tras la primera descarga.",
    "transcript.sourceAria": "Origen de la transcripción",
    "transcript.cleanInBrowser": "Limpiar en el navegador",
    "transcript.cleanTooltip":
        "Limpia muletillas y puntuación en tu navegador con S1-mini ($0, ~350 MB de descarga única).",
    "transcript.cleanLoadingModel": "Cargando S1-mini ({pct}%)…",
    "transcript.cleanLoadingOnce": "Cargando S1-mini (descarga única)…",
    "transcript.cleaningChunk": "Limpiando {current}/{total}…",
    "transcript.cleaning": "Limpiando en el navegador…",
    "transcript.localPreview": "Vista previa local (S1-mini)",
    "transcript.cleanedInBrowser": "Transcripción limpiada en el navegador",
    "transcript.saveCleanFailed":
        "No se pudo guardar la transcripción limpiada",
    "transcript.cleanFailed": "Falló la limpieza en el navegador",
    "transcript.localTranslationFailed": "Falló la traducción local",
    "transcript.clickToRename": "Clic para renombrar al hablante",
    "transcript.renameSpeakerAria": "Renombrar a {name}",
    "transcript.saveSpeakerNameAria": "Guardar nombre del hablante",
    "transcript.cancelRenameAria": "Cancelar cambio de nombre",
    "transcript.speakerRenamed": "Hablante renombrado",
    "transcript.renameSpeakerFailed": "No se pudo renombrar al hablante",
    "transcript.playFromAria": "Reproducir desde {time}",
    "transcript.wordCountOne": "1 palabra",
    "transcript.wordCount": "{count} palabras",
    "transcript.sourcePlaud": "Plaud",
    "transcript.sourceEdited": "Editada",
    "transcript.sourceProvider": "Tu proveedor",
    "transcript.originPlaud": "Importada de Plaud",
    "transcript.originEdited": "Transcripción editada",
    "transcript.originBrowser": "Transcrita en tu navegador",
    "transcript.originMynah": "Transcrita con Mynah",
    "transcript.originServer": "Transcrita en tu servidor",
    "transcript.originProvider": "Transcrita con {name}",
    "transcript.originCustom": "Transcrita con tu proveedor",

    // Browser transcription
    "browserTranscribe.button": "Transcribir en el navegador",
    "browserTranscribe.tooltip":
        "Ejecuta Whisper en tu navegador. No requiere clave de API; el audio nunca sale de tu equipo.",
    "browserTranscribe.phaseDownloading": "Descargando audio…",
    "browserTranscribe.phaseDecoding": "Decodificando audio…",
    "browserTranscribe.phaseLoadingModel": "Cargando Whisper (descarga única)…",
    "browserTranscribe.phaseTranscribing": "Transcribiendo en tu navegador…",
    "browserTranscribe.fetchAudioFailed":
        "No se pudo obtener el audio ({status})",
    "browserTranscribe.saveFailed": "No se pudo guardar la transcripción",
    "browserTranscribe.success": "Transcrito en el navegador",
    "browserTranscribe.failed": "Falló la transcripción en el navegador",

    // Local translation
    "localTranslate.collapsed": "Traducir (local)",
    "localTranslate.collapsedTooltip":
        "Traduce sin conexión en tu navegador con Firefox Translations (Bergamot WASM, $0)",
    "localTranslate.sourceAria": "Idioma de origen",
    "localTranslate.swapAria": "Intercambiar idiomas",
    "localTranslate.swapTitle": "Intercambiar idioma de origen y destino",
    "localTranslate.targetAria": "Idioma de destino",
    "localTranslate.translate": "Traducir",
    "localTranslate.loadingModelPct": "Cargando modelo ({pct}%)…",
    "localTranslate.loadingModel": "Cargando modelo de traducción…",
    "localTranslate.chunk": "Traduciendo {current}/{total}…",
    "localTranslate.translating": "Traduciendo…",
    "localTranslate.viewAria": "Vista de traducción",
    "localTranslate.original": "Original",
    "localTranslate.closeAria": "Cerrar traducción local",

    // Overview & summary
    "overview.notesAria": "Notas de la grabación",
    "overview.addNote": "Añadir nota",
    "overview.chooseTemplate": "Elegir plantilla",
    "overview.templates": "Plantillas",
    "overview.customPrompts": "Prompts personalizados",
    "overview.keyPoints": "Puntos clave",
    "overview.actionItems": "Tareas pendientes",
    "overview.summarizedWith": "Resumido con {facts}",
    "overview.translatedLocally": "Traducido localmente a {lang}",
    "overview.noSummary": "Sin resumen todavía",
    "overview.summarize": "Resumir",
    "overview.retry": "Reintentar",
    "overview.tryAgain": "Intentar de nuevo",
    "overview.loadFailed": "No se pudo cargar el resumen",
    "overview.summarizeFailed": "No se pudo resumir esta grabación. {message}",
    "overview.needProvider":
        "Los resúmenes necesitan un proveedor de IA. Añade uno en Ajustes en IA para resúmenes.",
    "overview.openAiSettings": "Abrir IA para resúmenes",
    "overview.needTranscript":
        "Transcribe esta grabación para generar un resumen",
    "overview.streamPreparing": "Preparando resumen{model}…",
    "overview.streamReasoning": "Razonando{model}{detail}…",
    "overview.streamWriting": "Escribiendo resumen{model}…",
    "overview.streamSaving": "Guardando resumen…",
    "overview.summarizing": "Resumiendo…",

    // Mind Map
    "mindmap.needTranscript":
        "Transcribe esta grabación para generar un mapa mental",
    "mindmap.needProvider":
        "Los mapas mentales necesitan un proveedor de IA. Añade uno en Ajustes en IA para resúmenes.",
    "mindmap.emptyDescription":
        "Visualiza los temas principales y ramificaciones de esta grabación como un mapa mental interactivo.",
    "mindmap.generateFailed": "No se pudo generar el mapa mental. {message}",
    "mindmap.generate": "Generar mapa mental",
    "mindmap.generating": "Generando mapa mental…",
    "mindmap.streamPreparing": "Preparando mapa mental{model}…",
    "mindmap.streamWriting": "Construyendo mapa mental{model}…",
    "mindmap.streamSaving": "Guardando mapa mental…",
    "mindmap.expand": "Expandir",
    "mindmap.collapse": "Colapsar",
    "mindmap.diagram": "Diagrama",
    "mindmap.markdown": "Markdown",
    "mindmap.export": "Exportar",
    "mindmap.exportSvg": "Exportar SVG",
    "mindmap.exportPng": "Exportar PNG",
    "mindmap.exportMd": "Exportar Markdown (.md)",
    "mindmap.regenerate": "Regenerar mapa mental",
    "mindmap.delete": "Eliminar mapa mental",
    "mindmap.fullscreen": "Pantalla completa",
    "mindmap.exitFullscreen": "Salir de pantalla completa",
    "mindmap.hint":
        "Rueda para zoom · Arrastra para mover · Clic en cualquier círculo para colapsar/expandir",
    "mindmap.generatedWith": "Generado con {facts}",

    // Ask AI
    "ask.needTranscript":
        "Transcribe esta grabación para hacerle preguntas con IA",
    "ask.needProvider":
        "Preguntar IA necesita un proveedor de IA. Añade uno en Ajustes en IA para resúmenes.",
    "ask.localRagOn": "RAG local (activo)",
    "ask.localRagChunks": "RAG local ({count} fragmentos)",
    "ask.fullTranscript": "Transcripción completa",
    "ask.clear": "Limpiar",
    "ask.emptyTitle": "Pregunta lo que quieras sobre esta grabación",
    "ask.emptySubtitle":
        "Las respuestas citan marcas [mm:ss] clicables para saltar directo a ese instante del audio.",
    "ask.starter1": "¿Cuáles son las ideas principales y conclusiones clave?",
    "ask.starter2":
        "¿Qué decisiones, acuerdos o próximos pasos se mencionaron?",
    "ask.starter3":
        "Resume las citas o ejemplos más importantes con sus marcas de tiempo.",
    "ask.sources": "Fuentes ({count})",
    "ask.matchPct": "{pct}% relevancia",
    "ask.aiAnswer": "Respuesta de IA",
    "ask.thinking": "Pensando…",
    "ask.placeholder": "Haz una pregunta sobre esta grabación…",
    "ask.inputAria": "Pregunta para la IA",
    "ask.sendAria": "Enviar pregunta",
    "ask.saveHistory": "Guardar historial",
    "ask.saveHistoryAria": "Guardar el historial del chat de esta grabación",
    "ask.saveHistoryTitle":
        "La conversación se guarda cifrada con esta grabación y se restaura al volver.",
    "ask.ephemeral": "Efímero",
    "ask.ephemeralTitle":
        "Modo efímero: no se guarda nada de este chat en el servidor. Desaparece al salir.",
    "ask.historySaving": "Guardando historial",
    "ask.historyNotSaved": "Sin guardar",
    "ask.historyLoading": "Cargando conversación…",
    "ask.historyLoadFailed": "No se pudo cargar el historial del chat",
    "ask.historySaveFailed": "No se pudo guardar el historial del chat",
    "ask.historyDeleteFailed":
        "No se pudo eliminar el historial guardado del chat",
    "ask.emptySaveNote":
        "Esta conversación se guarda con la grabación. Desactiva «Guardar historial» para un chat que no deja rastro.",
    "ask.emptyEphemeralNote":
        "Modo efímero: este chat no se guarda y desaparece al salir.",
    "ask.ephemeralConfirm.title": "¿Activar el modo efímero?",
    "ask.ephemeralConfirm.body":
        "El historial guardado con esta grabación se eliminará del servidor. Los nuevos mensajes no se guardarán. Esto no se puede deshacer.",
    "ask.ephemeralConfirm.confirm": "Eliminar y activar",
    "ask.ephemeralConfirm.pending": "Eliminando…",
    "ask.clearConfirm.title": "¿Limpiar esta conversación?",
    "ask.clearConfirm.body":
        "Los mensajes en pantalla y el historial guardado con esta grabación se eliminarán. Esto no se puede deshacer.",
    "ask.clearConfirm.pending": "Limpiando…",

    // Live highlights & OCR
    "liveNotes.title": "Notas y diapositivas (OCR)",
    "liveNotes.addSlide": "Añadir diapositiva (OCR)",
    "liveNotes.readingSlide": "Leyendo diapositiva…",
    "liveNotes.placeholder": "Añadir marcador en {time}…",
    "liveNotes.inputAria": "Añadir nota destacada",
    "liveNotes.add": "Añadir",
    "liveNotes.hint":
        "Los marcadores y el texto OCR de diapositivas se incluyen automáticamente al generar resúmenes, mapas mentales o respuestas de Preguntar IA.",

    // Web Recorder dialog
    "recorder.title": "Grabar audio",
    "recorder.description":
        "Graba directo en tu navegador, marca momentos clave y extrae texto de diapositivas en local con PP-OCRv6 ($0).",
    "recorder.fieldTitle": "Título",
    "recorder.modeMic": "Micrófono",
    "recorder.modeMicDesc": "Notas de voz y presencial",
    "recorder.modeTab": "Pestaña + Micrófono",
    "recorder.modeTabDesc": "Mezcla audio de reunión y captura slides",
    "recorder.inputLabel": "Entrada",
    "recorder.defaultMic": "Micrófono predeterminado del sistema",
    "recorder.start": "Iniciar grabación",
    "recorder.pause": "Pausar",
    "recorder.resume": "Reanudar",
    "recorder.stop": "Detener",
    "recorder.discard": "Descartar",
    "recorder.save": "Guardar en biblioteca",
    "recorder.saving": "Guardando…",
    "recorder.statusReady": "Listo",
    "recorder.statusRecording": "Grabando",
    "recorder.statusPaused": "En pausa",
    "recorder.statusUploading": "Subiendo…",
    "recorder.previewTitle": "Vista previa de la grabación",
    "recorder.voiceDetected": "Voz detectada",
    "recorder.listening": "Escuchando…",
    "recorder.liveHighlights": "Marcadores y diapositivas en vivo (OCR)",
    "recorder.snapTab": "Capturar pestaña",
    "recorder.slideOcr": "OCR diapositiva",
    "recorder.mark": "Marcar",
    "recorder.highlightPlaceholder":
        "Añadir marcador en {time} (o pega una captura con Cmd+V)…",
    "recorder.silentPreviewWarning":
        "El nivel de audio permaneció en silencio durante la grabación. Reprodúcelo para confirmar antes de guardar.",
    "recorder.noSignalWarning":
        "No se detecta señal de audio{device}. Revisa si tu micrófono está silenciado o detén y elige otra entrada.",
    "recorder.emptyBlobWarning":
        "No se capturó audio (0 bytes). Descarta y prueba seleccionando otro micrófono.",

    // Settings navigation & Display section
    "settings.title": "Ajustes",
    "settings.backToLibrary": "Biblioteca",
    "settings.nav.plan": "Plan y uso",
    "settings.nav.planDesc": "Tu plan y cuánto has utilizado",
    "settings.nav.account": "Cuenta",
    "settings.nav.accountDesc": "Tu nombre, correo de acceso y contraseña",
    "settings.nav.recorders": "Grabadoras",
    "settings.nav.recordersDesc":
        "De dónde llegan tus grabaciones y cada cuánto sincroniza Riffado",
    "settings.nav.transcription": "Transcripción",
    "settings.nav.transcriptionDesc":
        "Convierte audio en texto. Los resúmenes tienen su propio ajuste",
    "settings.nav.ai": "IA para resúmenes",
    "settings.nav.aiDesc":
        "Elige el modelo que redacta resúmenes y títulos. La transcripción tiene su propio ajuste",
    "settings.nav.storage": "Servidor y almacenamiento",
    "settings.nav.storageDesc":
        "Dónde se guardan tus audios y durante cuánto tiempo",
    "settings.nav.api": "API y webhooks",
    "settings.nav.apiDesc":
        "Permite que scripts y otras apps lean tus grabaciones o reciban avisos",
    "settings.nav.export": "Exportación y copias",
    "settings.nav.exportDesc":
        "Lleva tus grabaciones, transcripciones y resúmenes contigo",
    "settings.nav.preferences": "Preferencias",
    "settings.nav.preferencesDesc":
        "Idioma, aspecto, reproductor, listas y notificaciones",
    "settings.nav.dev": "Herramientas de desarrollo",
    "settings.nav.devDesc": "Diagnósticos visibles solo en modo desarrollo",
    "settings.display.title": "Apariencia e idioma",
    "settings.display.description":
        "Idioma de la interfaz, fechas, listas y tema visual",
    "settings.display.language": "Idioma de la interfaz",
    "settings.display.languageDesc": "Idioma usado en menús y botones",
    "settings.display.dates": "Fechas y horas",
    "settings.display.order": "Orden de grabaciones",
    "settings.display.perPage": "Grabaciones por página",
    "settings.display.perPageDesc": "Entre 10 y 100",
    "settings.display.theme": "Tema",
    "settings.display.relative": "Relativa",
    "settings.display.relativeDesc": "p. ej., hace 2 horas",
    "settings.display.absolute": "Absoluta",
    "settings.display.absoluteDesc": "p. ej., 15 ene 2024 15:45",
    "settings.display.iso": "ISO",
    "settings.display.isoDesc": "p. ej., 2024-01-15T15:45:00Z",
    "settings.display.newest": "Más recientes primero",
    "settings.display.oldest": "Más antiguas primero",
    "settings.display.byName": "Por nombre",
    "settings.display.light": "Claro",
    "settings.display.dark": "Oscuro",
    "settings.display.system": "Sistema",
    "settings.display.systemDesc": "Seguir preferencia del sistema",
    "settings.display.saveError":
        "No se pudieron guardar los ajustes. Se revirtieron los cambios.",
};

const EN_MESSAGES = {
    ...EN_BASE,
    ...EN_LIBRARY,
    ...EN_PLAYER,
    ...EN_CONNECT,
    ...EN_SETTINGS_TRANSCRIPTION,
    ...EN_SETTINGS_PROVIDERS,
    ...EN_SETTINGS_API,
    ...EN_SETTINGS_ACCOUNT,
    ...EN_SETTINGS_BILLING,
} as const;

export type MessageKey = keyof typeof EN_MESSAGES;

const ES_MESSAGES: Record<MessageKey, string> = {
    ...ES_BASE,
    ...ES_LIBRARY,
    ...ES_PLAYER,
    ...ES_CONNECT,
    ...ES_SETTINGS_TRANSCRIPTION,
    ...ES_SETTINGS_PROVIDERS,
    ...ES_SETTINGS_API,
    ...ES_SETTINGS_ACCOUNT,
    ...ES_SETTINGS_BILLING,
};

export const MESSAGES: Record<UiLocale, Record<MessageKey, string>> = {
    en: EN_MESSAGES,
    es: ES_MESSAGES,
};

/** Look up a localized message and substitute `{key}` placeholders. */
export function translateMessage(
    locale: UiLocale,
    key: MessageKey,
    params?: Record<string, string | number>,
): string {
    const template = MESSAGES[locale]?.[key] ?? EN_MESSAGES[key];
    if (!params) return template;
    return template.replace(/\{(\w+)\}/g, (_match, name: string) =>
        params[name] !== undefined ? String(params[name]) : `{${name}}`,
    );
}
