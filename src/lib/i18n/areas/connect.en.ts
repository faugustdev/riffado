export const EN_CONNECT = {
    // Connect Plaud dialog: main view
    "connect.dialog.title": "Connect your Plaud account",
    "connect.dialog.description":
        "New recordings sync here from your Plaud account",
    "connect.dialog.reconnectTitle": "Sign in to Plaud again",
    "connect.dialog.reconnectFallback": "Use the same Plaud account as before",
    "connect.dialog.switchTitle": "Sign in to another Plaud account",
    "connect.dialog.switchDescription":
        "Your recordings stay. New ones come from this account",
    "connect.dialog.back": "Back to all ways to connect",
    "connect.dialog.otherWays": "Other ways to connect",
    "connect.dialog.addConnector": "Add Riffado Connector",
    "connect.dialog.continueWithPlaud": "Continue with Plaud",
    "connect.dialog.waiting": "Waiting for plaud.ai sign-in…",
    "connect.dialog.connectorNotAnswering":
        "Riffado Connector isn't answering. Reload this page and try again",
    "connect.dialog.connectFailed": "Couldn't connect Plaud",

    // Connect steps
    "connect.steps.connectorAdded": "Riffado Connector added",
    "connect.steps.signInAsUsual": "Sign in to Plaud as you usually do",
    "connect.steps.signInAsUsualDescription":
        "Google, Apple or email. Riffado never sees your password",
    "connect.steps.comeBack": "Come back here, connected",
    "connect.steps.addConnector": "Add Riffado Connector to your browser",
    "connect.steps.addConnectorDescription":
        "A small extension for Chrome. It passes your Plaud sign-in to Riffado",
    "connect.steps.comeBackDescription":
        "Your recordings start syncing right away",
    "connect.steps.inProgress": "In progress: ",
    "connect.steps.done": "Done: ",

    // Notes under the main button
    "connect.connector.durationNote":
        "Up to 30 days with Connector 0.2.4 or newer; older versions about a day",
    "connect.note.staysConnected":
        "Stays connected for up to 30 days. We'll ask you to sign in again after that",
    "connect.note.addedIt": "Added it?",
    "connect.note.reload": "Reload this page",
    "connect.note.soRiffadoCanFindIt": "so Riffado can find it",
    "connect.note.finishSignIn":
        "Finish signing in on the plaud.ai tab. This dialog updates by itself",
    "connect.note.opensNewTab": "Opens plaud.ai in a new tab",

    // Reconnect context line
    "connect.reconnect.signedOut":
        "Plaud ended the session Riffado was using. Sign in with the same account and syncing picks up where it stopped.",
    "connect.reconnect.endingSoon":
        "Your Plaud connection ends on {endsOn}. Sign in with the same account to keep syncing.",
    "connect.reconnect.renew":
        "Sign in with the same account to renew the connection. Syncing carries on as before.",

    // Error notice
    "connect.error.report": "Report this",

    // Email code view
    "connect.email.title": "Email code",
    "connect.email.subtitle":
        "Plaud emails you a code. Works without the extension",
    "connect.email.emailLabel": "Plaud email",
    "connect.email.emailHint":
        "The email you sign in to plaud.ai with. Plaud sends the code",
    "connect.email.emailRequired": "Enter the email you use for Plaud",
    "connect.email.wait": "Wait {secs}s before sending another code",
    "connect.email.sendFailed": "Couldn't send the code",
    "connect.email.verifyFailed": "Couldn't verify the code",
    "connect.email.newCodeSent": "New code sent",
    "connect.email.codeRequired": "Enter the code from the email",
    "connect.email.ssoWarning":
        "Signed up to Plaud with Google or Apple? The email code may sign you in to a different, empty Plaud account.",
    "connect.email.useSignInInstead": "Use Sign in with Plaud instead",
    "connect.email.sending": "Sending code…",
    "connect.email.send": "Send code",
    "connect.email.codeLabel": "Verification code",
    "connect.email.sentTo": "Sent to",
    "connect.email.checking": "Checking code…",
    "connect.email.connect": "Connect account",
    "connect.email.useDifferentEmail": "Use a different email",
    "connect.email.sendNew": "Send a new code",

    // Paste a token view
    "connect.token.title": "Paste a token",
    "connect.token.subtitle":
        "For servers or browsers where the extension can't run",
    "connect.token.chinaNotice":
        "The Riffado Connector doesn't cover China (plaud.cn) accounts, so paste a token from {webHost}.",
    "connect.token.longerTitle":
        "Sign in with Plaud or the email code lasts longer",
    "connect.token.longerBody":
        "A token copied from the Plaud web app lasts about a day. Sign in with Plaud lasts up to 30 days with Connector 0.2.4 or newer, about a day with older versions. The email code lasts 30 days, but only for Plaud accounts that sign in with email and password.",
    "connect.token.useSignIn": "Sign in with Plaud",
    "connect.token.or": "or",
    "connect.token.useEmailCode": "use the email code",
    "connect.token.tokenRequired": "Paste your Plaud access token first",
    "connect.token.customUrlRequired": "Enter your custom Plaud API URL",
    "connect.token.connectFailed": "Couldn't connect with this token",
    "connect.token.regionLabel": "Plaud region",
    "connect.token.regionHintBefore": "Find it in the host of any",
    "connect.token.regionHintAfter": "request in your browser's Network tab",
    "connect.token.customApiLabel": "Custom API URL",
    "connect.token.accessTokenLabel": "Access token",
    "connect.token.copyFromSession":
        "Copy it from a signed-in {webHost} session",
    "connect.token.copyFromSessionEncrypted":
        "Copy it from a signed-in {webHost} session. Tokens are encrypted before they're stored",
    "connect.token.checking": "Checking token…",
    "connect.token.connect": "Connect with token",

    // How do I get my token?
    "connect.guide.title": "How do I get my token?",
    "connect.guide.open": "Open",
    "connect.guide.signIn": "and sign in (Google, Apple or email).",
    "connect.guide.devtools": "Open DevTools (F12), then",
    "connect.guide.application": "Application",
    "connect.guide.cookies": "Cookies",
    "connect.guide.copyValueOf": "Copy the value of",
    "connect.guide.startsWith": "(it starts with",
    "connect.guide.andPaste":
        ") and paste it above. Pick the region matching the",
    "connect.guide.hostInNetworkTab": "host in the Network tab.",
    "connect.guide.chinaUnverified":
        "These steps match web.plaud.ai. They haven't been verified for China accounts, so the cookie name and how long the token lasts may differ on {webHost}.",
    "connect.guide.lasts24h":
        "This token lasts 24 hours. After that, syncing stops until you reconnect.",
    "connect.guide.dontCopy": "Don't copy the Authorization header from a",
    "connect.guide.request":
        "request. That's a workspace token Riffado can't use.",
    "connect.guide.why": "Why? #65",

    // Auth forms, shared
    "connect.auth.signIn": "Sign in",
    "connect.auth.nameLabel": "Name",
    "connect.auth.emailLabel": "Email",
    "connect.auth.passwordLabel": "Password",
    "connect.auth.confirmPasswordLabel": "Confirm password",
    "connect.auth.emailRequired": "Enter your email",
    "connect.auth.passwordRequired": "Enter your password",
    "connect.auth.passwordHint": "At least {min} characters",
    "connect.auth.passwordTooShort":
        "Use at least {min} characters. This one has {length}",
    "connect.auth.passwordTooLong": "Use at most 128 characters",
    "connect.auth.passwordsDontMatch": "These passwords don't match",
    "connect.auth.invalidEmail": "Enter an email address, like you@example.com",
    "connect.auth.emailNotVerified":
        "Confirm your email first. Open the link we sent when you created your account",
    "connect.auth.signUpDisabled": "Sign-ups are turned off on this server",
    "connect.auth.rateLimited":
        "Too many attempts. Wait a minute, then try again",
    "connect.auth.network":
        "Couldn't reach the server. Check your connection and try again",
    "connect.auth.sending": "Sending…",
    "connect.auth.saving": "Saving…",
    "connect.auth.checkYourEmail": "Check your email",
    "connect.auth.backToSignIn": "Back to sign in",

    // Create account
    "connect.register.title": "Create your account",
    "connect.register.nameRequired": "Enter your name",
    "connect.register.emailTaken":
        "There's already an account with this email.",
    "connect.register.signInInstead": "instead",
    "connect.register.createFailed": "Couldn't create your account. Try again",
    "connect.register.creating": "Creating account…",
    "connect.register.create": "Create account",
    "connect.register.haveAccountPrompt": "Already have an account?",
    "connect.register.sentLinkTo": "We sent a link to",
    "connect.register.openWithin24h":
        ". Open it within 24 hours to finish creating your account.",
    "connect.register.resendFailed":
        "Couldn't send the email. Try again in a minute",
    "connect.register.emailSentAgain": "Email sent again",
    "connect.register.resendIn": "Resend email in {seconds}s",
    "connect.register.resend": "Resend email",
    "connect.register.checkSpam":
        "Nothing after a few minutes? Check your spam folder, then resend",
    "connect.register.alreadyConfirmedPrompt": "Already confirmed?",

    // Sign in
    "connect.login.title": "Sign in to Riffado",
    "connect.login.credentialsMismatch":
        "That email and password don't match. Try again or",
    "connect.login.resetYourPassword": "reset your password",
    "connect.login.signInFailed": "Couldn't sign in. Try again",
    "connect.login.forgotPassword": "Forgot password?",
    "connect.login.signingIn": "Signing in…",
    "connect.login.newHerePrompt": "New here?",
    "connect.login.createAccount": "Create an account",

    // Reset password
    "connect.reset.title": "Set a new password",
    "connect.reset.subtitle": "Pick one you don't use anywhere else",
    "connect.reset.newPasswordLabel": "New password",
    "connect.reset.saveFailed": "Couldn't save your password. Try again",
    "connect.reset.changedToast": "Password changed. Sign in with your new one",
    "connect.reset.save": "Save password",
    "connect.reset.otherDevicesNote":
        "This signs you out on your other devices",
    "connect.reset.linkExpiredTitle": "This link has expired",
    "connect.reset.linkIncompleteTitle": "Reset link incomplete",
    "connect.reset.linkExpiredBody":
        "Reset links work once, for 1 hour. Ask for a new one, then use the link in the newest email.",
    "connect.reset.linkIncompleteBody":
        "Open the newest reset email, or ask for a new link.",
    "connect.reset.sendNewLink": "Send a new link",

    // Forgot password
    "connect.forgot.title": "Reset password",
    "connect.forgot.subtitle": "We'll email you a link to set a new one",
    "connect.forgot.send": "Send reset link",
    "connect.forgot.ifAccountFor": "If there's an account for",
    "connect.forgot.onItsWay":
        ", a reset link is on its way. It works for 1 hour.",
    "connect.forgot.noSmtpBody":
        "This server isn't set up to send email, so it can't send you a reset link. Ask the person who runs it to reset your password.",
    "connect.forgot.operatorHeading": "If you run this server",
    "connect.forgot.operatorBody":
        "Add your email provider's SMTP details to the server's environment, then restart Riffado",

    // Sign out
    "connect.signOut.button": "Sign out",
    "connect.signOut.inProgress": "Signing out…",
    "connect.signOut.failed": "Couldn't sign out. Try again",

    // Connect success toast
    "connect.toast.connected": "Plaud account connected",

    // Plaud server names (settings card, reconnect dialog, email code region)
    "connect.server.unknown": "Unknown",
    "connect.server.custom": "Custom server",
    "connect.server.phrase": "{name} server",
    "connect.server.regionApse1": "Asia Pacific (Singapore)",
    "connect.server.regionCn": "China Mainland",
    "connect.server.regionGlobal": "Global",

    // Plaud region picker (paste a token)
    "connect.servers.global.label": "Global (api.plaud.ai)",
    "connect.servers.global.description":
        "Global server — used by most accounts (api.plaud.ai)",
    "connect.servers.eu.label": "EU – Frankfurt (api-euc1.plaud.ai)",
    "connect.servers.eu.description":
        "EU server — used by European accounts (api-euc1.plaud.ai)",
    "connect.servers.apse1.label":
        "Asia Pacific – Singapore (api-apse1.plaud.ai)",
    "connect.servers.apse1.description":
        "Asia Pacific server — used by APAC accounts (api-apse1.plaud.ai)",
    "connect.servers.cn.label": "China Mainland (api.plaud.cn)",
    "connect.servers.cn.description":
        "China mainland server — used by accounts registered on web.plaud.cn / app.plaud.cn (api.plaud.cn)",
    "connect.servers.custom.label": "Custom",
    "connect.servers.custom.description":
        "Enter a custom Plaud API server URL (e.g. https://api-xxx.plaud.ai)",

    // Auth page frame
    "connect.auth.termsLead": "By continuing you agree to the",
    "connect.auth.terms": "Terms",
    "connect.auth.termsAnd": "and",
    "connect.auth.privacyPolicy": "Privacy Policy",
} as const;
