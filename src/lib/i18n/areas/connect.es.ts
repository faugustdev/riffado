import type { EN_CONNECT } from "./connect.en";

export const ES_CONNECT: Record<keyof typeof EN_CONNECT, string> = {
    // Connect Plaud dialog: main view
    "connect.dialog.title": "Conecta tu cuenta de Plaud",
    "connect.dialog.description":
        "Las grabaciones nuevas se sincronizan aquí desde tu cuenta de Plaud",
    "connect.dialog.reconnectTitle": "Inicia sesión en Plaud de nuevo",
    "connect.dialog.reconnectFallback":
        "Usa la misma cuenta de Plaud que antes",
    "connect.dialog.switchTitle": "Inicia sesión con otra cuenta de Plaud",
    "connect.dialog.switchDescription":
        "Tus grabaciones se quedan. Las nuevas vienen de esta cuenta",
    "connect.dialog.back": "Volver a todas las formas de conectar",
    "connect.dialog.otherWays": "Otras formas de conectar",
    "connect.dialog.addConnector": "Añadir Riffado Connector",
    "connect.dialog.continueWithPlaud": "Continuar con Plaud",
    "connect.dialog.waiting": "Esperando el inicio de sesión en plaud.ai…",
    "connect.dialog.connectorNotAnswering":
        "Riffado Connector no responde. Recarga esta página e inténtalo de nuevo",
    "connect.dialog.connectFailed": "No se pudo conectar Plaud",

    // Connect steps
    "connect.steps.connectorAdded": "Riffado Connector añadido",
    "connect.steps.signInAsUsual": "Inicia sesión en Plaud como sueles hacer",
    "connect.steps.signInAsUsualDescription":
        "Google, Apple o correo. Riffado nunca ve tu contraseña",
    "connect.steps.comeBack": "Vuelve aquí con la sesión iniciada",
    "connect.steps.addConnector": "Añade Riffado Connector a tu navegador",
    "connect.steps.addConnectorDescription":
        "Una pequeña extensión para Chrome. Pasa tu inicio de sesión de Plaud a Riffado",
    "connect.steps.comeBackDescription":
        "Tus grabaciones empiezan a sincronizarse de inmediato",
    "connect.steps.inProgress": "En progreso: ",
    "connect.steps.done": "Hecho: ",

    // Notes under the main button
    "connect.connector.durationNote":
        "Hasta 30 días con Connector 0.2.4 o posterior; las versiones anteriores, alrededor de un día",
    "connect.note.staysConnected":
        "Mantiene la conexión hasta 30 días. Después te pediremos que inicies sesión de nuevo",
    "connect.note.addedIt": "¿Ya lo tienes?",
    "connect.note.reload": "Recargar esta página",
    "connect.note.soRiffadoCanFindIt": "para que Riffado lo encuentre",
    "connect.note.finishSignIn":
        "Termina de iniciar sesión en la pestaña de plaud.ai. Este cuadro se actualiza solo",
    "connect.note.opensNewTab": "Abre plaud.ai en una pestaña nueva",

    // Reconnect context line
    "connect.reconnect.signedOut":
        "Plaud cerró la sesión que usaba Riffado. Inicia sesión con la misma cuenta y la sincronización continúa donde se quedó.",
    "connect.reconnect.endingSoon":
        "Tu conexión con Plaud termina el {endsOn}. Inicia sesión con la misma cuenta para seguir sincronizando.",
    "connect.reconnect.renew":
        "Inicia sesión con la misma cuenta para renovar la conexión. La sincronización sigue como antes.",

    // Error notice
    "connect.error.report": "Informar de esto",

    // Email code view
    "connect.email.title": "Código por correo",
    "connect.email.subtitle":
        "Plaud te envía un código por correo. Funciona sin la extensión",
    "connect.email.emailLabel": "Correo de Plaud",
    "connect.email.emailHint":
        "El correo con el que inicias sesión en plaud.ai. Plaud envía el código",
    "connect.email.emailRequired": "Introduce el correo que usas en Plaud",
    "connect.email.wait": "Espera {secs}s antes de enviar otro código",
    "connect.email.sendFailed": "No se pudo enviar el código",
    "connect.email.verifyFailed": "No se pudo verificar el código",
    "connect.email.newCodeSent": "Nuevo código enviado",
    "connect.email.codeRequired": "Introduce el código del correo",
    "connect.email.ssoWarning":
        "¿Te registraste en Plaud con Google o Apple? El código por correo podría iniciar sesión en una cuenta de Plaud distinta y vacía.",
    "connect.email.useSignInInstead": "Usa mejor Iniciar sesión con Plaud",
    "connect.email.sending": "Enviando código…",
    "connect.email.send": "Enviar código",
    "connect.email.codeLabel": "Código de verificación",
    "connect.email.sentTo": "Enviado a",
    "connect.email.checking": "Comprobando código…",
    "connect.email.connect": "Conectar cuenta",
    "connect.email.useDifferentEmail": "Usar otro correo",
    "connect.email.sendNew": "Enviar un código nuevo",

    // Paste a token view
    "connect.token.title": "Pegar un token",
    "connect.token.subtitle":
        "Para servidores o navegadores donde la extensión no puede ejecutarse",
    "connect.token.chinaNotice":
        "Riffado Connector no cubre las cuentas de China (plaud.cn), así que pega un token de {webHost}.",
    "connect.token.longerTitle":
        "Iniciar sesión con Plaud o el código por correo dura más",
    "connect.token.longerBody":
        "Un token copiado de la aplicación web de Plaud dura alrededor de un día. Iniciar sesión con Plaud dura hasta 30 días con Connector 0.2.4 o posterior, y alrededor de un día con versiones anteriores. El código por correo dura 30 días, pero solo para cuentas de Plaud que inicien sesión con correo y contraseña.",
    "connect.token.useSignIn": "Iniciar sesión con Plaud",
    "connect.token.or": "o",
    "connect.token.useEmailCode": "usar el código por correo",
    "connect.token.tokenRequired": "Pega primero tu token de acceso de Plaud",
    "connect.token.customUrlRequired":
        "Introduce tu URL de API personalizada de Plaud",
    "connect.token.connectFailed": "No se pudo conectar con este token",
    "connect.token.regionLabel": "Región de Plaud",
    "connect.token.regionHintBefore": "Búscala en el host de cualquier",
    "connect.token.regionHintAfter":
        "petición en la pestaña Red de tu navegador",
    "connect.token.customApiLabel": "URL de API personalizada",
    "connect.token.accessTokenLabel": "Token de acceso",
    "connect.token.copyFromSession":
        "Cópialo de una sesión iniciada en {webHost}",
    "connect.token.copyFromSessionEncrypted":
        "Cópialo de una sesión iniciada en {webHost}. Los tokens se cifran antes de guardarse",
    "connect.token.checking": "Comprobando token…",
    "connect.token.connect": "Conectar con token",

    // How do I get my token?
    "connect.guide.title": "¿Cómo consigo mi token?",
    "connect.guide.open": "Abre",
    "connect.guide.signIn": "e inicia sesión (Google, Apple o correo).",
    "connect.guide.devtools": "Abre DevTools (F12), luego",
    "connect.guide.application": "Aplicación",
    "connect.guide.cookies": "Cookies",
    "connect.guide.copyValueOf": "Copia el valor de",
    "connect.guide.startsWith": "(empieza por",
    "connect.guide.andPaste":
        ") y pégalo arriba. Elige la región que corresponda al",
    "connect.guide.hostInNetworkTab": "host en la pestaña Red.",
    "connect.guide.chinaUnverified":
        "Estos pasos corresponden a web.plaud.ai. No se han verificado para cuentas de China, así que el nombre de la cookie y la duración del token pueden diferir en {webHost}.",
    "connect.guide.lasts24h":
        "Este token dura 24 horas. Después, la sincronización se detiene hasta que vuelvas a conectar.",
    "connect.guide.dontCopy": "No copies la cabecera Authorization de una",
    "connect.guide.request":
        "petición. Es un token de espacio de trabajo que Riffado no puede usar.",
    "connect.guide.why": "¿Por qué? #65",

    // Auth forms, shared
    "connect.auth.signIn": "Iniciar sesión",
    "connect.auth.nameLabel": "Nombre",
    "connect.auth.emailLabel": "Correo",
    "connect.auth.passwordLabel": "Contraseña",
    "connect.auth.confirmPasswordLabel": "Confirmar contraseña",
    "connect.auth.emailRequired": "Introduce tu correo",
    "connect.auth.passwordRequired": "Introduce tu contraseña",
    "connect.auth.passwordHint": "Al menos {min} caracteres",
    "connect.auth.passwordTooShort":
        "Usa al menos {min} caracteres. Esta tiene {length}",
    "connect.auth.passwordTooLong": "Usa como máximo 128 caracteres",
    "connect.auth.passwordsDontMatch": "Estas contraseñas no coinciden",
    "connect.auth.invalidEmail":
        "Introduce una dirección de correo, como you@example.com",
    "connect.auth.emailNotVerified":
        "Confirma primero tu correo. Abre el enlace que te enviamos al crear tu cuenta",
    "connect.auth.signUpDisabled":
        "El registro está desactivado en este servidor",
    "connect.auth.rateLimited":
        "Demasiados intentos. Espera un minuto e inténtalo de nuevo",
    "connect.auth.network":
        "No se pudo contactar con el servidor. Comprueba tu conexión e inténtalo de nuevo",
    "connect.auth.sending": "Enviando…",
    "connect.auth.saving": "Guardando…",
    "connect.auth.checkYourEmail": "Revisa tu correo",
    "connect.auth.backToSignIn": "Volver a iniciar sesión",

    // Create account
    "connect.register.title": "Crea tu cuenta",
    "connect.register.nameRequired": "Introduce tu nombre",
    "connect.register.emailTaken": "Ya existe una cuenta con este correo.",
    "connect.register.signInInstead": "en su lugar",
    "connect.register.createFailed":
        "No se pudo crear tu cuenta. Inténtalo de nuevo",
    "connect.register.creating": "Creando cuenta…",
    "connect.register.create": "Crear cuenta",
    "connect.register.haveAccountPrompt": "¿Ya tienes una cuenta?",
    "connect.register.sentLinkTo": "Enviamos un enlace a",
    "connect.register.openWithin24h":
        ". Ábrelo dentro de 24 horas para terminar de crear tu cuenta.",
    "connect.register.resendFailed":
        "No se pudo enviar el correo. Inténtalo de nuevo en un minuto",
    "connect.register.emailSentAgain": "Correo enviado de nuevo",
    "connect.register.resendIn": "Reenviar correo en {seconds}s",
    "connect.register.resend": "Reenviar correo",
    "connect.register.checkSpam":
        "¿Nada después de unos minutos? Revisa tu carpeta de spam y reenvía",
    "connect.register.alreadyConfirmedPrompt": "¿Ya lo confirmaste?",

    // Sign in
    "connect.login.title": "Inicia sesión en Riffado",
    "connect.login.credentialsMismatch":
        "Ese correo y contraseña no coinciden. Inténtalo de nuevo o",
    "connect.login.resetYourPassword": "restablece tu contraseña",
    "connect.login.signInFailed":
        "No se pudo iniciar sesión. Inténtalo de nuevo",
    "connect.login.forgotPassword": "¿Olvidaste tu contraseña?",
    "connect.login.signingIn": "Iniciando sesión…",
    "connect.login.newHerePrompt": "¿Es tu primera vez?",
    "connect.login.createAccount": "Crear una cuenta",

    // Reset password
    "connect.reset.title": "Establece una contraseña nueva",
    "connect.reset.subtitle": "Elige una que no uses en ningún otro sitio",
    "connect.reset.newPasswordLabel": "Contraseña nueva",
    "connect.reset.saveFailed":
        "No se pudo guardar tu contraseña. Inténtalo de nuevo",
    "connect.reset.changedToast":
        "Contraseña cambiada. Inicia sesión con la nueva",
    "connect.reset.save": "Guardar contraseña",
    "connect.reset.otherDevicesNote":
        "Esto cierra tu sesión en tus otros dispositivos",
    "connect.reset.linkExpiredTitle": "Este enlace ha caducado",
    "connect.reset.linkIncompleteTitle":
        "Enlace de restablecimiento incompleto",
    "connect.reset.linkExpiredBody":
        "Los enlaces de restablecimiento funcionan una sola vez, durante 1 hora. Pide uno nuevo y usa el enlace del correo más reciente.",
    "connect.reset.linkIncompleteBody":
        "Abre el correo de restablecimiento más reciente o pide un enlace nuevo.",
    "connect.reset.sendNewLink": "Enviar un enlace nuevo",

    // Forgot password
    "connect.forgot.title": "Restablecer contraseña",
    "connect.forgot.subtitle":
        "Te enviaremos por correo un enlace para establecer una nueva",
    "connect.forgot.send": "Enviar enlace de restablecimiento",
    "connect.forgot.ifAccountFor": "Si hay una cuenta para",
    "connect.forgot.onItsWay":
        ", te llegará un enlace de restablecimiento. Funciona durante 1 hora.",
    "connect.forgot.noSmtpBody":
        "Este servidor no está configurado para enviar correos, así que no puede enviarte un enlace de restablecimiento. Pide a quien lo administra que restablezca tu contraseña.",
    "connect.forgot.operatorHeading": "Si tú administras este servidor",
    "connect.forgot.operatorBody":
        "Añade los datos SMTP de tu proveedor de correo al entorno del servidor y reinicia Riffado",

    // Sign out
    "connect.signOut.button": "Cerrar sesión",
    "connect.signOut.inProgress": "Cerrando sesión…",
    "connect.signOut.failed": "No se pudo cerrar sesión. Inténtalo de nuevo",

    // Connect success toast
    "connect.toast.connected": "Cuenta de Plaud conectada",

    // Plaud server names (settings card, reconnect dialog, email code region)
    "connect.server.unknown": "Desconocido",
    "connect.server.custom": "Servidor personalizado",
    "connect.server.phrase": "servidor {name}",
    "connect.server.regionApse1": "Asia Pacífico (Singapur)",
    "connect.server.regionCn": "China continental",
    "connect.server.regionGlobal": "Global",

    // Plaud region picker (paste a token)
    "connect.servers.global.label": "Global (api.plaud.ai)",
    "connect.servers.global.description":
        "Servidor global — el que usan la mayoría de las cuentas (api.plaud.ai)",
    "connect.servers.eu.label": "UE – Fráncfort (api-euc1.plaud.ai)",
    "connect.servers.eu.description":
        "Servidor de la UE — para cuentas europeas (api-euc1.plaud.ai)",
    "connect.servers.apse1.label":
        "Asia Pacífico – Singapur (api-apse1.plaud.ai)",
    "connect.servers.apse1.description":
        "Servidor de Asia Pacífico — para cuentas de APAC (api-apse1.plaud.ai)",
    "connect.servers.cn.label": "China continental (api.plaud.cn)",
    "connect.servers.cn.description":
        "Servidor de China continental — para cuentas registradas en web.plaud.cn / app.plaud.cn (api.plaud.cn)",
    "connect.servers.custom.label": "Personalizado",
    "connect.servers.custom.description":
        "Introduce la URL de un servidor de API de Plaud personalizado (p. ej., https://api-xxx.plaud.ai)",

    // Auth page frame
    "connect.auth.termsLead": "Al continuar aceptas los",
    "connect.auth.terms": "Términos",
    "connect.auth.termsAnd": "y la",
    "connect.auth.privacyPolicy": "Política de privacidad",
};
