import type { EN_SETTINGS_TRANSCRIPTION } from "./settings-transcription.en";

export const ES_SETTINGS_TRANSCRIPTION: Record<
    keyof typeof EN_SETTINGS_TRANSCRIPTION,
    string
> = {
    // Prompt list (summary and title prompts)
    "transcription.promptList.inUse": "· En uso",
    "transcription.promptList.view": "Ver",
    "transcription.promptList.editAria": "Editar {name}",
    "transcription.promptList.deleteAria": "Eliminar {name}",
    "transcription.promptList.newPrompt": "Nuevo prompt",

    // Custom prompt dialog (create / edit / delete confirm)
    "transcription.promptDialog.editTitle": "Editar prompt personalizado",
    "transcription.promptDialog.createTitle": "Crear prompt personalizado",
    "transcription.promptDialog.name": "Nombre",
    "transcription.promptDialog.namePlaceholder": "Mi prompt personalizado",
    "transcription.promptDialog.prompt": "Prompt",
    "transcription.promptDialog.namePromptRequired":
        "El nombre y el prompt son obligatorios",
    "transcription.promptDialog.cancel": "Cancelar",
    "transcription.promptDialog.save": "Guardar",
    "transcription.promptDialog.create": "Crear",
    "transcription.promptDialog.customDescription": "Prompt personalizado",
    "transcription.promptDialog.deleteTitle":
        "¿Eliminar este prompt personalizado?",
    "transcription.promptDialog.deleteBody":
        "Las grabaciones ya resumidas con este prompt conservan sus resúmenes, pero no podrás aplicarlo de nuevo.",
    "transcription.promptDialog.deleteConfirm": "Eliminar",

    // Title prompts (prompt manager)
    "transcription.titlePrompts.title": "Títulos",
    "transcription.titlePrompts.description":
        "El prompt que se usa para nombrar las grabaciones",
    "transcription.titlePrompts.selectLabel": "Prompt de títulos",
    "transcription.titlePrompts.selectDescription":
        "Se usa cuando Riffado nombra una grabación",
    "transcription.titlePrompts.customSuffix": "{name} (tuyo)",
    "transcription.titlePrompts.builtInTitle": "Prompts de títulos integrados",
    "transcription.titlePrompts.yoursTitle": "Tus prompts de títulos",
    "transcription.titlePrompts.empty":
        "Aún no hay ninguno. Escribe uno cuando los prompts integrados no encajen",
    "transcription.titlePrompts.saved": "Ajustes del prompt guardados",
    "transcription.titlePrompts.saveFailed": "No se pudo guardar el prompt",
    "transcription.titlePrompts.dialogUse":
        "Crea un prompt personalizado para generar títulos. Usa",
    "transcription.titlePrompts.dialogAsPlaceholder":
        "como marcador de posición para el texto de la transcripción.",

    // Summaries group
    "transcription.summary.title": "Resúmenes",
    "transcription.summary.description":
        "Cómo se escriben los resúmenes y cuándo",
    "transcription.summary.styleLabel": "Estilo de resumen",
    "transcription.summary.styleDescription":
        "Tu estilo predeterminado. Puedes elegir otro para cada grabación",
    "transcription.summary.outputLanguageLabel": "Idioma de salida",
    "transcription.summary.outputLanguageDescription":
        "Para resúmenes y títulos. Automático usa el mismo idioma que la transcripción",
    "transcription.summary.autoLabel": "Resumir después de transcribir",
    "transcription.summary.autoDescription":
        "Se ejecuta tras cada transcripción, también al transcribir de nuevo. Cada resumen es una llamada más a tu proveedor",
    "transcription.summary.autoStyleLabel":
        "Estilo de los resúmenes automáticos",
    "transcription.summary.autoStyleDescription":
        "Permite que difieran de tu predeterminado, p. ej., Tareas pendientes para reuniones",
    "transcription.summary.sameAsDefault": "Igual que el predeterminado",
    "transcription.summary.sameAsDefaultDescription":
        "Usa el estilo de resumen de arriba",
    "transcription.summary.appearOnceYou":
        "Los resúmenes automáticos aparecen una vez que",

    // Summary prompts list and dialog
    "transcription.summaryPrompts.yoursTitle": "Tus prompts de resumen",
    "transcription.summaryPrompts.empty":
        "Aún no hay ninguno. Escribe uno cuando los estilos integrados no encajen",
    "transcription.summaryPrompts.promptSaved": "Prompt guardado",
    "transcription.summaryPrompts.saveFailed":
        "No se pudo guardar el prompt. Se revirtieron los cambios.",
    "transcription.summaryPrompts.deleteFailed":
        "No se pudo eliminar el prompt. Se revirtieron los cambios.",
    "transcription.summaryPrompts.dialogUse":
        "Crea un prompt personalizado para generar resúmenes. Usa",
    "transcription.summaryPrompts.dialogAsPlaceholder":
        "como marcador de posición para el texto de la transcripción. El modelo debe responder con un objeto JSON con los campos",
    "transcription.summaryPrompts.dialogAnd": " y",
    "transcription.summaryPrompts.dialogFields": ".",
    "transcription.summaryPrompts.missingPlaceholderLead":
        "Este prompt no incluye",
    "transcription.summaryPrompts.missingPlaceholderTail":
        "-- la transcripción no se insertará y el modelo solo verá este texto literal.",

    // Transcription provider cards
    "transcription.provider.loadingAria": "Cargando proveedores",
    "transcription.provider.groupLabel": "Proveedor de transcripción",
    "transcription.provider.notInPlan":
        "No forma parte de tu plan actual. Vuelve a suscribirte para usarlo de nuevo",
    "transcription.provider.includedInPlan": "Incluido con tu plan de Riffado",
    "transcription.provider.includedUnlimited": "Incluido con tu suscripción",
    "transcription.provider.includedHours":
        "Hasta {hours} h de transcripción al mes",
    "transcription.provider.audioSent": "El audio se envía a este proveedor",
    "transcription.provider.ownTitle": "Tu propio proveedor",
    "transcription.provider.ownDescription":
        "Cualquier servicio compatible con OpenAI o un modelo en tu propio servidor. El audio se envía allí",
    "transcription.provider.add": "añadas un proveedor",
    "transcription.provider.addForSummaries":
        "añadas un proveedor para resúmenes",
    "transcription.provider.summariesShare":
        "Los resúmenes usan los mismos proveedores.",
    "transcription.provider.addOrEdit": "Añadir o editar proveedores",
    "transcription.provider.missingBoth":
        "La transcripción y los títulos automáticos aparecen una vez que ",
    "transcription.provider.missingTranscription":
        "La transcripción automática aparece una vez que ",
    "transcription.provider.missingTitles":
        "Los títulos automáticos aparecen una vez que ",
    "transcription.provider.updateDefaultFailed":
        "No se pudo actualizar el predeterminado",

    // Transcription defaults
    "transcription.defaults.autoTranscribeLabel":
        "Transcribir las grabaciones nuevas automáticamente",
    "transcription.defaults.autoTranscribeDescription":
        "En cuanto se sincronicen desde tu grabadora",
    "transcription.defaults.languageDescription":
        "Fija uno si la detección automática se equivoca",
    "transcription.defaults.detectLanguage": "Detectar automáticamente",
    "transcription.defaults.diarizationLabel": "Separar hablantes",
    "transcription.defaults.diarizationDescription":
        "Etiqueta quién habla (Hablante 1, Hablante 2). ElevenLabs Scribe lo admite; otros proveedores lo ignoran",
    "transcription.defaults.speakerCountLabel": "Hablantes esperados",
    "transcription.defaults.speakerCountDescription":
        "Es una pista, no un límite estricto. Automático funciona para la mayoría de grabaciones",
    "transcription.defaults.auto": "Automático",
    "transcription.defaults.autoTitleLabel":
        "Nombrar las grabaciones automáticamente",
    "transcription.defaults.autoTitleDescription":
        "Escribe un título a partir de la transcripción con tu proveedor de IA",
    "transcription.defaults.syncTitleLabel": "Enviar títulos a Plaud",
    "transcription.defaults.syncTitleDescription":
        "También renombra la grabación en tu cuenta de Plaud",

    // Transcription quality
    "transcription.quality.label": "Calidad",
    "transcription.quality.description": "Intercambia velocidad por precisión",
    "transcription.quality.fast": "Rápida",
    "transcription.quality.fastDescription":
        "Transcripción más rápida, menor precisión",
    "transcription.quality.balanced": "Equilibrada",
    "transcription.quality.balancedDescription":
        "Buen equilibrio entre velocidad y precisión",
    "transcription.quality.accurate": "Precisa",
    "transcription.quality.accurateDescription":
        "Máxima precisión, transcripción más lenta",

    // Plaud transcripts
    "transcription.plaud.title": "Transcripciones de Plaud",
    "transcription.plaud.description":
        "Para grabaciones que Plaud ya transcribió",
    "transcription.plaud.importLabel":
        "Importar transcripciones y resúmenes de Plaud",
    "transcription.plaud.importDescription":
        "Los trae al sincronizar en lugar de repetir el trabajo con tu propio proveedor",
    "transcription.plaud.modeLabel": "Cuando Plaud tiene una transcripción",
    "transcription.plaud.modeDescription":
        "Conservar ambas también transcribe con tu proveedor para que puedas comparar",
    "transcription.plaud.modePlaudOnly": "Usar solo Plaud",
    "transcription.plaud.modeKeepBoth": "Conservar ambas",
    "transcription.plaud.primaryLabel": "Transcripción principal",
    "transcription.plaud.primaryDescription":
        "Se muestra primero y se usa para los resúmenes cuando existen ambas",
    "transcription.plaud.primaryMine": "Mi proveedor",

    // Output language
    "transcription.summary.outputLanguageAuto":
        "Automático (según la transcripción)",

    // Built-in summary presets (the English names are also persisted as note titles)
    "transcription.preset.summaryLabel": "Resumen",
    "transcription.preset.plaudSummary": "Resumen de Plaud",
    "transcription.preset.general.name": "Resumen general",
    "transcription.preset.general.description":
        "Resumen conciso de cualquier transcripción de audio",
    "transcription.preset.meetingNotes.name": "Notas de reunión",
    "transcription.preset.meetingNotes.description":
        "Resumen estructurado de la reunión con asistentes, decisiones y tareas pendientes",
    "transcription.preset.keyPoints.description":
        "Extrae los puntos clave como una lista de viñetas",
    "transcription.preset.actionItems.description":
        "Extrae todas las tareas, pendientes y seguimientos mencionados",
    "transcription.preset.chaptersTimeline.name": "Capítulos y cronología",
    "transcription.preset.chaptersTimeline.description":
        "Capítulos cronológicos con marcas de tiempo [mm:ss] clicables y resúmenes de temas",
    "transcription.preset.decisionsMatrix.name": "Decisiones y riesgos",
    "transcription.preset.decisionsMatrix.description":
        "Tablas Markdown de decisiones, responsables, preguntas abiertas y riesgos",
    "transcription.preset.lectureNotes.name": "Notas de clase",
    "transcription.preset.lectureNotes.description":
        "Guía de estudio estructurada con conceptos, tabla de glosario, ejemplos y preguntas de repaso",
    "transcription.preset.interviewNotes.name": "Notas de entrevista",
    "transcription.preset.interviewNotes.description":
        "Repaso estructurado de la entrevista con temas, citas destacadas y tabla de evaluación",
    "transcription.preset.oneOnOne.name": "Seguimiento 1 a 1",
    "transcription.preset.oneOnOne.description":
        "Tabla de progreso, bloqueos, feedback y acuerdos de un 1 a 1",

    // Built-in title presets
    "transcription.titlePreset.default.name": "Predeterminado",
    "transcription.titlePreset.default.description":
        "Generación de títulos de propósito general para cualquier tipo de grabación",
    "transcription.titlePreset.meetings.name": "Reuniones",
    "transcription.titlePreset.meetings.description":
        "Optimizado para reuniones de trabajo, standups y discusiones de equipo",
    "transcription.titlePreset.lectures.name": "Clases",
    "transcription.titlePreset.lectures.description":
        "Pensado para contenido educativo, cursos y presentaciones",
    "transcription.titlePreset.phoneCalls.name": "Llamadas",
    "transcription.titlePreset.phoneCalls.description":
        "Adaptado a conversaciones telefónicas y entrevistas",
    "transcription.titlePreset.audioBlog.name": "Blog de audio casual",
    "transcription.titlePreset.audioBlog.description":
        "Perfecto para notas personales, vlogs y grabaciones informales",
    "transcription.titlePreset.ideaStormer.name": "Tormenta de ideas",
    "transcription.titlePreset.ideaStormer.description":
        "Optimizado para sesiones de lluvia de ideas y pensamiento creativo",
};
