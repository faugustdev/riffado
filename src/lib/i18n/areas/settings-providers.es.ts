import type { EN_SETTINGS_PROVIDERS } from "./settings-providers.en";

export const ES_SETTINGS_PROVIDERS: Record<
    keyof typeof EN_SETTINGS_PROVIDERS,
    string
> = {
    // Providers section on the AI for summaries page
    "providers.section.title": "Proveedores",
    "providers.section.description":
        "Compartidos por la transcripción y los resúmenes",
    "providers.section.add": "Añadir proveedor",
    "providers.section.loadingAria": "Cargando proveedores",
    "providers.section.loadFailed":
        "No se pudieron cargar tus proveedores de IA.",
    "providers.section.emptyTitle": "Aún no hay proveedores",
    "providers.section.emptyDescription":
        "Añade uno para escribir resúmenes y títulos. Funciona cualquier servicio compatible con OpenAI, o un modelo en tu propio servidor",
    "providers.section.groupLabel": "Proveedor para resúmenes y títulos",
    "providers.section.transcribesOnly": "Solo transcribe",
    "providers.section.usedForTranscription": "Usado para transcripción",
    "providers.section.editAria": "Editar {name}",
    "providers.section.deleteAria": "Eliminar {name}",
    "providers.section.whatGetsSentTitle": "Qué se envía",
    "providers.section.whatGetsSentBody":
        "Para resúmenes y títulos, solo el texto de la transcripción, nunca el audio. Se envía al proveedor seleccionado arriba.",
    "providers.section.refreshFailed":
        "No se pudieron actualizar los proveedores",
    "providers.section.updateFailed": "No se pudo actualizar el proveedor",
    "providers.section.deleteTitle": "¿Eliminar este proveedor?",
    "providers.section.deleteBody":
        "Su clave de API se eliminará de esta cuenta. Las grabaciones transcritas o resumidas con él conservan sus datos, pero tendrás que volver a añadir el proveedor para usarlo de nuevo.",
    "providers.section.deleteConfirm": "Eliminar",
    "providers.section.deleteFailed": "No se pudo eliminar",
    "providers.section.deleted": "Proveedor eliminado correctamente",

    // Preset tiles in the Add provider dialog
    "providers.preset.openai": "Modelos Whisper y GPT-4o",
    "providers.preset.groq": "Modelos Whisper rápidos",
    "providers.preset.together": "Whisper y Parakeet",
    "providers.preset.openrouter": "Muchos modelos con una sola clave",
    "providers.preset.minimax": "Modelos ASR 1.0 y M4",
    "providers.preset.zhipu": "GLM-ASR y GLM-4.5",
    "providers.preset.mimo": "Modelos de audio y chat MiMo",
    "providers.preset.gemini": "Modelos Gemini",
    "providers.preset.elevenlabs": "Scribe. Solo transcripción",
    "providers.preset.local": "Nada sale de tu red",

    // Add provider dialog
    "providers.add.description":
        "Transcribe o escribe resúmenes con tu propia clave",
    "providers.add.cloudServices": "Servicios en la nube",
    "providers.add.onYourServer": "En tu servidor",
    "providers.add.anotherService": "Otro servicio",
    "providers.add.anotherServiceDescription":
        "Cualquier dirección y clave compatible con OpenAI",
    "providers.add.anotherTitle": "Añadir otro servicio",
    "providers.add.anotherDescription":
        "Cualquier servicio con una dirección compatible con OpenAI",
    "providers.add.presetTitle": "Añadir {name}",
    "providers.add.serviceWord": "servicio",
    "providers.add.localDescription":
        "Un modelo ejecutándose en {name} en tu servidor",
    "providers.add.pasteKeyFrom": "Pega una clave de tu cuenta de {name}",
    "providers.add.back": "Elegir otro proveedor",
    "providers.add.hostedAddressHint":
        "La aplicación alojada solo puede alcanzar direcciones públicas",
    "providers.add.addressRequired": "Introduce la dirección del servicio",
    "providers.add.serviceKeyRequired": "Pega la clave del servicio",
    "providers.add.localKeyHint":
        "Cualquier texto sirve si tu servidor no comprueba las claves",
    "providers.add.hintZhipu":
        "Global: api.z.ai/api/paas/v4 · China: open.bigmodel.cn/api/paas/v4",
    "providers.add.hintMimo":
        "Token Plan: token-plan-sgp / token-plan-ams / token-plan-cn.xiaomimimo.com/v1, o api.xiaomimimo.com/v1",
    "providers.add.transcriptionModel": "Modelo de transcripción",
    "providers.add.serviceAdded": "Servicio añadido",
    "providers.add.presetAdded": "{name} añadido",
    "providers.add.couldNotAdd": "No se pudo añadir",
    "providers.add.adding": "Añadiendo…",

    // Edit provider dialog
    "providers.edit.roleBoth": "Tu proveedor para transcripción y resúmenes",
    "providers.edit.roleTranscription": "Tu proveedor para transcripción",
    "providers.edit.roleSummaries": "Tu proveedor para resúmenes y títulos",
    "providers.edit.roleNone":
        "Guardado, no es tu opción predeterminada para nada",
    "providers.edit.hostedLocalTitle":
        "La aplicación alojada no puede acceder a él",
    "providers.edit.hostedLocalBody":
        "{name} se ejecuta en tu propia máquina. Elimínalo y añade un servicio con una dirección pública, o autoaloja Riffado",
    "providers.edit.keyHint":
        "Riffado nunca muestra una clave guardada. Reemplázala si generaste una nueva",
    "providers.edit.newKeyRequired":
        "Pega la nueva clave o conserva la guardada",
    "providers.edit.newKeyPlaceholder": "Tu nueva clave",
    "providers.edit.keepSavedKey": "Conservar la clave guardada",
    "providers.edit.savedKeyHidden": "Clave guardada, oculta",
    "providers.edit.replace": "Reemplazar",
    "providers.edit.saved": "Cambios guardados",
    "providers.edit.couldNotSave": "No se pudieron guardar los cambios",
    "providers.edit.deleteTitle": "¿Eliminar {name}?",
    "providers.edit.deleteBody": "y su clave guardada se eliminan de Riffado.",
    "providers.edit.deleteConfirm": "Eliminar proveedor",
    "providers.edit.deleteFailed": "No se pudo eliminar {name}",
    "providers.edit.deleted": "{name} eliminado",
    "providers.edit.saving": "Guardando…",
    "providers.edit.saveChanges": "Guardar cambios",

    // Provider form shared by both dialogs
    "providers.form.apiKey": "Clave de API",
    "providers.form.model": "Modelo",
    "providers.form.styleLabel": "API de transcripción",
    "providers.form.stylePlaceholder": "Elige una API de transcripción",
    "providers.form.styleChatAudio": "Audio de chat (/chat/completions)",
    "providers.form.enhancementLabel": "Modelo de resumen y chat",
    "providers.form.enhancementPlaceholder": "Elige un modelo de resumen",
    "providers.form.typeModelName": "Escribe un nombre de modelo…",
    "providers.form.pickFromList": "Elegir de la lista",
    "providers.form.useItFor": "Úsalo para",
    "providers.form.summariesAndTitles": "Resúmenes y títulos",
    "providers.form.transcribesOnlyName": "{name} solo transcribe",
    "providers.form.summariesLocked":
        "Tu opción predeterminada. Para cambiarla, elige otro proveedor en la lista",
    "providers.form.address": "Dirección",
    "providers.form.addressDefault": "La predeterminada del proveedor",
    "providers.form.change": "Cambiar",
    "providers.form.whatGetsSentService": "Qué se envía a este servicio",
    "providers.form.whatGetsSentTo": "Qué se envía a {name}",
    "providers.form.yourDefault": "Tu opción predeterminada",
    "providers.form.stopsBeingDefault": "Deja de ser tu opción predeterminada",
    "providers.form.replacesDefault":
        "Reemplaza a {name} como tu opción predeterminada",
    "providers.form.becomesDefault": "Pasa a ser tu opción predeterminada",
    "providers.form.removalBoth":
        "Es tu proveedor para transcripción y resúmenes, así que las nuevas grabaciones no se transcribirán ni resumirán hasta que elijas otro.",
    "providers.form.removalTranscriptionMynah":
        "Es tu proveedor para transcripción, así que las nuevas grabaciones vuelven a {name}.",
    "providers.form.removalTranscription":
        "Es tu proveedor para transcripción, así que las nuevas grabaciones no se transcribirán hasta que elijas otro.",
    "providers.form.removalSummariesMove":
        "Los resúmenes y títulos pasan a {name}.",
    "providers.form.removalSummaries":
        "Escribe tus resúmenes y títulos, así que las nuevas grabaciones no los tendrán hasta que añadas otro proveedor.",
    "providers.form.removalNothing":
        "No es tu opción predeterminada para nada, así que no cambia nada más.",
    "providers.form.removalStays":
        "Las transcripciones que ya hizo se conservan.",
    "providers.form.sentBoth":
        "El audio de cada grabación que transcribe, y texto de la transcripción cuando escribe un resumen.",
    "providers.form.sentTranscription":
        "El audio de cada grabación que transcribe.",
    "providers.form.sentSummaries":
        "Texto de la transcripción cuando escribe un resumen o título, nunca audio.",
    "providers.form.sentNothing":
        "Nada hasta que lo uses para transcripción o resúmenes.",
    "providers.form.sentLocalTail": "En tu propia red, nada sale de ella.",
    "providers.form.sentKeyTail": "Tu clave se guarda cifrada.",
    "providers.form.cancel": "Cancelar",
    "providers.form.unreachable":
        "No se pudo conectar con Riffado. Revisa tu conexión e inténtalo de nuevo",

    // Transcription model picker
    "providers.model.pick": "Elige un modelo",
    "providers.model.loading": "Cargando los modelos que aceptan audio…",
    "providers.model.listedHint":
        "Solo se listan los modelos que aceptan audio. Transcriben grabaciones mp3 y wav",
    "providers.model.pasteKeyHint":
        "Pega tu clave para ver los modelos que aceptan audio",
    "providers.model.loadFailed":
        "No se pudieron cargar los modelos. Revisa la clave e inténtalo de nuevo",
    "providers.model.reachFailed":
        "No se pudo conectar con {name}. Revisa tu conexión e inténtalo de nuevo",
    "providers.model.theProvider": "el proveedor",

    // Shared settings controls (form-controls, toggle-row)
    "providers.controls.optional": "Opcional",
    "providers.controls.back": "Atrás",
    "providers.controls.loading": "Cargando",
    "providers.controls.copyFailed":
        "No se pudo copiar. Selecciona el texto y cópialo manualmente",
    "providers.controls.secretOnceWarning":
        "No volverás a verlo después de cerrar esto",
    "providers.controls.copied": "Copiado",
    "providers.controls.copy": "Copiar",
};
