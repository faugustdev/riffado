import type { EN_SETTINGS_ACCOUNT } from "./settings-account.en";

export const ES_SETTINGS_ACCOUNT: Record<
    keyof typeof EN_SETTINGS_ACCOUNT,
    string
> = {
    // Shared
    "account.common.cancel": "Cancelar",
    "account.common.sending": "Enviando…",
    "account.common.rateLimited":
        "Demasiados intentos. Espera un minuto y vuelve a intentarlo",

    // Account › Profile
    "account.profile.title": "Perfil",
    "account.name.label": "Nombre",
    "account.name.desc": "Se muestra en el menú de cuenta",
    "account.name.empty":
        "Introduce un nombre. Se muestra en el menú de cuenta",
    "account.name.saveFailed": "No se pudo guardar tu nombre",
    "account.name.saved": "Nombre guardado",
    "account.email.label": "Correo",
    "account.email.desc": "Inicias sesión con él",
    "account.email.descCanChange":
        "Inicias sesión con él. Un cambio requiere confirmación desde ambas direcciones",
    "account.email.change": "Cambiar",
    "account.email.invalid":
        "Introduce una dirección de correo como nombre@ejemplo.com",
    "account.email.same": "Ese es el correo con el que ya inicias sesión",
    "account.email.startFailed": "No se pudo iniciar el cambio",
    "account.email.checkToApprove": "Revisa {email} para aprobar el cambio",
    "account.email.pending":
        "Aprueba el cambio desde {email} y luego confírmalo desde {pending}. Hasta entonces inicias sesión con {email}",
    "account.email.newLabel": "Nuevo correo",
    "account.email.hint":
        "Enviamos un correo a {email} para aprobar el cambio y luego a la nueva dirección para confirmarlo",
    "account.email.send": "Enviar confirmación",

    // Account › Password and devices
    "account.password.group": "Contraseña y dispositivos",
    "account.password.label": "Contraseña",
    "account.password.desc":
        "Cámbiala aquí o restáurala desde la página de inicio de sesión si la has olvidado",
    "account.password.change": "Cambiar contraseña",
    "account.password.current": "Contraseña actual",
    "account.password.new": "Nueva contraseña",
    "account.password.currentMissing": "Introduce tu contraseña actual",
    "account.password.newMissing": "Introduce una contraseña nueva",
    "account.password.tooShort":
        "Usa al menos {min} caracteres. Esta tiene {count}",
    "account.password.placeholder": "Al menos {min} caracteres",
    "account.password.wrongCurrent": "Esa no es tu contraseña actual",
    "account.password.chooseOther": "Elige otra contraseña",
    "account.password.changeFailed": "No se pudo cambiar tu contraseña",
    "account.password.signOutOthers": "Cerrar sesión en otros dispositivos",
    "account.password.save": "Guardar contraseña",
    "account.password.changed": "Contraseña cambiada",
    "account.password.changedSignedOut":
        "Contraseña cambiada. Se cerró la sesión en los otros dispositivos",
    "account.devices.label": "Otros dispositivos",
    "account.devices.desc":
        "Cierra la sesión en todos los navegadores excepto este",
    "account.devices.signOut": "Cerrar sesión en otros dispositivos",
    "account.devices.signingOut": "Cerrando sesión…",
    "account.devices.signOutFailed":
        "No se pudo cerrar la sesión en los otros dispositivos",
    "account.devices.signedOut":
        "Sesión cerrada en todos los demás dispositivos",

    // Account › Delete account (hosted)
    "account.delete.group": "Eliminar cuenta",
    "account.delete.label": "Elimina tu cuenta y tus datos",
    "account.delete.desc":
        "Vive en Plan y uso, junto a tu suscripción, para que veas qué termina con ella",
    "account.delete.open": "Abrir Plan y uso",

    // Server & storage
    "account.storage.title": "Almacenamiento",
    "account.storage.descLocal":
        "Los archivos de audio se guardan en el disco de este servidor",
    "account.storage.descS3":
        "Los archivos de audio se guardan en almacenamiento de objetos compatible con S3",
    "account.storage.footnote":
        "{backend}, configurado en las variables de entorno del servidor",
    "account.storage.backendLocal": "Disco local",
    "account.storage.loadFailed":
        "No se pudo cargar el uso de almacenamiento. Recarga la página para intentarlo de nuevo",
    "account.cleanup.title": "Limpieza",
    "account.cleanup.autoDelete": "Eliminar grabaciones antiguas",
    "account.cleanup.autoDeleteDesc":
        "Elimina las grabaciones anteriores al periodo de abajo",
    "account.cleanup.keepFor": "Conservar grabaciones durante",
    "account.cleanup.keepForDesc": "Entre 1 y 365 días",
    "account.cleanup.days": "días",

    // Storage › Usage hero
    "account.usage.left": "{size} disponibles",
    "account.usage.freeOnDisk": "{size} libres en disco",
    "account.usage.ofAudio": "{duration} de audio",
    "account.usage.perRecording": "{size} por grabación de media",
    "account.usage.used": "{unit} usados",
    "account.usage.usedOf": "{unit} usados de {total}",
    "account.usage.recordingOne": "grabación",
    "account.usage.recordings": "grabaciones",
    "account.usage.meterLabel": "{used} de {total} usados",

    // Storage › Breakdown bar
    "account.breakdown.title": "Desglose del almacenamiento",
    "account.breakdown.top": "Top {count} =",
    "account.breakdown.of": "de {total}",
    "account.breakdown.ariaLabel":
        "Las {count} grabaciones más grandes ocupan el {pct} por ciento del almacenamiento",
    "account.breakdown.everythingElse": "Todo lo demás: {size}",

    // Storage › Largest recordings
    "account.largest.title": "Grabaciones más grandes",
    "account.largest.desc": "Abre una para escucharla antes de eliminarla",

    // Export & backup
    "account.export.title": "Descargar",
    "account.export.desc":
        "Transcripciones y resúmenes al momento, o todo incluido el audio original",
    "account.export.formatLabel": "Formato para exportaciones de texto",
    "account.export.formatDesc": "Lo usa Exportar texto",
    "account.export.formatJson": "Formato de datos estructurados",
    "account.export.formatTxt": "Formato de texto sin formato",
    "account.export.formatSrt": "Formato de subtítulos",
    "account.export.formatVtt": "Formato de subtítulos WebVTT",
    "account.export.textLabel": "Exportar texto",
    "account.export.textDesc":
        "Descarga ahora todas las transcripciones y resúmenes",
    "account.export.exporting": "Exportando…",
    "account.export.completed": "Exportación completada",
    "account.export.failed": "No se pudieron exportar las grabaciones",
    "account.export.backupLabel": "Copia de seguridad completa",
    "account.export.backupDesc":
        "Un zip con tu audio, transcripciones y resúmenes. Las bibliotecas grandes tardan unos minutos en crearse en segundo plano y recibirás un correo cuando esté lista. Una copia permanece disponible durante 7 días; una copia más reciente con todo tu audio sustituye a la anterior",
    "account.export.backupBuilding": "Creando archivo…",
    "account.export.backupCreate": "Crear copia de seguridad completa",
    "account.export.backupReady": "Copia de seguridad lista",
    "account.export.backupCountOne": ", {count} grabación",
    "account.export.backupCount": ", {count} grabaciones",
    "account.export.download": "Descargar",
    "account.export.buildingYourArchive": "Creando tu archivo",
    "account.export.queued": " (en cola)",
    "account.export.backupReadyToast":
        "Copia de seguridad lista para descargar",
    "account.export.backupFailedToast":
        "No se pudo crear la copia de seguridad",
    "account.export.backupStarted":
        "Copia de seguridad iniciada: puede tardar unos minutos en bibliotecas grandes",
    "account.export.backupStartFailed":
        "No se pudo iniciar la copia de seguridad",
    "account.export.backupFailedStatus":
        "No se pudo crear la copia de seguridad. Inténtalo de nuevo o contacta con soporte si sigue fallando.",
    "account.export.backupExpired":
        "Esa copia de seguridad ha caducado. Crea una nueva para volver a descargarla.",

    // Notifications
    "account.notifications.title": "Notificaciones",
    "account.notifications.desc":
        "Cómo te avisa Riffado de nuevas grabaciones y sincronizaciones",
    "account.notifications.browser": "Notificaciones del navegador",
    "account.notifications.browserDesc":
        "Para nuevas grabaciones y eventos de sincronización",
    "account.notifications.email": "Notificaciones por correo",
    "account.notifications.emailDesc": "Un correo por cada grabación nueva",
    "account.notifications.address": "Dirección de correo",
    "account.notifications.addressAccount":
        "El correo de tu cuenta. Puedes usar otra dirección",
    "account.notifications.addressWhere": "Adónde van las notificaciones",
    "account.notifications.sendTest": "Enviar correo de prueba",
    "account.notifications.enterEmailFirst":
        "Introduce primero una dirección de correo",
    "account.notifications.testSent":
        "Correo de prueba enviado correctamente a {email}",
    "account.notifications.testFailed": "No se pudo enviar el correo de prueba",
    "account.notifications.testFailedRetry":
        "No se pudo enviar el correo de prueba. Inténtalo de nuevo.",
    "account.notifications.bark": "Notificaciones push de Bark",
    "account.notifications.barkDesc":
        "Una notificación push mediante la app Bark por cada grabación nueva",
    "account.notifications.barkUrl": "URL de push de Bark",
    "account.notifications.barkUrlDesc":
        "Copia la URL de push completa desde la app Bark",
    "account.notifications.sound": "Sonido de notificación",
    "account.notifications.soundDesc":
        "Un sonido breve para errores y nuevas grabaciones",
    "account.notifications.updates": "Novedades del producto",
    "account.notifications.updatesDesc":
        "Correos ocasionales sobre nuevas funciones y versiones",

    // Playback
    "account.playback.title": "Reproducción",
    "account.playback.desc":
        "Se aplica a cada grabación cuando se abre en el reproductor",
    "account.playback.speed": "Velocidad",
    "account.playback.volume": "Volumen",
    "account.playback.next": "Reproducir la siguiente grabación",
    "account.playback.nextDesc":
        "Inicia la siguiente cuando termine la grabación actual",
    "account.playback.scrubber": "Barra de reproducción",
    "account.playback.scrubberDesc":
        "La forma de onda decodifica el audio en el navegador en la primera escucha. La barra de progreso se salta ese paso",
    "account.playback.waveform": "Forma de onda",
    "account.playback.progressBar": "Barra de progreso",
    "account.playback.shortcutsDesc": "Cuando el reproductor tiene el foco",
    "account.playback.keySpace": "Espacio",
    "account.playback.shortcutPlayPause": "Reproducir / pausar",
    "account.playback.shortcutBack": "Retroceder 10 segundos",
    "account.playback.shortcutForward": "Avanzar 10 segundos",
    "account.playback.shortcutVolumeUp": "Subir el volumen",
    "account.playback.shortcutVolumeDown": "Bajar el volumen",

    // Sync (Recorders)
    "account.sync.title": "Sincronización",
    "account.sync.optionsHidden":
        "Las opciones de sincronización aparecen cuando Plaud está conectado",
    "account.sync.auto": "Sincronizar automáticamente",
    "account.sync.autoDesc":
        "Comprueba tu cuenta de Plaud en busca de grabaciones nuevas",
    "account.sync.every": "Cada",
    "account.sync.everyDesc": "Con qué frecuencia comprueba Riffado",
    "account.sync.interval1Min": "1 minuto",
    "account.sync.interval2Min": "2 minutos",
    "account.sync.interval5Min": "5 minutos",
    "account.sync.interval10Min": "10 minutos",
    "account.sync.interval15Min": "15 minutos",
    "account.sync.interval30Min": "30 minutos",
    "account.sync.interval1Hour": "1 hora",
    "account.sync.intervalCustom": "Personalizado",
    "account.sync.onMount": "Sincronizar al abrir Riffado",
    "account.sync.onMountDesc": "Se pone al día en cuanto abres la app",
    "account.sync.onReturn": "Sincronizar cuando vuelvas",
    "account.sync.onReturnDesc":
        "Vuelve a comprobar cuando regreses a esta pestaña",
    "account.sync.notifications": "Notificaciones de sincronización",
    "account.sync.notificationsDesc":
        "Un mensaje cuando termina una sincronización",

    // Recorders › Sources (Plaud account card)
    "account.plaud.title": "Fuentes",
    "account.plaud.desc": "Las grabaciones nuevas llegan a Riffado desde aquí",
    "account.plaud.loading": "Cargando la conexión con Plaud",
    "account.plaud.cardTitle": "Cuenta de Plaud",
    "account.plaud.loadFailed": "No se pudo cargar la conexión",
    "account.plaud.disconnectFailed": "No se pudo desconectar",
    "account.plaud.currentAccount": "la cuenta de Plaud actual",
    "account.plaud.disconnectTitle": "¿Desconectar la cuenta de Plaud?",
    "account.plaud.disconnectFrom": "Riffado deja de sincronizar desde",
    "account.plaud.disconnectKeeps":
        "Las grabaciones que ya tienes se quedan aquí.",
    "account.plaud.disconnect": "Desconectar",
    "account.plaud.disconnecting": "Desconectando…",
    "account.plaud.disconnected": "Cuenta de Plaud desconectada",
    "account.plaud.switchTitle": "¿Cambiar de cuenta de Plaud?",
    "account.plaud.switchUnlinks": "Riffado desvincula",
    "account.plaud.switchSo":
        "para que puedas iniciar sesión en otra cuenta de Plaud. Las grabaciones que ya tienes se quedan aquí; las nuevas vendrán de la cuenta nueva.",
    "account.plaud.switch": "Cambiar de cuenta",
    "account.plaud.unlinking": "Desvinculando…",
    "account.plaud.unlinkFailed": "No se pudo desvincular la cuenta actual",
    "account.plaud.statusReconnect":
        "Plaud dejó de aceptar este inicio de sesión, así que la sincronización está en pausa. Reconecta para continuar. Tus grabaciones siguen en su sitio.",
    "account.plaud.statusEndingSoon":
        "Tu conexión con Plaud termina el {date}. Reconecta para seguir sincronizando.",
    "account.plaud.statusConnectedUntil":
        "Conectado hasta el {date}. Después tendrás que iniciar sesión de nuevo.",
    "account.plaud.statusConnected": "Conectado",
    "account.plaud.reconnect": "Reconectar",
    "account.plaud.signedInAs": "Sesión iniciada como",
    "account.plaud.notKnown": "Desconocido",
    "account.plaud.server": "Servidor de Plaud",
    "account.plaud.lastSync": "Última sincronización",
    "account.plaud.notConnected":
        "Sin conectar. Inicia sesión para empezar a sincronizar grabaciones",
    "account.plaud.signIn": "Iniciar sesión con Plaud",
    "account.plaud.otherWays": "Otras formas de conectar",

    // Recorders › List
    "account.recorders.desc": "Encontradas en tu cuenta de Plaud",

    // Developer tools
    "account.dev.title": "Conexión con Plaud",
    "account.dev.desc":
        "Comprueba el token de acceso guardado contra la base de API guardada e informa de los recuentos",
    "account.dev.probe": "Comprobar",
    "account.dev.notProbed": "Aún sin comprobar",
    "account.dev.noConnection":
        "Este usuario no tiene ninguna conexión guardada.",
    "account.dev.reachableToast": "Plaud accesible ({ms}ms)",
    "account.dev.unreachableToast": "Plaud inaccesible: {reason}",
    "account.dev.noneStored": "No hay ninguna conexión de Plaud guardada",
    "account.dev.requestFailed": "La solicitud falló",
    "account.dev.reachableIn": "Accesible en {ms}ms",
    "account.dev.unreachable": "Inaccesible: {reason}",
    "account.dev.unknown": "desconocido",
    "account.dev.fieldServer": "servidor",
    "account.dev.fieldEmail": "correo",
    "account.dev.fieldDevices": "dispositivos",
    "account.dev.fieldRecordingsActive": "grabaciones (activas)",
    "account.dev.fieldRecordingsTrash": "grabaciones (papelera)",
};
