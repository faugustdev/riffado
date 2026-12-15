import type { EN_PLAYER } from "./player.en";

export const ES_PLAYER: Record<keyof typeof EN_PLAYER, string> = {
    // Player bar
    "player.sectionAria": "Reproductor",
    "player.controls.play": "Reproducir",
    "player.controls.pause": "Pausar",
    "player.controls.backSeconds": "Retroceder {seconds} segundos",
    "player.controls.forwardSeconds": "Avanzar {seconds} segundos",
    "player.controls.seek": "Posición de reproducción",
    "player.controls.scrubberValue": "{current} de {total}",
    "player.controls.generateWaveform": "Generar forma de onda",
    "player.controls.retryWaveform": "Reintentar forma de onda",
    "player.controls.speedAria":
        "Velocidad de reproducción {speed}. Clic para cambiar.",
    "player.controls.volume": "Volumen",
    "player.controls.mute": "Silenciar",
    "player.controls.unmute": "Activar sonido",

    // Rich markdown chrome
    "player.richContent.imageAlt": "imagen del resumen",

    // Local Audio Overview (browser TTS)
    "player.tts.collapsed": "Escuchar (local)",
    "player.tts.collapsedTooltip":
        "Escucha este resumen en voz alta sin conexión en tu navegador (Supertonic 2 / Kokoro 82M, $0)",
    "player.tts.voiceAria": "Voz de TTS",
    "player.tts.speedAria": "Velocidad de voz",
    "player.tts.resume": "Reanudar",
    "player.tts.stop": "Detener",
    "player.tts.stopAria": "Detener TTS local",
    "player.tts.loadingPct": "Cargando TTS ({pct}%)…",
    "player.tts.loadingModel": "Cargando modelo de TTS…",
    "player.tts.downloadWavTitle":
        "Descargar el Audio Overview generado como WAV",
    "player.tts.closeAria": "Cerrar Audio Overview local",
    "player.tts.noReadableText": "No hay texto legible en esta nota.",

    // Standalone recording page
    "player.workstation.transcriptionComplete": "Transcripción completada",
    "player.workstation.transcriptionFailed": "Falló la transcripción",
    "player.workstation.transcribeFailed":
        "No se pudo transcribir la grabación",
    "player.workstation.deleteFailed": "No se pudo eliminar la grabación",
    "player.workstation.recordingDeleted": "Grabación eliminada",

    // Overview tab: note tabs and loading placeholder
    "player.overview.deleteNoteAria": "Eliminar la nota {name}",
    "player.overview.deleteNoteTitle": "Eliminar {name}",
    "player.overview.generatedAria": "Generado",
    "player.overview.loadingAria": "Cargando resumen",

    // Summary generation toasts
    "player.summary.generated": "Resumen generado",
    "player.summary.mindMapGenerated": "Mapa mental generado",
    "player.summary.styleFallback":
        "Ese estilo de resumen ya no existe, así que se usó tu estilo predeterminado",
    "player.summary.generationFailed": "Falló la generación del resumen",
    "player.summary.streamEnded":
        "El flujo del resumen terminó de forma inesperada. Inténtalo de nuevo.",
    "player.summary.generateFailed": "No se pudo generar el resumen",
    "player.summary.mindMapGenerateFailed": "No se pudo generar el mapa mental",
    "player.summary.network": "No se pudo contactar con el servidor.",
    "player.summary.noteDeleted": "Nota eliminada",
    "player.summary.mindMapDeleted": "Mapa mental eliminado",
    "player.summary.deleted": "Resumen eliminado",
    "player.summary.deleteFailed": "No se pudo eliminar el resumen",

    // Ask AI tab: local RAG progress and fallbacks
    "player.ask.loadingEmbeddingsPct": "Cargando embeddings ({pct}%)…",
    "player.ask.loadingEmbeddings": "Cargando embeddings locales…",
    "player.ask.indexingChunks": "Indexando fragmentos {completed}/{total}…",
    "player.ask.searchingExcerpts": "Buscando fragmentos relevantes…",
    "player.ask.answerFailed": "No se pudo responder la pregunta",
    "player.ask.askFailed": "No se pudo preguntar a la IA",
    "player.ask.localRagTitle":
        "Usa embeddings locales del navegador (runonweb/embed) para seleccionar los fragmentos más relevantes antes de llamar a tu proveedor de IA (~80 % menos tokens).",
    "player.ask.localRagFact": "RAG local",
    "player.ask.excerpt": "Fragmento",

    // Mind map tab: zoom, layout, search, edit, and export controls
    "player.mindmap.exportPngFailed": "No se pudo exportar PNG",
    "player.mindmap.zoomIn": "Acercar",
    "player.mindmap.zoomOut": "Alejar",
    "player.mindmap.fitAria": "Ajustar mapa mental",
    "player.mindmap.fitTitle": "Ajustar a la vista",
    "player.mindmap.expandAllTitle": "Expandir todas las ramas",
    "player.mindmap.collapseSubTitle": "Colapsar subramas",
    "player.mindmap.forRecordingAria": "Mapa mental de {title}",
    "player.mindmap.layoutBalanced": "Equilibrado",
    "player.mindmap.layoutTree": "Árbol",
    "player.mindmap.layoutToggleTitle":
        "Cambiar entre mapa mental equilibrado y árbol de izquierda a derecha",
    "player.mindmap.searchPlaceholder": "Buscar nodos…",
    "player.mindmap.searchAria": "Buscar nodos del mapa mental",
    "player.mindmap.searchClear": "Limpiar búsqueda",
    "player.mindmap.searchMatches": "{current}/{total}",
    "player.mindmap.searchNoMatches": "Sin resultados",
    "player.mindmap.nextMatch": "Siguiente coincidencia",
    "player.mindmap.nodeCount": "{visible}/{total} nodos",
    "player.mindmap.jumpToAudio": "Reproducir desde {time}",
    "player.mindmap.editNode": "Editar",
    "player.mindmap.addChild": "Añadir hijo",
    "player.mindmap.deleteNode": "Eliminar",
    "player.mindmap.saveChanges": "Guardar",
    "player.mindmap.cancel": "Cancelar",
    "player.mindmap.editPlaceholder": "Texto del nodo (opcional [mm:ss])",
    "player.mindmap.addChildPlaceholder": "Nuevo elemento de rama…",
    "player.mindmap.saved": "Mapa mental guardado",
    "player.mindmap.saveFailed": "No se pudo guardar el mapa mental",
    "player.mindmap.expandBranchAria": "Expandir {label}",
    "player.mindmap.collapseBranchAria": "Colapsar {label}",
    "player.mindmap.hintOverhaul":
        "Rueda para zoom · Arrastra para mover · Clic en un nodo para editar · Clic en [mm:ss] para reproducir",

    // Highlights & slides on a recording
    "player.liveNotes.saveFailed": "No se pudieron guardar las notas",
    "player.liveNotes.slideOcrSaved":
        "OCR de diapositiva guardado ({count} líneas). Se incluye en los próximos resúmenes.",
    "player.liveNotes.addSlideTitle":
        "Extrae texto de una diapositiva o pizarra en local con PP-OCRv6 ($0) e inclúyelo en los resúmenes de IA",
    "player.liveNotes.deleteHighlightAria": "Eliminar marcador",
    "player.liveNotes.deleteSlideAria": "Eliminar diapositiva",
};
