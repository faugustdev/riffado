import type { EN_SETTINGS_API } from "./settings-api.en";

export const ES_SETTINGS_API: Record<keyof typeof EN_SETTINGS_API, string> = {
    // Shared by the API key and webhook dialogs
    "api.common.cancel": "Cancelar",
    "api.common.done": "Listo",
    "api.common.createKey": "Crear clave",
    "api.common.unreachable":
        "No se pudo conectar con Riffado. Revisa tu conexión y luego intenta de nuevo",

    // API keys section on the API & webhooks page
    "api.keys.title": "Claves de API",
    "api.keys.description":
        "Acceso de lectura a tus grabaciones para scripts y otras apps",
    "api.keys.empty": "Aún no hay claves",
    "api.keys.noAccess": "Sin acceso",
    "api.keys.scopeRead": "Lectura",
    "api.keys.scopeJoin": " y ",
    "api.keys.usedAgo": "Usada {when}",
    "api.keys.neverUsed": "Nunca usada",
    "api.keys.expiresOn": "Caduca el {date}",
    "api.keys.createdOn": "Creada el {date}",
    "api.keys.revoked": "Revocada",
    "api.keys.revoke": "Revocar",
    "api.keys.revokeAria": "Revocar {name}",
    "api.keys.fetchFailed": "No se pudieron obtener las claves de API",
    "api.keys.loadFailed": "No se pudieron cargar las claves de API",
    "api.keys.revokeFailed": "No se pudo revocar la clave de API",
    "api.keys.revokedToast": "Clave de API revocada",

    // API key dialog: form
    "api.keyDialog.title": "Crear una clave de API",
    "api.keyDialog.description": "Para scripts y apps que leen tus grabaciones",
    "api.keyDialog.nameLabel": "Nombre",
    "api.keyDialog.nameHint": "Para que sepas qué clave revocar después",
    "api.keyDialog.namePlaceholder": "Script de resumen semanal",
    "api.keyDialog.nameRequired":
        "Ponle un nombre para saber qué clave revocar después",
    "api.keyDialog.expires": "Caduca",
    "api.keyDialog.stopsOnAria": "Deja de funcionar el",
    "api.keyDialog.worksUntilRevoke": "Funciona hasta que la revoques",
    "api.keyDialog.stopsWorkingOn": "Deja de funcionar el {date}",
    "api.keyDialog.pickDay": "Elige el día en que deja de funcionar",
    "api.keyDialog.dateRequired": "Elige el día en que deja de funcionar",
    "api.keyDialog.datePast": "Elige un día posterior a hoy",
    "api.keyDialog.readOnly": "Solo lectura",
    "api.keyDialog.readOnlyBody":
        "Puede listar tus grabaciones y descargar su audio, transcripciones y resúmenes. No puede cambiar ni eliminar nada.",
    "api.keyDialog.createFailed": "No se pudo crear la clave",
    "api.keyDialog.creating": "Creando…",

    // Expiry chips
    "api.expiry.days30": "30 días",
    "api.expiry.days90": "90 días",
    "api.expiry.year1": "1 año",
    "api.expiry.never": "Nunca",
    "api.expiry.pickDate": "Elegir fecha",

    // API key dialog: the key shown once
    "api.keyDialog.copyTitle": "Copia tu nueva clave",
    "api.keyDialog.until": "Hasta el {date}",
    "api.keyDialog.noExpiry": "Sin caducidad",
    "api.keyDialog.copied": "Clave copiada",
    "api.keyDialog.sendWithRequest": "Envíala con cada solicitud",
    "api.keyDialog.lostIt": "¿La perdiste? Revoca esta clave y crea una nueva.",

    // Webhooks section on the API & webhooks page
    "api.webhooks.title": "Webhooks",
    "api.webhooks.description":
        "Avisa a otra app cuando ocurre algo, como que una transcripción esté lista",
    "api.webhooks.empty": "Aún no hay webhooks",
    "api.webhooks.fetchFailed": "No se pudieron obtener los webhooks",
    "api.webhooks.loadFailed": "No se pudieron cargar los webhooks",
    "api.webhooks.andMore": "{events} y {count} más",
    "api.webhooks.pausedPrefix": "En pausa · ",
    "api.webhooks.neverDelivered": "Aún sin entregas",
    "api.webhooks.lastDeliveryFailed": "La última entrega falló {when}",
    "api.webhooks.lastDelivered": "Última entrega {when}",
    "api.webhooks.editAria": "Editar webhook",

    // Delete webhook confirm (section and editor)
    "api.webhooks.deleteTitle": "¿Eliminar este webhook?",
    "api.webhooks.deleteBody":
        "Riffado deja de enviarle de inmediato. Para volver a usarlo, añádelo de nuevo y copia el nuevo secreto de firma en la app que lo recibe.",
    "api.webhooks.deleteBodyBefore": "Riffado deja de enviar a",
    "api.webhooks.deleteBodyAfter":
        "de inmediato. Para volver a usarlo, añádelo de nuevo y copia el nuevo secreto de firma en la app que lo recibe.",
    "api.webhooks.deleteConfirm": "Eliminar webhook",
    "api.webhooks.deletePending": "Eliminando…",
    "api.webhooks.deleteFailed": "No se pudo eliminar el webhook",
    "api.webhooks.couldntDelete": "No se pudo eliminar el webhook",
    "api.webhooks.deleted": "Webhook eliminado",

    // Webhook editor dialog
    "api.editor.addTitle": "Añadir webhook",
    "api.editor.editTitle": "Editar webhook",
    "api.editor.description":
        "Riffado envía a esta dirección cuando ocurre algo que elijas",
    "api.editor.addressLabel": "Dirección",
    "api.editor.addressRequired":
        "Introduce la dirección a la que Riffado debe enviar",
    "api.editor.nameLabel": "Nombre",
    "api.editor.namePlaceholder": "Automatizaciones de n8n",
    "api.editor.sendWhen": "Enviar cuando",
    "api.editor.eventCount": "{selected} de {total}",
    "api.editor.eventsRequired": "Elige al menos un evento",
    "api.editor.saveFailed": "No se pudo guardar el webhook",
    "api.editor.saved": "Webhook guardado",
    "api.editor.signingSecret": "Secreto de firma",
    "api.editor.signingSecretHint":
        "Verifica la cabecera X-Riffado-Signature. Se mostró una sola vez, cuando añadiste este webhook.",
    "api.editor.sendEvents": "Enviar eventos",
    "api.editor.sendEventsHint":
        "Desactívalo para pausarlo sin perder la configuración",
    "api.editor.saving": "Guardando…",
    "api.editor.saveChanges": "Guardar cambios",

    // Webhook editor dialog: the signing secret shown once
    "api.editor.secretTitle": "Copia el secreto de firma",
    "api.editor.secretDescription":
        "Webhook añadido. Pega esto en la app que lo recibe",
    "api.editor.secretCopied": "Secreto copiado",
    "api.editor.signedNote": "Cada petición lleva una firma hecha con él",
    "api.editor.secretLost":
        "¿Lo perdiste? Elimina el webhook y vuelve a añadirlo.",

    // Webhook events in plain words (ids stay untranslated)
    "api.event.recordingSynced": "Una grabación se sincroniza",
    "api.event.recordingUpdated": "Una grabación se renombra o modifica",
    "api.event.recordingDeleted": "Una grabación se elimina",
    "api.event.transcriptionCompleted": "Una transcripción está lista",
    "api.event.transcriptionFailed": "Una transcripción falla",
    "api.event.summaryCompleted": "Un resumen está listo",
    "api.event.summaryFailed": "Un resumen falla",

    // Deliveries dialog
    "api.deliveries.title": "Entregas",
    "api.deliveries.yesterdayAt": "Ayer {time}",
    "api.deliveries.gaveUpAfter": "Dejó de intentarlo tras {tries}.",
    "api.deliveries.lastEndedWith": " La última terminó con: {error}",
    "api.deliveries.nextTryAt": "Próximo intento a las {time}",
    "api.deliveries.fetchFailed": "No se pudieron obtener las entregas",
    "api.deliveries.pausedNote":
        "En pausa. Activa Enviar eventos en este webhook para enviar o reenviar algo",
    "api.deliveries.loadFailed": "No se pudieron cargar las entregas",
    "api.deliveries.emptyTitle": "Aún no hay entregas",
    "api.deliveries.emptyBody": "Aparecen aquí cuando ocurre algo que elegiste",
    "api.deliveries.colStatus": "Estado",
    "api.deliveries.colEvent": "Evento",
    "api.deliveries.colResponse": "Respuesta",
    "api.deliveries.colSent": "Enviado",
    "api.deliveries.srResponse": "Respuesta ",
    "api.deliveries.queuing": "Poniendo en cola…",
    "api.deliveries.redeliver": "Reenviar",
    "api.deliveries.redeliverQueued": "En cola para enviar de nuevo",
    "api.deliveries.redeliverFailed": "No se pudo reenviar",
    "api.deliveries.loadingAria": "Cargando entregas",
    "api.deliveries.stateDelivered": "Entregada",
    "api.deliveries.stateFailed": "Fallida",
    "api.deliveries.stateSending": "Enviando",
    "api.deliveries.stateRetrying": "Reintentando",
    "api.deliveries.stateQueued": "En cola",
    "api.deliveries.triesOne": "1 intento",
    "api.deliveries.tries": "{count} intentos",
};
