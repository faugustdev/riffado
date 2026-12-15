export const EN_SETTINGS_ACCOUNT = {
    // Shared
    "account.common.cancel": "Cancel",
    "account.common.sending": "Sending…",
    "account.common.rateLimited":
        "Too many tries. Wait a minute, then try again",

    // Account › Profile
    "account.profile.title": "Profile",
    "account.name.label": "Name",
    "account.name.desc": "Shown in the account menu",
    "account.name.empty": "Enter a name. It's shown in the account menu",
    "account.name.saveFailed": "Couldn't save your name",
    "account.name.saved": "Name saved",
    "account.email.label": "Email",
    "account.email.desc": "You sign in with it",
    "account.email.descCanChange":
        "You sign in with it. A change needs a confirmation from both addresses",
    "account.email.change": "Change",
    "account.email.invalid": "Enter an email address like name@example.com",
    "account.email.same": "That's the email you already sign in with",
    "account.email.startFailed": "Couldn't start the change",
    "account.email.checkToApprove": "Check {email} to approve the change",
    "account.email.pending":
        "Approve the change from {email}, then confirm it from {pending}. Until then you sign in with {email}",
    "account.email.newLabel": "New email",
    "account.email.hint":
        "We email {email} to approve the change, then the new address to confirm it",
    "account.email.send": "Send confirmation",

    // Account › Password and devices
    "account.password.group": "Password and devices",
    "account.password.label": "Password",
    "account.password.desc":
        "Change it here, or reset it from the sign-in page if you've forgotten it",
    "account.password.change": "Change password",
    "account.password.current": "Current password",
    "account.password.new": "New password",
    "account.password.currentMissing": "Enter your current password",
    "account.password.newMissing": "Enter a new password",
    "account.password.tooShort":
        "Use at least {min} characters. This one has {count}",
    "account.password.placeholder": "At least {min} characters",
    "account.password.wrongCurrent": "That isn't your current password",
    "account.password.chooseOther": "Choose a different password",
    "account.password.changeFailed": "Couldn't change your password",
    "account.password.signOutOthers": "Sign out of other devices",
    "account.password.save": "Save password",
    "account.password.changed": "Password changed",
    "account.password.changedSignedOut":
        "Password changed. Other devices are signed out",
    "account.devices.label": "Other devices",
    "account.devices.desc": "Signs out every browser except this one",
    "account.devices.signOut": "Sign out other devices",
    "account.devices.signingOut": "Signing out…",
    "account.devices.signOutFailed": "Couldn't sign out the other devices",
    "account.devices.signedOut": "Signed out of every other device",

    // Account › Delete account (hosted)
    "account.delete.group": "Delete account",
    "account.delete.label": "Delete your account and data",
    "account.delete.desc":
        "Lives in Plan & usage, next to your subscription, so you can see what ends with it",
    "account.delete.open": "Open Plan & usage",

    // Server & storage
    "account.storage.title": "Storage",
    "account.storage.descLocal": "Audio files are stored on this server's disk",
    "account.storage.descS3":
        "Audio files are stored in S3-compatible object storage",
    "account.storage.footnote":
        "{backend}, set in the server's environment variables",
    "account.storage.backendLocal": "Local disk",
    "account.storage.loadFailed":
        "Couldn't load storage usage. Refresh the page to try again",
    "account.cleanup.title": "Clean-up",
    "account.cleanup.autoDelete": "Delete old recordings",
    "account.cleanup.autoDeleteDesc":
        "Removes recordings older than the period below",
    "account.cleanup.keepFor": "Keep recordings for",
    "account.cleanup.keepForDesc": "Between 1 and 365 days",
    "account.cleanup.days": "days",

    // Storage › Usage hero
    "account.usage.left": "{size} left",
    "account.usage.freeOnDisk": "{size} free on disk",
    "account.usage.ofAudio": "{duration} of audio",
    "account.usage.perRecording": "{size} per recording on average",
    "account.usage.used": "{unit} used",
    "account.usage.usedOf": "{unit} used of {total}",
    "account.usage.recordingOne": "recording",
    "account.usage.recordings": "recordings",
    "account.usage.meterLabel": "{used} of {total} used",

    // Storage › Breakdown bar
    "account.breakdown.title": "Storage breakdown",
    "account.breakdown.top": "Top {count} =",
    "account.breakdown.of": "of {total}",
    "account.breakdown.ariaLabel":
        "Top {count} recordings account for {pct} percent of storage",
    "account.breakdown.everythingElse": "Everything else: {size}",

    // Storage › Largest recordings
    "account.largest.title": "Largest recordings",
    "account.largest.desc": "Open one to listen before you delete it",

    // Export & backup
    "account.export.title": "Download",
    "account.export.desc":
        "Transcripts and summaries right away, or everything including the original audio",
    "account.export.formatLabel": "Format for text exports",
    "account.export.formatDesc": "Used by Export text",
    "account.export.formatJson": "Structured data format",
    "account.export.formatTxt": "Plain text format",
    "account.export.formatSrt": "Subtitle format",
    "account.export.formatVtt": "WebVTT subtitle format",
    "account.export.textLabel": "Export text",
    "account.export.textDesc": "Downloads every transcript and summary now",
    "account.export.exporting": "Exporting…",
    "account.export.completed": "Export completed",
    "account.export.failed": "Failed to export recordings",
    "account.export.backupLabel": "Full backup",
    "account.export.backupDesc":
        "A zip with your audio, transcripts and summaries. Large libraries take a few minutes to build in the background, and you'll get an email when it's ready. A backup stays available for 7 days; a newer backup with all your audio replaces the previous one",
    "account.export.backupBuilding": "Building archive…",
    "account.export.backupCreate": "Create full backup",
    "account.export.backupReady": "Backup ready",
    "account.export.backupCountOne": ", {count} recording",
    "account.export.backupCount": ", {count} recordings",
    "account.export.download": "Download",
    "account.export.buildingYourArchive": "Building your archive",
    "account.export.queued": " (queued)",
    "account.export.backupReadyToast": "Backup ready to download",
    "account.export.backupFailedToast": "Backup failed to build",
    "account.export.backupStarted":
        "Backup started -- this can take a few minutes for large libraries",
    "account.export.backupStartFailed": "Failed to start backup",
    "account.export.backupFailedStatus":
        "Backup failed to build. Try again, or contact support if it keeps failing.",
    "account.export.backupExpired":
        "That backup has expired. Create a new one to download it again.",

    // Notifications
    "account.notifications.title": "Notifications",
    "account.notifications.desc":
        "How Riffado tells you about new recordings and syncs",
    "account.notifications.browser": "Browser notifications",
    "account.notifications.browserDesc": "For new recordings and sync events",
    "account.notifications.email": "Email notifications",
    "account.notifications.emailDesc": "An email for new recordings",
    "account.notifications.address": "Email address",
    "account.notifications.addressAccount":
        "Your account email. You can use another address",
    "account.notifications.addressWhere": "Where notifications go",
    "account.notifications.sendTest": "Send test email",
    "account.notifications.enterEmailFirst":
        "Please enter an email address first",
    "account.notifications.testSent": "Test email sent successfully to {email}",
    "account.notifications.testFailed": "Failed to send test email",
    "account.notifications.testFailedRetry":
        "Failed to send test email. Please try again.",
    "account.notifications.bark": "Bark push notifications",
    "account.notifications.barkDesc":
        "A push through the Bark app for new recordings",
    "account.notifications.barkUrl": "Bark push URL",
    "account.notifications.barkUrlDesc":
        "Copy the full push URL from the Bark app",
    "account.notifications.sound": "Notification sound",
    "account.notifications.soundDesc":
        "A short sound for errors and new recordings",
    "account.notifications.updates": "Product updates",
    "account.notifications.updatesDesc":
        "Occasional emails about new features and releases",

    // Playback
    "account.playback.title": "Playback",
    "account.playback.desc":
        "Applied to every recording when it opens in the player",
    "account.playback.speed": "Speed",
    "account.playback.volume": "Volume",
    "account.playback.next": "Play the next recording",
    "account.playback.nextDesc":
        "Starts the next one when the current recording ends",
    "account.playback.scrubber": "Scrubber",
    "account.playback.scrubberDesc":
        "The waveform decodes audio in the browser on first listen. The progress bar skips that",
    "account.playback.waveform": "Waveform",
    "account.playback.progressBar": "Progress bar",
    "account.playback.shortcutsDesc": "When the player has focus",
    "account.playback.keySpace": "Space",
    "account.playback.shortcutPlayPause": "Play / pause",
    "account.playback.shortcutBack": "Skip back 10 seconds",
    "account.playback.shortcutForward": "Skip forward 10 seconds",
    "account.playback.shortcutVolumeUp": "Increase volume",
    "account.playback.shortcutVolumeDown": "Decrease volume",

    // Sync (Recorders)
    "account.sync.title": "Sync",
    "account.sync.optionsHidden": "Sync options appear once Plaud is connected",
    "account.sync.auto": "Sync automatically",
    "account.sync.autoDesc": "Checks your Plaud account for new recordings",
    "account.sync.every": "Every",
    "account.sync.everyDesc": "How often Riffado checks",
    "account.sync.interval1Min": "1 minute",
    "account.sync.interval2Min": "2 minutes",
    "account.sync.interval5Min": "5 minutes",
    "account.sync.interval10Min": "10 minutes",
    "account.sync.interval15Min": "15 minutes",
    "account.sync.interval30Min": "30 minutes",
    "account.sync.interval1Hour": "1 hour",
    "account.sync.intervalCustom": "Custom",
    "account.sync.onMount": "Sync when Riffado opens",
    "account.sync.onMountDesc": "Catches up as soon as you open the app",
    "account.sync.onReturn": "Sync when you come back",
    "account.sync.onReturnDesc": "Checks again when you return to this tab",
    "account.sync.notifications": "Sync notifications",
    "account.sync.notificationsDesc": "A message when a sync finishes",

    // Recorders › Sources (Plaud account card)
    "account.plaud.title": "Sources",
    "account.plaud.desc": "New recordings reach Riffado from here",
    "account.plaud.loading": "Loading Plaud connection",
    "account.plaud.cardTitle": "Plaud account",
    "account.plaud.loadFailed": "Failed to load connection",
    "account.plaud.disconnectFailed": "Failed to disconnect",
    "account.plaud.currentAccount": "the current Plaud account",
    "account.plaud.disconnectTitle": "Disconnect Plaud account?",
    "account.plaud.disconnectFrom": "Riffado stops syncing from",
    "account.plaud.disconnectKeeps": "Recordings you already have stay here.",
    "account.plaud.disconnect": "Disconnect",
    "account.plaud.disconnecting": "Disconnecting…",
    "account.plaud.disconnected": "Plaud account disconnected",
    "account.plaud.switchTitle": "Switch Plaud account?",
    "account.plaud.switchUnlinks": "Riffado unlinks",
    "account.plaud.switchSo":
        "so you can sign in to a different Plaud account. Recordings you already have stay here; new ones come from the new account.",
    "account.plaud.switch": "Switch account",
    "account.plaud.unlinking": "Unlinking…",
    "account.plaud.unlinkFailed": "Couldn't unlink the current account",
    "account.plaud.statusReconnect":
        "Plaud stopped accepting this sign-in, so syncing is paused. Reconnect to resume. Your recordings stay put.",
    "account.plaud.statusEndingSoon":
        "Your Plaud connection ends on {date}. Reconnect to keep syncing.",
    "account.plaud.statusConnectedUntil":
        "Connected until {date}. You'll sign in again after that.",
    "account.plaud.statusConnected": "Connected",
    "account.plaud.reconnect": "Reconnect",
    "account.plaud.signedInAs": "Signed in as",
    "account.plaud.notKnown": "Not known",
    "account.plaud.server": "Plaud server",
    "account.plaud.lastSync": "Last sync",
    "account.plaud.notConnected":
        "Not connected. Sign in to start syncing recordings",
    "account.plaud.signIn": "Sign in with Plaud",
    "account.plaud.otherWays": "Other ways to connect",

    // Recorders › List
    "account.recorders.desc": "Found in your Plaud account",

    // Developer tools
    "account.dev.title": "Plaud connection",
    "account.dev.desc":
        "Probes the stored bearer token against the stored API base and reports counts",
    "account.dev.probe": "Probe",
    "account.dev.notProbed": "Not probed yet",
    "account.dev.noConnection": "No connection stored for this user.",
    "account.dev.reachableToast": "Plaud reachable ({ms}ms)",
    "account.dev.unreachableToast": "Plaud unreachable: {reason}",
    "account.dev.noneStored": "No Plaud connection stored",
    "account.dev.requestFailed": "Request failed",
    "account.dev.reachableIn": "Reachable in {ms}ms",
    "account.dev.unreachable": "Unreachable: {reason}",
    "account.dev.unknown": "unknown",
    "account.dev.fieldServer": "server",
    "account.dev.fieldEmail": "email",
    "account.dev.fieldDevices": "devices",
    "account.dev.fieldRecordingsActive": "recordings (active)",
    "account.dev.fieldRecordingsTrash": "recordings (trash)",
} as const;
