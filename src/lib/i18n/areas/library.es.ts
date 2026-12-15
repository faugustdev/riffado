import type { EN_LIBRARY } from "./library.en";

export const ES_LIBRARY: Record<keyof typeof EN_LIBRARY, string> = {
    // Phone menu drawer
    "dashboard.drawer.title": "Menú",
    "dashboard.drawer.closeMenu": "Cerrar menú",

    // About links (account menu, drawer, settings, page footers)
    "dashboard.links.docs": "Documentación",
    "dashboard.links.changelog": "Registro de cambios",
    "dashboard.links.reportBug": "Informar de un error",
    "dashboard.links.sourceCode": "Código fuente",
    "dashboard.links.releaseNotesAria":
        "Notas de la versión de Riffado {version}",
    "dashboard.links.aboutAria": "Sobre Riffado",

    // Report a bug dialog
    "dashboard.report.description":
        "Nosotros rellenamos estos datos. Añade qué estabas haciendo y qué salió mal.",
    "dashboard.report.filledIn": "Rellenado automáticamente",
    "dashboard.report.whileTrying": "Al intentar",
    "dashboard.report.errorId": "Id de error",
    "dashboard.report.page": "Página",
    "dashboard.report.version": "Versión",
    "dashboard.report.mode": "Modo",
    "dashboard.report.modeHosted": "Alojado (riffado.com)",
    "dashboard.report.modeSelfHosted": "Autoalojado",
    "dashboard.report.emailUs": "Escríbenos",
    "dashboard.report.openIssue": "Abrir un issue en GitHub",

    // Confirm dialog defaults
    "dashboard.confirm.confirm": "Confirmar",
    "dashboard.confirm.cancel": "Cancelar",
    "dashboard.confirm.actionFailed": "La acción falló",

    // First run and empty library
    "dashboard.firstRun.title": "Tu primera grabación",
    "dashboard.firstRun.body":
        "Las grabaciones se sincronizan desde tu cuenta de Plaud, o puedes subir audio que ya tengas.",
    "dashboard.firstRun.connectTitle": "Conecta tu cuenta de Plaud",
    "dashboard.firstRun.connectBody":
        "Las grabaciones de tu Note, Note Pro o NotePin se sincronizan con este servidor y luego se transcriben y resumen",
    "dashboard.firstRun.signInWithPlaud": "Iniciar sesión con Plaud",
    "dashboard.firstRun.otherWays": "Otras formas de conectar",
    "dashboard.firstRun.waitingTitle": "Esperando tu primera grabación",
    "dashboard.firstRun.waitingAuto":
        "Las nuevas grabaciones de tu cuenta de Plaud aparecen aquí automáticamente.",
    "dashboard.firstRun.waitingManual":
        "Las nuevas grabaciones de tu cuenta de Plaud aparecen aquí tras la próxima sincronización.",
    "dashboard.firstRun.uploadBody":
        "Suelta un archivo aquí. MP3, M4A, WAV, Opus y más, hasta 500 MB.",
    "dashboard.firstRun.chooseFile": "Elegir un archivo",

    // Transcription notice under the first-run cards
    "dashboard.notice.mynah":
        "La transcripción usa Mynah, incluido con tu plan.",
    "dashboard.notice.change": "Cambiar",
    "dashboard.notice.browser": "Transcribe en tu navegador gratis, o",
    "dashboard.notice.addProvider": "añade un proveedor",

    // Sync button and sync status
    "dashboard.sync.buttonSyncing": "Sincronizando...",
    "dashboard.sync.syncingAria": "Sincronizando",
    "dashboard.sync.synced": "Sincronizado {ago}",
    "dashboard.sync.syncedRecently": "Sincronizado recientemente",
    "dashboard.sync.lastSynced": "Última sincronización {ago}",
    "dashboard.sync.justNow": "justo ahora",
    "dashboard.sync.minutesAgo": "hace {count} min",
    "dashboard.sync.hourAgo": "hace {count} hora",
    "dashboard.sync.hoursAgo": "hace {count} horas",
    "dashboard.sync.dayAgo": "hace {count} día",
    "dashboard.sync.daysAgo": "hace {count} días",
    "dashboard.sync.compactMinutes": "hace {count}m",
    "dashboard.sync.compactHours": "hace {count}h",
    "dashboard.sync.compactDays": "hace {count}d",
    "dashboard.sync.compactWeeks": "hace {count}sem",
    "dashboard.sync.nextSoon": "Próxima sincronización automática en breve",
    "dashboard.sync.nextIn": "Próxima sincronización automática {when}",
    "dashboard.sync.inProgress": "Sincronización en curso",
    "dashboard.sync.clickToSync": "Clic para sincronizar ahora",

    // Library rows
    "dashboard.row.actionsFor": "Acciones para {name}",
    "dashboard.row.uploading": "Subiendo… {size}",

    // Search field and list toolbar
    "dashboard.search.recordings": "Buscar grabaciones",
    "dashboard.toolbar.searchPlaceholder":
        "Buscar grabaciones, transcripciones...",
    "dashboard.toolbar.countOne": "{filtered} de {total} grabación",
    "dashboard.toolbar.countMany": "{filtered} de {total} grabaciones",
    "dashboard.toolbar.countMatchingOne":
        "Coincidencias: {filtered} de {total} grabación",
    "dashboard.toolbar.countMatchingMany":
        "Coincidencias: {filtered} de {total} grabaciones",
    "dashboard.toolbar.sortDensityAria": "Orden y densidad: {sort}",
    "dashboard.toolbar.sortBy": "Ordenar por",
    "dashboard.toolbar.sortName": "Nombre",
    "dashboard.toolbar.density": "Densidad",
    "dashboard.toolbar.comfortable": "Cómodo",
    "dashboard.toolbar.compact": "Compacto",

    // Keyboard shortcuts sheet
    "dashboard.shortcuts.pressHint":
        "Pulsa ? en cualquier momento para ver esto",
    "dashboard.shortcuts.groupAnywhere": "En cualquier parte",
    "dashboard.shortcuts.groupList": "Lista de grabaciones",
    "dashboard.shortcuts.groupPlayer": "Reproductor",
    "dashboard.shortcuts.searchCommands": "Buscar y ejecutar comandos",
    "dashboard.shortcuts.showShortcuts": "Mostrar atajos",
    "dashboard.shortcuts.selectNext": "Seleccionar la siguiente grabación",
    "dashboard.shortcuts.selectPrevious": "Seleccionar la grabación anterior",
    "dashboard.shortcuts.playOrPause": "Reproducir o pausar",
    "dashboard.shortcuts.skipBack": "Retroceder {seconds} segundos",
    "dashboard.shortcuts.skipForward": "Avanzar {seconds} segundos",
    "dashboard.shortcuts.volumeUp": "Subir el volumen",
    "dashboard.shortcuts.volumeDown": "Bajar el volumen",
    "dashboard.shortcuts.leftArrow": "Flecha izquierda",
    "dashboard.shortcuts.rightArrow": "Flecha derecha",
    "dashboard.shortcuts.upArrow": "Flecha arriba",
    "dashboard.shortcuts.downArrow": "Flecha abajo",
    "dashboard.shortcuts.spaceKey": "Espacio",

    // Plaud reconnect banner
    "dashboard.reconnect.endsOn": "Tu conexión con Plaud termina el {date}",
    "dashboard.reconnect.keepSyncing": "Reconecta para seguir sincronizando.",
    "dashboard.reconnect.signedOut": "Plaud cerró tu sesión",
    "dashboard.reconnect.signedOutBody":
        "Las grabaciones que ya tienes están a salvo. Las nuevas esperan en tu cuenta de Plaud hasta que vuelvas a conectarte.",
    "dashboard.reconnect.reconnect": "Reconectar",
    "dashboard.reconnect.dismiss":
        "Descartar el aviso de fin de conexión con Plaud",

    // Detail pane
    "dashboard.detail.selectPrompt":
        "Selecciona una grabación para leer y escuchar.",

    // Rebrand banners
    "dashboard.rebrand.announcement": "Anuncio",
    "dashboard.rebrand.title": "OpenPlaud ahora es Riffado.",
    "dashboard.rebrand.subtitle":
        "El mismo proyecto, el mismo código, el mismo equipo.",
    "dashboard.rebrand.readMore": "Más información",
    "dashboard.rebrand.dismiss": "Descartar anuncio",

    // Copyable shell command
    "dashboard.copy.copyCommand": "Copiar comando",
    "dashboard.copy.copied": "Copiado",
    "dashboard.copy.copy": "Copiar",

    // Theme toggle
    "dashboard.theme.toLight": "Cambiar al tema claro",
    "dashboard.theme.toDark": "Cambiar al tema oscuro",

    // Error boundaries
    "dashboard.error.title": "Algo salió mal",
    "dashboard.error.body":
        "Inténtalo de nuevo, o recarga la página si sigue ocurriendo.",
    "dashboard.error.reload": "Recarga la página.",

    // Welcome toast (first run after sign-up)
    "dashboard.welcome.withName": "Te damos la bienvenida a Riffado, {name}",
    "dashboard.welcome.generic": "Te damos la bienvenida a Riffado",

    // Sync result toasts
    "dashboard.sync.syncedOne": "Se sincronizó {count} grabación nueva",
    "dashboard.sync.syncedMany": "Se sincronizaron {count} grabaciones nuevas",
    "dashboard.sync.noNewRecordings": "No hay grabaciones nuevas",

    // Library list toolbar
    "dashboard.toolbar.showRecordingsAria": "Mostrar grabaciones",

    // Command palette rows
    "dashboard.palette.transcribeAria": "Transcribir {title}",
    "dashboard.palette.transcribing": "Transcribiendo",
    "dashboard.palette.summarizing": "Resumiendo",
    "dashboard.palette.transcribed": "Transcrito",
    "dashboard.palette.moreHint": "{count} más. Escribe para acotar la lista",
    "dashboard.palette.activeAria": "Activo",

    // Web recorder dialog: status, errors and accessibility labels
    "dashboard.recorder.microphoneN": "Micrófono {n}",
    "dashboard.recorder.loadingOcrPct": "Cargando PP-OCRv6 ({pct}%)…",
    "dashboard.recorder.loadingOcrModel": "Cargando el modelo PP-OCRv6…",
    "dashboard.recorder.readingSlide":
        "Leyendo el texto de la diapositiva (OCR local)…",
    "dashboard.recorder.needsHttps":
        "Grabar requiere un navegador seguro (HTTPS) con MediaDevices.",
    "dashboard.recorder.noMediaRecorder":
        "Este navegador no admite MediaRecorder.",
    "dashboard.recorder.defaultMicrophone": "Micrófono predeterminado",
    "dashboard.recorder.tabNoAudio":
        "La pestaña compartida no tiene pista de audio. Se graba solo el micrófono y la captura de pantalla.",
    "dashboard.recorder.startFailed": "No se pudo iniciar la grabación",
    "dashboard.recorder.noReadableText":
        "No se detectó texto legible en esa imagen.",
    "dashboard.recorder.slideTextExtracted":
        "Texto de diapositiva extraído ({count} líneas, OCR local)",
    "dashboard.recorder.ocrFailed": "Falló el OCR local",
    "dashboard.recorder.captureFailed": "No se pudo capturar la pantalla",
    "dashboard.recorder.uploadRejected": "No se pudo subir la grabación",
    "dashboard.recorder.savedToRiffado": "Grabación guardada en Riffado",
    "dashboard.recorder.uploadFailed": "Falló la subida",
    "dashboard.recorder.stopBeforeClosing":
        "Detén la grabación antes de cerrar.",
    "dashboard.recorder.previewAudioAria": "Vista previa del audio grabado",
    "dashboard.recorder.levelMeterAria":
        "Medidor de volumen del micrófono en vivo",
    "dashboard.recorder.attachSlideTitle":
        "Adjunta una captura de diapositiva o pega una imagen (Cmd+V) para extraer texto en local con PP-OCRv6",
    "dashboard.recorder.removeHighlightAria": "Quitar marcador",
    "dashboard.recorder.removeSlideAria": "Quitar captura de diapositiva",
};
