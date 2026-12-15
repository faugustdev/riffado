export const EN_SETTINGS_BILLING = {
    // Hosted billing banner (trial / transition / grace / locked)
    "billing.banner.windowTrial": "trial",
    "billing.banner.windowTransition": "free Hosted Pro window",
    "billing.banner.daysLeftOne": "{count} day left in your {window}",
    "billing.banner.daysLeftOther": "{count} days left in your {window}",
    "billing.banner.running": "Your {window} is running",
    "billing.banner.bodyFounding":
        "Add a card and choose the monthly plan to lock in founding-member pricing.",
    "billing.banner.body":
        "Add a card and choose a plan to keep Hosted Pro after your {window}.",
    "billing.banner.addCard": "Add card",
    "billing.banner.seePlans": "See plans",
    "billing.banner.dismissTrial": "Dismiss trial banner",
    "billing.banner.dismissTransition": "Dismiss Hosted Pro transition banner",
    "billing.banner.trialEnded": "Your trial ended",
    "billing.banner.subscriptionEnded": "Your subscription ended",
    "billing.banner.transitionEnded": "Your free Hosted Pro window has ended",
    "billing.banner.graceBody":
        "Recordings still play and export. Sync and new transcriptions are paused, and the account is deleted on {date}.",
    "billing.banner.lockedBody":
        "Your account is read-only. Sync, upload and transcription are paused until you subscribe. You can still export your data.",
    "billing.banner.subscribe": "Subscribe",

    // Loading, load failure and billing not enabled
    "billing.load.loading": "Loading your plan",
    "billing.load.toastFailed": "Failed to load billing state",
    "billing.load.cardFailed": "Failed to load billing state.",
    "billing.disabled.title": "Billing isn't set up on this server",
    "billing.disabled.description":
        "Self-host instances run on the AGPL source with no paid plan. To enable hosted billing, the operator must set",
    "billing.disabled.and": " and",

    // Checkout, resume and portal toasts
    "billing.checkout.resumed": "Your subscription will continue",
    "billing.checkout.unexpected": "Unexpected checkout response",
    "billing.checkout.waiverRequired":
        "Please confirm the consumer-law waiver to continue.",
    "billing.checkout.businessRequired":
        "Enter your business name and EU VAT ID.",
    "billing.checkout.failed": "Checkout failed",
    "billing.checkout.resumeFailed": "Failed to resume subscription",
    "billing.checkout.portalFailed": "Failed to open the billing portal",

    // Delete-now confirmation
    "billing.deleteNow.title": "Delete your account now?",
    "billing.deleteNow.description":
        "Your subscription will end immediately without a prorated refund. All recordings, transcripts, and summaries will then be permanently removed. This cannot be undone. Export your data first if you want a copy.",
    "billing.deleteNow.confirm": "Delete everything",
    "billing.deleteNow.queued":
        "Deletion queued. Your account will be removed within 5 minutes.",

    // Cancel-subscription confirmation
    "billing.cancel.title": "Cancel your subscription?",
    "billing.cancel.descriptionWithDate":
        "You keep full access until {date}. After that your account becomes read-only. Your recordings and transcripts stay put, but sync, upload, and transcription pause until you resubscribe.",
    "billing.cancel.descriptionNoDate":
        "You keep full access until the end of your current paid period. After that your account becomes read-only. Your recordings and transcripts stay put, but sync, upload, and transcription pause until you resubscribe.",
    "billing.cancel.keep": "Keep subscription",
    "billing.cancel.pending": "Canceling…",
    "billing.cancel.success": "Subscription canceled",

    // Grace period card
    "billing.grace.trialEnded": "Your trial has ended",
    "billing.grace.subscriptionEnded": "Your subscription has ended",
    "billing.grace.description":
        "Your account will be permanently deleted on {date} (in {days} day(s)). Until then you can still play and export your recordings; syncing and new transcriptions are paused. Subscribe below to keep everything.",
    "billing.grace.export": "Export my data",
    "billing.grace.deleteNow": "Delete now",

    // Plan header: name, status and notes
    "billing.plan.selfHosted": "Self-hosted",
    "billing.plan.trial": "Free trial",
    "billing.plan.pro": "Riffado Pro",
    "billing.plan.free": "Free",
    "billing.plan.trialEndsOn":
        "Your trial ends on {date}. Add a card below to keep your recordings syncing.",
    "billing.plan.trialNote":
        "Add a card below to keep your recordings syncing after the trial.",
    "billing.plan.transitionNote":
        "You keep full access until {date}. Subscribe before then to avoid interruption.",
    "billing.plan.lapsedNote":
        "Your recordings and transcripts are safe, but syncing, uploads, and new transcriptions are paused until you subscribe.",
    "billing.plan.statusTrial": "Trial",
    "billing.plan.statusReadOnly": "Read-only",
    "billing.plan.statusPastDue": "Past due",
    "billing.plan.statusCanceling": "Canceling",
    "billing.plan.statusActive": "Active",
    "billing.plan.foundingMember": "· Founding member",
    "billing.plan.pastDue":
        "Your last payment didn't go through. Update your payment method to keep your subscription.",
    "billing.plan.portal": "Payment method & invoices",

    // Subscription line and management group
    "billing.subscription.endsOnDate": ", ends {date}",
    "billing.subscription.renewsOnDate": ", renews {date}",
    "billing.subscription.everyInterval": " every {interval}",
    "billing.subscription.title": "Subscription",
    "billing.subscription.endingSoon": "Ending soon",
    "billing.subscription.endingSoonDescription":
        "Ends on {date}. You keep full access until then. Resume any time before that date at no extra charge; your next payment simply continues as scheduled.",
    "billing.subscription.resume": "Resume subscription",
    "billing.subscription.cancel": "Cancel subscription",
    "billing.subscription.cancelDescription":
        "You keep full access until the end of the period you paid for",

    // Price display
    "billing.price.perMonth": "/month",
    "billing.price.perYear": "/year",
    "billing.price.monthly": "Pro monthly",
    "billing.price.annual": "Pro annual",

    // Usage readouts
    "billing.usage.title": "Usage",
    "billing.usage.mynah": "Transcription with Mynah",
    "billing.usage.mynahUsed": "min of {total} used",
    "billing.usage.ofUsed": "{used} of {total} used",
    "billing.usage.leftThisCycle": "{time} left this cycle",
    "billing.usage.resetsOn": "resets {date}",
    "billing.usage.storage": "Storage",
    "billing.usage.ofMax": " of {max}",
    "billing.usage.ofUnlimited": " of unlimited",
    "billing.usage.used": "used",
    "billing.usage.free": "{amount} free",

    // Upgrade / subscribe card
    "billing.upgrade.keepPro": "Keep Pro after your trial",
    "billing.upgrade.resubscribe": "Resubscribe to Pro",
    "billing.upgrade.upgrade": "Upgrade to Pro",
    "billing.upgrade.intervalAria": "Billing interval",
    "billing.upgrade.monthly": "Monthly",
    "billing.upgrade.annual": "Annual",
    "billing.upgrade.foundingOne":
        "{count} founding monthly spot left. Stripe confirms the exact charge before you subscribe.",
    "billing.upgrade.foundingOther":
        "{count} founding monthly spots left. Stripe confirms the exact charge before you subscribe.",
    "billing.upgrade.trialNote":
        "Add a card before your trial ends. Stripe confirms the exact charge before you subscribe.",
    "billing.upgrade.stripeNote":
        "Stripe confirms the exact charge before you subscribe.",
    "billing.upgrade.featureStorage": "50 GB storage",
    "billing.upgrade.featureMynah":
        "15 hours of Mynah transcription every 30 days",
    "billing.upgrade.featureDevices": "Unlimited devices, background sync",
    "billing.upgrade.business": "Buying as an EU business",
    "billing.upgrade.businessName": "Legal business name",
    "billing.upgrade.vatId": "EU VAT ID",
    "billing.upgrade.vatNote":
        "Stripe verifies the VAT ID before checkout. Eligible cross-border EU purchases use reverse charge.",
    "billing.upgrade.waiver":
        "Start Pro immediately after checkout. I understand the service begins right away and that the usual 14-day EU withdrawal right no longer applies once the paid plan starts.",
    "billing.upgrade.subscribe": "Subscribe via Stripe",

    // Delete account group
    "billing.deleteAccount.title": "Delete account",
    "billing.deleteAccount.label": "Delete your account and data",
    "billing.deleteAccount.description":
        "Export your data first. Deletion ends any active subscription right away without a prorated refund, then permanently removes your account and its data",
} as const;
