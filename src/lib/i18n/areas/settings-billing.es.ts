import type { EN_SETTINGS_BILLING } from "./settings-billing.en";

export const ES_SETTINGS_BILLING: Record<
    keyof typeof EN_SETTINGS_BILLING,
    string
> = {
    // Hosted billing banner (trial / transition / grace / locked)
    "billing.banner.windowTrial": "período de prueba",
    "billing.banner.windowTransition": "período gratuito de Hosted Pro",
    "billing.banner.daysLeftOne": "Queda {count} día de tu {window}",
    "billing.banner.daysLeftOther": "Quedan {count} días de tu {window}",
    "billing.banner.running": "Tu {window} está en curso",
    "billing.banner.bodyFounding":
        "Añade una tarjeta y elige el plan mensual para asegurar el precio de miembro fundador.",
    "billing.banner.body":
        "Añade una tarjeta y elige un plan para conservar Hosted Pro después de tu {window}.",
    "billing.banner.addCard": "Añadir tarjeta",
    "billing.banner.seePlans": "Ver planes",
    "billing.banner.dismissTrial": "Ocultar el aviso del período de prueba",
    "billing.banner.dismissTransition":
        "Ocultar el aviso del período de Hosted Pro",
    "billing.banner.trialEnded": "Tu período de prueba terminó",
    "billing.banner.subscriptionEnded": "Tu suscripción terminó",
    "billing.banner.transitionEnded":
        "Tu período gratuito de Hosted Pro ha terminado",
    "billing.banner.graceBody":
        "Las grabaciones se siguen reproduciendo y exportando. La sincronización y las nuevas transcripciones están en pausa, y la cuenta se eliminará el {date}.",
    "billing.banner.lockedBody":
        "Tu cuenta es de solo lectura. La sincronización, la subida y la transcripción están en pausa hasta que te suscribas. Todavía puedes exportar tus datos.",
    "billing.banner.subscribe": "Suscribirse",

    // Loading, load failure and billing not enabled
    "billing.load.loading": "Cargando tu plan",
    "billing.load.toastFailed":
        "No se pudo cargar la información de facturación",
    "billing.load.cardFailed":
        "No se pudo cargar la información de facturación.",
    "billing.disabled.title":
        "La facturación no está configurada en este servidor",
    "billing.disabled.description":
        "Las instancias autoalojadas funcionan con el código AGPL y no tienen plan de pago. Para activar la facturación alojada, el administrador del servidor debe configurar",
    "billing.disabled.and": " y",

    // Checkout, resume and portal toasts
    "billing.checkout.resumed": "Tu suscripción continuará",
    "billing.checkout.unexpected": "Respuesta inesperada al iniciar el pago",
    "billing.checkout.waiverRequired":
        "Confirma la renuncia al derecho de desistimiento para continuar.",
    "billing.checkout.businessRequired":
        "Introduce el nombre de tu empresa y tu ID de IVA de la UE.",
    "billing.checkout.failed": "No se pudo completar el pago",
    "billing.checkout.resumeFailed": "No se pudo reanudar la suscripción",
    "billing.checkout.portalFailed":
        "No se pudo abrir el portal de facturación",

    // Delete-now confirmation
    "billing.deleteNow.title": "¿Eliminar tu cuenta ahora?",
    "billing.deleteNow.description":
        "Tu suscripción terminará de inmediato, sin reembolso proporcional. Después se eliminarán permanentemente todas las grabaciones, transcripciones y resúmenes. Esto no se puede deshacer. Exporta tus datos primero si quieres una copia.",
    "billing.deleteNow.confirm": "Eliminar todo",
    "billing.deleteNow.queued":
        "Eliminación programada. Tu cuenta se eliminará en un plazo de 5 minutos.",

    // Cancel-subscription confirmation
    "billing.cancel.title": "¿Cancelar tu suscripción?",
    "billing.cancel.descriptionWithDate":
        "Conservas todo el acceso hasta el {date}. Después tu cuenta pasa a solo lectura. Tus grabaciones y transcripciones siguen donde están, pero la sincronización, la subida y la transcripción se pausan hasta que vuelvas a suscribirte.",
    "billing.cancel.descriptionNoDate":
        "Conservas todo el acceso hasta el final de tu período de pago actual. Después tu cuenta pasa a solo lectura. Tus grabaciones y transcripciones siguen donde están, pero la sincronización, la subida y la transcripción se pausan hasta que vuelvas a suscribirte.",
    "billing.cancel.keep": "Mantener suscripción",
    "billing.cancel.pending": "Cancelando…",
    "billing.cancel.success": "Suscripción cancelada",

    // Grace period card
    "billing.grace.trialEnded": "Tu período de prueba ha terminado",
    "billing.grace.subscriptionEnded": "Tu suscripción ha terminado",
    "billing.grace.description":
        "Tu cuenta se eliminará definitivamente el {date} (en {days} día(s)). Hasta entonces todavía puedes reproducir y exportar tus grabaciones; la sincronización y las nuevas transcripciones están en pausa. Suscríbete abajo para conservar todo.",
    "billing.grace.export": "Exportar mis datos",
    "billing.grace.deleteNow": "Eliminar ahora",

    // Plan header: name, status and notes
    "billing.plan.selfHosted": "Autoalojado",
    "billing.plan.trial": "Prueba gratuita",
    "billing.plan.pro": "Riffado Pro",
    "billing.plan.free": "Gratis",
    "billing.plan.trialEndsOn":
        "Tu período de prueba termina el {date}. Añade una tarjeta abajo para seguir sincronizando tus grabaciones.",
    "billing.plan.trialNote":
        "Añade una tarjeta abajo para seguir sincronizando tus grabaciones cuando termine la prueba.",
    "billing.plan.transitionNote":
        "Conservas todo el acceso hasta el {date}. Suscríbete antes de esa fecha para evitar interrupciones.",
    "billing.plan.lapsedNote":
        "Tus grabaciones y transcripciones están a salvo, pero la sincronización, las subidas y las nuevas transcripciones están en pausa hasta que te suscribas.",
    "billing.plan.statusTrial": "Prueba",
    "billing.plan.statusReadOnly": "Solo lectura",
    "billing.plan.statusPastDue": "Pago pendiente",
    "billing.plan.statusCanceling": "Cancelando",
    "billing.plan.statusActive": "Activo",
    "billing.plan.foundingMember": "· Miembro fundador",
    "billing.plan.pastDue":
        "Tu último pago no se procesó. Actualiza tu método de pago para mantener tu suscripción.",
    "billing.plan.portal": "Método de pago y facturas",

    // Subscription line and management group
    "billing.subscription.endsOnDate": ", termina el {date}",
    "billing.subscription.renewsOnDate": ", se renueva el {date}",
    "billing.subscription.everyInterval": " cada {interval}",
    "billing.subscription.title": "Suscripción",
    "billing.subscription.endingSoon": "Termina pronto",
    "billing.subscription.endingSoonDescription":
        "Termina el {date}. Conservas todo el acceso hasta entonces. Reanuda en cualquier momento antes de esa fecha sin coste adicional; tu próximo pago sigue según lo programado.",
    "billing.subscription.resume": "Reanudar suscripción",
    "billing.subscription.cancel": "Cancelar suscripción",
    "billing.subscription.cancelDescription":
        "Conservas todo el acceso hasta el final del período que pagaste",

    // Price display
    "billing.price.perMonth": "/mes",
    "billing.price.perYear": "/año",
    "billing.price.monthly": "Pro mensual",
    "billing.price.annual": "Pro anual",

    // Usage readouts
    "billing.usage.title": "Uso",
    "billing.usage.mynah": "Transcripción con Mynah",
    "billing.usage.mynahUsed": "min de {total} usados",
    "billing.usage.ofUsed": "{used} de {total} usados",
    "billing.usage.leftThisCycle": "{time} restantes en este ciclo",
    "billing.usage.resetsOn": "se renueva el {date}",
    "billing.usage.storage": "Almacenamiento",
    "billing.usage.ofMax": " de {max}",
    "billing.usage.ofUnlimited": " sin límite",
    "billing.usage.used": "usados",
    "billing.usage.free": "{amount} libres",

    // Upgrade / subscribe card
    "billing.upgrade.keepPro": "Conserva Pro después de la prueba",
    "billing.upgrade.resubscribe": "Vuelve a suscribirte a Pro",
    "billing.upgrade.upgrade": "Pasa a Pro",
    "billing.upgrade.intervalAria": "Período de facturación",
    "billing.upgrade.monthly": "Mensual",
    "billing.upgrade.annual": "Anual",
    "billing.upgrade.foundingOne":
        "Queda {count} plaza mensual de miembro fundador. Stripe confirma el importe exacto antes de suscribirte.",
    "billing.upgrade.foundingOther":
        "Quedan {count} plazas mensuales de miembro fundador. Stripe confirma el importe exacto antes de suscribirte.",
    "billing.upgrade.trialNote":
        "Añade una tarjeta antes de que termine tu prueba. Stripe confirma el importe exacto antes de suscribirte.",
    "billing.upgrade.stripeNote":
        "Stripe confirma el importe exacto antes de suscribirte.",
    "billing.upgrade.featureStorage": "50 GB de almacenamiento",
    "billing.upgrade.featureMynah":
        "15 horas de transcripción con Mynah cada 30 días",
    "billing.upgrade.featureDevices":
        "Dispositivos ilimitados, sincronización en segundo plano",
    "billing.upgrade.business": "Compras como empresa de la UE",
    "billing.upgrade.businessName": "Nombre legal de la empresa",
    "billing.upgrade.vatId": "ID de IVA de la UE",
    "billing.upgrade.vatNote":
        "Stripe verifica el ID de IVA antes del pago. Las compras elegibles entre países de la UE se acogen a la inversión del sujeto pasivo.",
    "billing.upgrade.waiver":
        "Activa Pro inmediatamente después del pago. Entiendo que el servicio comienza de inmediato y que el derecho habitual de desistimiento de 14 días de la UE deja de aplicar en cuanto empieza el plan de pago.",
    "billing.upgrade.subscribe": "Suscribirse con Stripe",

    // Delete account group
    "billing.deleteAccount.title": "Eliminar cuenta",
    "billing.deleteAccount.label": "Eliminar tu cuenta y tus datos",
    "billing.deleteAccount.description":
        "Exporta tus datos primero. La eliminación termina de inmediato cualquier suscripción activa sin reembolso proporcional y después borra permanentemente tu cuenta y sus datos",
};
