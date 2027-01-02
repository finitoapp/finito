export const enSettings = {
  "settings.about.app.title": "{appName}",
  "settings.about.description": "Version, terms and contact",
  "settings.about.github.description":
    "Join the development and follow the project",
  "settings.about.github.title": "Source code on GitHub",
  "settings.about.privacy.body":
    "{appName} - PRIVACY POLICY\n\n1. DATA COLLECTION\n{appName} does not sell personal data and is designed to keep application data local to your device. The app stores terminal settings, catalog data, payment records, and related operational data locally and synchronizes application data through Evolu.\n\n2. PAYMENT DATA\nPayment and terminal data may include amounts, timestamps, item names, payment status, Spark wallet information, device identifiers, and other records needed to operate a Bitcoin payment terminal. Keep your device, credentials, backups, and wallet access data, especially your recovery phrase, secure.\n\n3. NETWORK COMMUNICATIONS\nThe app may communicate with:\n- Evolu synchronization infrastructure to sync local-first application data\n- Spark operators and Spark service providers to run the Spark wallet and send or receive Bitcoin payments\n- Lightning or wallet services used to create or settle payments\n- Price or exchange-rate APIs when fiat conversion is enabled\n- Open Food Facts and Open Beauty Facts to look up scanned barcodes, if product lookup is enabled\n- {appName}'s server and its AI provider to answer the AI assistant, if it is enabled: your questions, the assistant's replies and, if you allowed it, the bills and payments it reads\n- Your bank (Fio banka or MONETA Money Bank) to check for incoming payments, if payment matching is set up: your bank access token and requests for the account's transactions\n- {appName}'s server in the EU (Frankfurt) as the proxy for connected services, if you allow it on a device: the web version sends its requests to Fio banka and MONETA Money Bank through it, so it sees your bank access token and the bank's responses (the IBAN and the account's transactions, including amounts, counter-accounts, payer names, symbols and messages for the recipient). It stores none of it and only passes it on. The mobile app calls the banks directly\n\nThese services may have their own privacy policies, logs, and retention rules.\n\n4. ANALYTICS AND ERROR REPORTING\n{appName} does not use analytics or tracking services. Optional error reporting through Sentry is available to help diagnose crashes and bugs. It is off by default and only activates if you turn it on in Settings > About > Data and privacy. When enabled, error reports may include device and app information, and error messages and stack traces; recovery phrases and bank account numbers are automatically redacted before being sent.\n\n5. SPARK NETWORK\nPayments through the Spark wallet are processed by Spark operators and Spark service providers, which may see transaction amounts, timing, wallet identifiers, and related metadata.\n\n6. BACKUPS AND SYNC\nIf synchronization or backup features are enabled, application data may be transmitted to synchronization infrastructure. Treat synced data as operational business data and protect every device that can access it.\n\n7. DELETING YOUR DATA\n{appName} has no server-side user account in which the operator could see your data or delete it for you. The data belongs to an account that lives on your devices and is tied to its recovery phrase.\n- To delete the data on a device, remove the account in Settings > App Account, or clear the app's data and uninstall the app (in a browser, clear the site's data). Do this on every device that has the account.\n- Synchronized data is stored encrypted on Evolu sync relays, which cannot read it. It may stay there after the account is deleted, but nobody can decrypt it without the recovery phrase: once you delete the account from every device and destroy the phrase, it can no longer be read by anyone.\n- Error reports you chose to send are kept by Sentry for its retention period and then deleted.\n- Payments already made on the Bitcoin, Lightning or Spark networks, and data already sent to the other third-party services listed above, cannot be deleted by {appName} or its operator.\nA deleted account cannot be restored without its recovery phrase.\n\n8. CONTACT\nFor questions about privacy or your data, write to us through the contact form at {websiteUrl}/en#contact.\n\nLast updated: November 2026",
  "settings.about.privacy.description":
    "Application data is stored locally and synchronized through Evolu.",
  "settings.about.privacy.heading": "{appName} Privacy Policy",
  "settings.about.privacy.summary":
    "Adapted for a local-first Bitcoin payment terminal.",
  "settings.about.privacy.title": "Data and privacy",
  "settings.about.terms.body":
    '{appName} - TERMS OF SERVICE\n\n1. ACCEPTANCE\nBy using this payment terminal application, you agree to these terms.\n\n2. NATURE OF SERVICE\n{appName} is a local-first Bitcoin payment terminal using the Spark protocol for Bitcoin and Lightning payments and related payment infrastructure. You are responsible for how you configure the app, which services you use, and how you handle received funds.\n\n3. ACCESS AND RECOVERY\nKeep your device, credentials, backups, and any wallet access data, especially your recovery phrase, secure. {appName} cannot recover lost credentials, a lost recovery phrase, or funds sent to incorrect destinations.\n\n4. NO WARRANTY\nThis software is provided "as is" without warranty of any kind. Use it at your own risk.\n\n5. LIMITATION OF LIABILITY\nWe are not liable for any loss of funds, business interruption, payment failure, bugs, user error, or third-party network or service failure.\n\n6. SPARK WALLET\nThe Spark wallet is self-custodial: its keys are derived on your device from your recovery phrase. Transfers rely on Spark operators and Spark service providers, which may fail, become unavailable, or change their terms. Only keep balances you are prepared to lose.\n\n7. PRIVACY\n{appName} is designed to store application data locally and synchronize it through Evolu. Payments may still be processed through the Spark network, Lightning services, or other third-party infrastructure, which may have their own privacy policies and logs.\n\n8. UPDATES\nThese terms may be updated. Continued use of {appName} constitutes acceptance of the updated terms.\n\nLast updated: October 2026',
  "settings.about.terms.description":
    "Read the terms that apply when using {appName}.",
  "settings.about.terms.heading": "{appName} Terms of Service",
  "settings.about.terms.summary":
    "Adapted for a local-first Bitcoin payment terminal.",
  "settings.about.terms.title": "Terms of Service",
  "settings.about.title": "About",
  "settings.accountAndSync": "Account & sync",
  "settings.accounts.add.title": "Add an account",
  "settings.accounts.list.active": "Active",
  "settings.accounts.list.remove": "Remove",
  "settings.accounts.list.switch": "Switch",
  "settings.accounts.nav.description": "The accounts on this device",
  "settings.accounts.nav.title": "Accounts",
  "settings.accounts.remove.confirm.cancel": "Keep account",
  "settings.accounts.remove.confirm.confirm": "Remove account",
  "settings.accounts.remove.confirm.description":
    "This device forgets the account and deletes its data, and changes it has not sent yet are never sent. Only its recovery phrase can bring it back — without it, everything in the account is gone for good.",
  "settings.accounts.remove.confirm.title": "Remove {name}?",
  "settings.accounts.restore.failed":
    "Could not restore the account. Please try again.",
  "settings.accounts.restore.mnemonic.checksum":
    "The words are valid, but the phrase is not. Check the order and any typos.",
  "settings.accounts.restore.mnemonic.foreign":
    "This looks like a seed from another wallet. {appName} only restores its own 20-word phrases.",
  "settings.accounts.restore.mnemonic.invalid":
    "Enter 20 words from the {appName} recovery phrase.",
  "settings.accounts.restore.mnemonic.label": "Recovery phrase",
  "settings.accounts.restore.mnemonic.required": "Recovery phrase is required.",
  "settings.accounts.restore.mnemonic.wordCount":
    "The recovery phrase has 20 words.",
  "settings.accounts.title": "Accounts",
  "settings.appVersion": "App version:",
  "settings.appVersionCode": "Version code:",
  "settings.appearance": "Appearance & language",
  "settings.cashRegisterAccount.enabled.label": "Enable cash register",
  "settings.cardSwitchioAccount.enabled.label": "Enable card terminal",
  "settings.qerkoTerminal.advanced": "Additional options",
  "settings.qerkoTerminal.code.back": "Back",
  "settings.qerkoTerminal.code.confirm": "Confirm",
  "settings.qerkoTerminal.code.expired":
    "The code has expired. Request a new one.",
  "settings.qerkoTerminal.code.instructions":
    "Enter the 4-digit code that Qerko e-mailed to the owner of the company you entered. If the e-mail did not arrive, contact Qerko technical support.",
  "settings.qerkoTerminal.code.invalid":
    "That code is wrong. Attempts left: {count}.",
  "settings.qerkoTerminal.code.label": "Confirmation code",
  "settings.qerkoTerminal.code.maxAttempts":
    "Too many wrong codes. Request a new one.",
  "settings.qerkoTerminal.code.resend": "Send the code again",
  "settings.qerkoTerminal.code.resendIn":
    "You can send the code again in {time}.",
  "settings.qerkoTerminal.code.title": "Enter the code",
  "settings.qerkoTerminal.company.country.label": "Country",
  "settings.qerkoTerminal.company.identificationNumber.invalid":
    "Enter the company ID.",
  "settings.qerkoTerminal.company.identificationNumber.label": "Company ID",
  "settings.qerkoPayment.title": "Qerko payments",
  "settings.qerkoPayment.unpaired.description":
    "Connect your company's Qerko account so customers can pay by scanning the payment's QR code in the Qerko app. Qerko sends a confirmation code to the company's e-mail.",
  "settings.qerkoPayment.confirm.description":
    "Qerko payments go through one device of the account at a time, for every device. Keep it on with the app open while customers pay.",
  "settings.qerkoPayment.confirm.thisDevice":
    "This device accepts Qerko payments",
  "settings.qerkoPayment.confirm.finish": "Finish",
  "settings.qerkoPayment.paired.title": "Connected to Qerko",
  "settings.qerkoPayment.paired.description":
    "Customers pay by scanning the payment's QR code in the Qerko app.",
  "settings.qerkoPayment.paired.device": "Accepts payments",
  "settings.qerkoPayment.paired.connection": "Connection",
  "settings.qerkoPayment.device.none": "No device",
  "settings.qerkoPayment.device.this": "{name} (this device)",
  "settings.qerkoPayment.device.other": "Another device",
  "settings.qerkoPayment.acceptHere": "Accept on this device",
  "settings.qerkoPayment.stopHere": "Stop accepting here",
  "settings.qerkoPayment.sandbox": "Sandbox",
  "settings.qerkoPayment.connection.idle": "Not connected",
  "settings.qerkoPayment.connection.connecting": "Connecting…",
  "settings.qerkoPayment.connection.connected": "Connected",
  "settings.qerkoPayment.connection.reconnecting":
    "Connection lost, reconnecting…",
  "settings.qerkoPayment.connection.stolen":
    "Another connection took over Qerko payments. Choose this device again to take them back.",
  "settings.qerkoPayment.connection.unauthorized":
    "Qerko no longer accepts this connection. Unpair and pair again.",
  "settings.qerkoPayment.status.noDevice": "No device accepts Qerko payments",
  "settings.qerkoPayment.unpair.confirm.description":
    "Qerko payments stop on every device. Payments already taken stay as they are.",
  "settings.qerkoPayment.location.title": "Choose the location",
  "settings.qerkoPayment.location.description":
    "Qerko payments go to the location you choose here. To change it later, unpair and pair again.",
  "settings.qerkoPayment.location.label": "Location",
  "settings.qerkoPayment.location.empty":
    "Qerko lists no active location for this company.",
  "settings.qerkoPayment.location.failed":
    "The locations could not be loaded. Check the connection and try again.",
  "settings.qerkoPayment.location.keyRejected":
    "Qerko no longer accepts this connection. Unpair and pair again.",
  "settings.qerkoPayment.location.notFound":
    "Qerko no longer knows this location. Choose another one.",
  "settings.qerkoPayment.location.retry": "Try again",
  "settings.qerkoPayment.location.use": "Use this location",
  "settings.qerkoPayment.location.none": "No location chosen",
  "settings.qerkoPayment.paired.company": "Company",
  "settings.qerkoPayment.readiness.active": "Active",
  "settings.qerkoPayment.readiness.connecting": "Connecting…",
  "settings.qerkoPayment.readiness.notAccepting": "Not accepting payments",
  "settings.qerkoPayment.paired.enabled": "Method on",
  "settings.qerkoPayment.paired.success.title": "Qerko payments are on",
  "settings.qerkoPayment.paired.success.description":
    "Customers pay by scanning the QR code on the payment screen, in the Qerko tab.",
  "settings.qerkoPayment.paired.success.noDevice":
    "No device accepts them yet. Choose one below.",
  "settings.qerkoPayment.enabled.label": "Enable Qerko payments",
  "settings.qerkoPayment.status.notPaired": "Not paired with Qerko",
  "settings.qerkoTerminal.enabled.label": "Enable Qerko terminal",
  "settings.qerkoTerminal.environment.description":
    "The sandbox works with test data and charges no real card. Choose it only to try the connection.",
  "settings.qerkoTerminal.environment.label": "Qerko environment",
  "settings.qerkoTerminal.environment.production": "Production",
  "settings.qerkoTerminal.environment.sandbox": "Sandbox (testing)",
  "settings.qerkoTerminal.error.unreachable":
    "Qerko could not be reached. Check the connection and try again.",
  "settings.qerkoTerminal.paired.company": "Company",
  "settings.qerkoTerminal.paired.description":
    "Card payments on this device go to the terminal chosen below.",
  "settings.qerkoTerminal.paired.environmentReadOnly":
    "To change the environment, unpair and pair again.",
  "settings.qerkoTerminal.paired.keyName": "Connection name",
  "settings.qerkoTerminal.paired.title": "Connected to Qerko",
  "settings.qerkoTerminal.requestCode": "Send the code",
  "settings.qerkoTerminal.status.noTerminal":
    "No terminal chosen on this device",
  "settings.qerkoTerminal.status.notPaired": "Not paired with Qerko",
  "settings.cardSwitchioAccount.info.contract":
    "a signed contract with a payment solution provider, for example Comgate.",
  "settings.cardSwitchioAccount.info.description":
    "To accept payment card payments you need:",
  "settings.cardSwitchioAccount.info.switchioPay":
    "the SwitchioPay app on this device,",
  "settings.cardSwitchioAccount.info.switchioPayLink": "About SwitchioPay",
  "settings.cardSwitchioAccount.info.title": "Payment card payments",
  "settings.cardSwitchioAccount.autoLaunch.title": "Opening the terminal",
  "settings.cardSwitchioAccount.autoLaunch.description":
    "When the payment screen opens SwitchioPay without its button.",
  "settings.cardSwitchioAccount.autoLaunch.open.title":
    "As soon as the payment opens",
  "settings.cardSwitchioAccount.autoLaunch.open.description":
    "Also when the payment opens on the card tab. If the customer pays another way, closing SwitchioPay leaves an attempt to check.",
  "settings.cardSwitchioAccount.autoLaunch.select.title":
    "On switching to card",
  "settings.cardSwitchioAccount.autoLaunch.select.description":
    "When you tap the card tab. A payment that opens on it waits for the button.",
  "settings.cardSwitchioAccount.autoLaunch.button.title":
    "Only with the button",
  "settings.cardSwitchioAccount.autoLaunch.button.description":
    "SwitchioPay opens only when you tap Pay with payment card.",
  "settings.cardSwitchioAccount.manualConfirm.title": "Confirming by hand",
  "settings.cardSwitchioAccount.manualConfirm.description":
    "Lets staff mark a card payment as paid without SwitchioPay, for example when the card went through on another terminal.",
  "settings.cardSwitchioAccount.manualConfirm.label":
    "Allow confirming by hand",
  "settings.cardSwitchioAccount.notInstalledWarning":
    "The SwitchioPay app is not installed on this device.",
  "settings.cardSwitchioAccount.nativeRuntimeWarning":
    "The card terminal is available only in the native app.",
  "catalog.categories.add": "Add category",
  "catalog.categories.delete": "Delete category",
  "catalog.categories.delete.confirm.cancel": "Cancel",
  "catalog.categories.delete.confirm.confirm": "Delete",
  "catalog.categories.delete.confirm.description":
    "Items assigned to {name} will show up as uncategorized once it's deleted.",
  "catalog.categories.delete.confirm.title": "Delete {name}?",
  "catalog.categories.description": "Group your products and services",
  "catalog.categories.empty.description":
    "Add categories to group your products and services, then assign them from the item form.",
  "catalog.categories.empty.title": "No categories yet",
  "catalog.categories.emptySearch": "No categories match your search.",
  "catalog.categories.form.card.description":
    "Name shown when grouping items and filtering on the bill screen.",
  "catalog.categories.form.card.title": "Details",
  "catalog.categories.form.invalidId": "Invalid category id.",
  "catalog.categories.form.name.invalid": "Enter a name.",
  "catalog.categories.form.name.label": "Name",
  "catalog.categories.form.name.placeholder": "e.g. Drinks",
  "catalog.categories.form.notFound": "This category no longer exists.",
  "catalog.categories.form.save.create": "Add category",
  "catalog.categories.form.saved.create": "Category added.",
  "catalog.categories.form.title.create": "Add category",
  "catalog.categories.form.title.edit": "Edit category",
  "catalog.categories.search": "Search categories...",
  "catalog.categories.search.clear.aria": "Clear search",
  "catalog.categories.title": "Categories",
  "settings.cashuAccount.title": "Linky wallet",
  "settings.cashuAccount.wallet.title": "Wallet shared with Linky",
  "settings.cashuAccount.wallet.description":
    "Cashu payments go into the same ecash wallet your Linky app shows. Its balance includes money received in Linky.",
  "settings.cashuAccount.defaultMint": "Default mint",
  "settings.cashuAccount.syncing": "Syncing the wallet with Linky...",
  "settings.cashuAccount.empty": "The wallet holds no ecash yet.",
  "settings.cashuMints.title": "Mints",
  "settings.cashuMints.known": "Your mints",
  "settings.cashuMints.suggested": "Suggested mints",
  "settings.cashuMints.empty": "The wallet knows no mint yet.",
  "settings.cashuMints.default": "Default",
  "settings.cashuMints.add": "Add a mint",
  "settings.cashuMints.url": "Mint URL",
  "settings.cashuMints.addDescription":
    "The mint is checked before it is added. Adding it changes neither the default mint nor which tokens pay your payments.",
  "settings.cashuMints.addError.invalid": "This is not a mint URL.",
  "settings.cashuMints.addError.unreachable": "The mint did not answer.",
  "settings.cashuMints.addError.rejected":
    "The mint was refused: it did not load, or it lists another mint's keys.",
  "settings.cashuMints.invalid": "This mint URL is not valid.",
  "settings.cashuMints.infoUnavailable": "The mint did not answer.",
  "settings.cashuMints.balance": "Balance: {amount}",
  "settings.cashuMints.defaultWarning":
    "New Cashu payments will use this mint, in Linky too. Linky's Lightning address keeps paying into the old mint until you change the default in Linky.",
  "settings.cashuMints.setDefault": "Set as default",
  "settings.cashuMints.remove": "Remove the mint",
  "settings.cashuMints.removeError.inUse":
    "The mint still holds ecash, so it cannot be removed.",
  "settings.cashuMints.move.title": "Move funds",
  "settings.cashuMints.move.description":
    "Moves ecash from this mint to the default mint {mint} over Lightning.",
  "settings.cashuMints.move.amount": "Amount in sat",
  "settings.cashuMints.move.amountDescription":
    "Leave it empty to move everything.",
  "settings.cashuMints.move.estimate": "Estimate the cost",
  "settings.cashuMints.move.estimateResult":
    "{amount} arrives; at most {total} leaves this mint.",
  "settings.cashuMints.move.confirm": "Move",
  "settings.cashuMints.movePinDetail": "{amount} to {mint}",
  "settings.cashuMints.moveError.unreachable":
    "A mint did not answer. Try again later.",
  "settings.cashuMints.moveError.rejected": "A mint refused the move.",
  "settings.cashuMints.moveError.nothing": "There is nothing to move.",
  "settings.cashuMints.moveError.insufficient":
    "The balance does not cover this amount and the fees.",
  "settings.cashuMints.moveError.pending":
    "The move is on its way; it finishes on its own.",
  "settings.cashuAccount.mints": "Mints",
  "settings.cashuAccount.mintsDescription":
    "Default mint, balances, moving funds",
  "settings.cashuAccount.withdraw": "Withdraw funds",
  "settings.cashuAccount.withdrawDescription": "Send ecash out over Lightning",
  "settings.cashuAccount.enabled.label": "Accept Cashu",
  "settings.dayEnd.calendarDays":
    "Documents, accounting and exports keep calendar days.",
  "settings.dayEnd.description":
    "Sales before this hour count to the day before, in Activity and in Statistics, past sales too. Set it an hour or two after you close.",
  "settings.dayEnd.midnight": "Midnight",
  "settings.dayEnd.title": "End of day",
  "settings.debugConsole.cashu.title": "Linky Cashu wallet (development)",
  "settings.debugConsole.cashu.activeShard": "Active shard: {index}",
  "settings.debugConsole.cashu.hydrated": "Hydrated: {hydrated}",
  "settings.debugConsole.cashu.noBalance": "No available proofs.",
  "settings.debugConsole.cashu.writeTestSetting":
    "Write a test setting for Linky",
  "settings.debugConsole.clear": "Clear",
  "settings.debugConsole.description": "Inspect captured app console output",
  "settings.debugConsole.empty": "No console entries captured yet.",
  "settings.debugConsole.history.title": "Console output history",
  "settings.debugConsole.pause": "Pause",
  "settings.debugConsole.resume": "Resume",
  "settings.debugConsole.title": "Debug Console",
  "settings.debugConsole.copy": "Copy",
  "settings.debugConsole.copied": "Copied to the clipboard",
  "settings.debugConsole.copyFailed": "Could not copy to the clipboard",
  "settings.debugConsole.showPayload": "Show payload",
  "settings.debugConsole.copyEntry": "Copy entry",
  "settings.debugConsole.export": "Export",
  "settings.debugConsole.exported": "Log exported",
  "settings.debugConsole.exportFailed": "Could not export the log",
  "settings.debugConsole.filter.level": "Level",
  "settings.debugConsole.filter.level.all": "All",
  "settings.debugConsole.filter.level.info": "Info+",
  "settings.debugConsole.filter.level.warn": "Warnings+",
  "settings.debugConsole.filter.level.error": "Errors",
  "settings.debugConsole.filter.levelWithCount": "{level} ({count})",
  "settings.debugConsole.filter.sources": "Sources",
  "settings.debugConsole.filter.source.other": "Other",
  "settings.debugConsole.filter.search": "Search the log",
  "settings.debugConsole.filter.noMatches": "No entries match the filters.",
  "settings.debugConsole.filter.clear": "Clear filters",
  "settings.debugConsole.filter.counter": "{shown} / {total}",
  "settings.debugConsole.sendToSupport": "Send to support",
  "settings.debugConsole.sendToSupport.confirm.title":
    "Send the log to support?",
  "settings.debugConsole.sendToSupport.confirm.description":
    "The visible log, with secrets redacted, will be sent to the support team as a chat message. A long log is shortened to the newest entries.",
  "settings.debugConsole.sendToSupport.confirm.action": "Send",
  "settings.debugConsole.sendToSupport.confirm.cancel": "Cancel",
  "settings.debugConsole.sendToSupport.message.intro":
    "Debug console log ({count} entries):",
  "settings.debugConsole.sendToSupport.message.truncated":
    "(shortened to the newest {count} of {total})",
  "settings.debugConsole.sent": "Log sent to support",
  "settings.debugConsole.sendFailed": "Could not send the log",
  "settings.demoData.accountName": "Demo café",
  "settings.demoData.action": "Create demo account",
  "settings.demoData.action.pending": "Creating…",
  "settings.demoData.confirm.cancel": "Cancel",
  "settings.demoData.confirm.confirm": "Create and generate",
  "settings.demoData.confirm.description":
    "The app switches to a new demo account and fills it with fictional data. The only way back is removing the demo account.",
  "settings.demoData.confirm.title": "Create a demo account?",
  "settings.demoData.current.description":
    "Everything in it is fictional and it never syncs. Switch back to your real account under Accounts.",
  "settings.demoData.current.title": "You are in a demo account",
  "settings.demoData.description":
    "Fill a separate demo account with fictional sales",
  "settings.demoData.title": "Demo data",
  "settings.demoData.warning.duration":
    "Generating starts with today and goes back one day at a time. Three months take about half an hour, longer on a phone, but you can stop at any time: the day in progress is finished and the history so far stays.",
  "settings.demoData.warning.irreversible":
    "The demo account is irreversibly filled with up to three months of fictional catalog, tables, payments and refunds. They cannot be removed one by one, only together with the whole demo account.",
  "settings.demoData.warning.newAccount":
    "A new account, “{name}”, is created on this device and becomes the active one. Your current account and its data are not touched; switch back to it under Accounts.",
  "settings.demoData.warning.relays":
    "Sync relays are switched off for the demo account and cannot be switched on, so the fictional data never reaches a relay or another device.",
  "settings.demoData.warning.services":
    "Nothing is sent to the bank, the card terminal or the Lightning network: every outside service is simulated. EET stays off.",
  "settings.demoData.warning.title": "Read before you generate",
  "settings.developers": "Developers",
  "settings.otaUpdates.title": "Over-the-air updates",
  "settings.otaUpdates.unknown": "Unknown channel",
  "settings.otaUpdates.edgeConfirm.title": "Switch to Edge?",
  "settings.otaUpdates.edgeConfirm.description":
    "Edge includes experimental updates that may disrupt sales. Use it only on a test device.",
  "settings.otaUpdates.edgeConfirm.confirm": "Switch to Edge",
  "settings.otaUpdates.edgeConfirm.cancel": "Cancel",
  "settings.otaUpdates.channel.production.title": "Production",
  "settings.otaUpdates.channel.edge.title": "Edge",
  "settings.otaUpdates.checkNow": "Check for update",
  "settings.otaUpdates.channel.edge.description":
    "The newest version, for trying it out before everyone",
  "settings.otaUpdates.description": "Channel, status and installing updates",
  "settings.otaUpdates.descriptionPending": "A new version is ready to install",
  "settings.otaUpdates.off.title": "Over-the-air updates are off in this build",
  "settings.otaUpdates.off.native":
    "Development and test builds run the code they were built with.",
  "settings.otaUpdates.emergency.title": "The latest update did not start",
  "settings.otaUpdates.emergency.description":
    "{appName} runs the version built into the app.",
  "settings.otaUpdates.state.checking": "Checking for an update…",
  "settings.otaUpdates.state.downloading": "Downloading the update…",
  "settings.otaUpdates.state.failed": "The check failed",
  "settings.otaUpdates.state.pending": "A new version is ready",
  "settings.otaUpdates.state.upToDate": "You have the latest version",
  "settings.otaUpdates.state.unchecked": "Not checked since launch",
  "settings.otaUpdates.state.lastCheck": "Checked {time}",
  "settings.otaUpdates.state.pendingUpdate": "Update {id}",
  "settings.otaUpdates.install": "Install and restart",
  "settings.otaUpdates.installHint":
    "Restarting takes a few seconds. Open bills stay as they are.",
  "settings.otaUpdates.channel.title": "Update channel",
  "settings.otaUpdates.channel.hint":
    "After a change of channel, {appName} looks for an update right away. A downloaded version starts after a restart.",
  "settings.otaUpdates.channel.production.description":
    "The stable version for everyday sales",
  "settings.otaUpdates.running.title": "Running version",
  "settings.otaUpdates.running.versionCode": "Version code {code}",
  "settings.otaUpdates.running.update": "Update",
  "settings.otaUpdates.running.embedded": "Built into the app",
  "settings.otaUpdates.running.createdAt": "Published",
  "settings.otaUpdates.running.commit": "Commit",
  "settings.otaUpdates.running.runtime": "Runtime",
  "settings.otaUpdates.running.server": "Server",
  "settings.otaUpdates.report.title": "Share the update report",
  "settings.otaUpdates.report.description":
    "Status and logs of the last 24 hours as a JSON file",
  "settings.otaUpdates.report.failed": "Could not share the report.",
  "settings.donations.amount.invalid": "Enter a positive whole number of sats.",
  "settings.donations.amount.range":
    "The amount is outside the allowed donation range.",
  "settings.donations.amount.required": "Enter a donation amount.",
  "settings.donations.create": "Create invoice",
  "settings.donations.create.pending": "Creating invoice...",
  "settings.donations.description": "Support {appName} development",
  "settings.donations.fiat.description":
    "Uses the currently selected fiat currency.",
  "settings.donations.fiat.label": "Amount",
  "settings.donations.form.description":
    "Enter either amount. The other field is calculated from the current BTC rate.",
  "settings.donations.form.title": "Donation amount",
  "settings.donations.history.amount": "{amount} sats",
  "settings.donations.history.empty.description":
    "Donations will appear here once received.",
  "settings.donations.history.empty.title": "No donations yet",
  "settings.donations.history.error": "Could not load donation history.",
  "settings.donations.history.more": "Show more",
  "settings.donations.history.retry": "Try again",
  "settings.donations.history.title": "Recent donations",
  "settings.donations.invoice.backToSettings": "Back to settings",
  "settings.donations.invoice.copied": "Invoice copied.",
  "settings.donations.invoice.copy": "Copy invoice",
  "settings.donations.invoice.copyFailed": "Could not copy invoice.",
  "settings.donations.invoice.description":
    "Scan this Lightning invoice to pay.",
  "settings.donations.invoice.error": "Could not create the donation invoice.",
  "settings.donations.invoice.missing": "The donation invoice is missing.",
  "settings.donations.invoice.openWallet": "Open in wallet",
  "settings.donations.invoice.title": "Lightning invoice",
  "settings.donations.invoice.verify.error": "Could not verify the payment.",
  "settings.donations.invoice.verify.paid": "Payment received",
  "settings.donations.invoice.verify.paid.description":
    "Thank you for supporting the development of this app.",
  "settings.donations.invoice.verify.waiting": "Waiting for payment...",
  "settings.donations.metadata.error":
    "Could not load the donation Lightning address.",
  "settings.donations.rate.error": "Could not load the BTC exchange rate.",
  "settings.donations.sats.description": "Whole sats only.",
  "settings.donations.sats.label": "Sats",
  "settings.donations.sats.range": "Allowed range: {min}-{max} sats.",
  "settings.donations.title": "Donations",
  "settings.eet.attempt.answeredIn": "Answered in",
  "settings.eet.attempt.device": "Sent from device",
  "settings.eet.attempt.error": "Error",
  "settings.eet.attempt.errorCode": "Error code",
  "settings.eet.attempt.errorType": "Error type",
  "settings.eet.attempt.messageUuid": "Message UUID",
  "settings.eet.attempt.milliseconds": "{ms} ms",
  "settings.eet.attempt.next": "Next attempt",
  "settings.eet.attempt.noRequest": "The request was not sent",
  "settings.eet.attempt.noResponse": "No response arrived",
  "settings.eet.attempt.notFound": "This request is not on this device.",
  "settings.eet.attempt.note.unanswered":
    "The request left, but no valid answer came back. EET may have recorded it, so further attempts are sent as repeat sendings.",
  "settings.eet.attempt.note.unfinished":
    "The request left and its result was not recorded: either the answer is still awaited, or the app stopped before it came. EET may have recorded it, so further attempts are sent as repeat sendings.",
  "settings.eet.attempt.previous": "Previous attempt",
  "settings.eet.attempt.progress": "Progress",
  "settings.eet.attempt.refund": "Refund {amount}",
  "settings.eet.attempt.request": "Request",
  "settings.eet.attempt.response": "Response",
  "settings.eet.attempt.sale": "Sale sent",
  "settings.eet.attempt.sentAt": "Sent",
  "settings.eet.attempt.share": "Share {label}",
  "settings.eet.attempt.shareFailed": "The file could not be shared.",
  "settings.eet.attempt.submission": "Sending",
  "settings.eet.attempt.submission.first": "First",
  "settings.eet.attempt.submission.repeat": "Repeat",
  "settings.eet.attempt.subtitle.first": "{title} · first sending",
  "settings.eet.attempt.subtitle.repeat": "{title} · repeat sending",
  "settings.eet.attempt.title": "EET request",
  "settings.eet.attempt.totalAmount": "Total sale",
  "settings.eet.attempt.waited": "Waited",
  "settings.eet.attempt.xmlSize": "XML · {size}",
  "settings.eet.certificate.description":
    "The certificate CA EET issued for signing sales. The reporting EIČ comes from it, and {appName} does not keep its password.",
  "settings.eet.certificate.eic": "Reporting EIČ",
  "settings.eet.certificate.error.expired": "The certificate has expired.",
  "settings.eet.certificate.error.fileRequired": "Choose a certificate file.",
  "settings.eet.certificate.error.notYetValid":
    "The certificate is not valid yet.",
  "settings.eet.certificate.error.unreadable":
    "The file is not a readable cash-register certificate.",
  "settings.eet.certificate.error.withoutEic":
    "The certificate does not name an EIČ.",
  "settings.eet.certificate.error.withoutKey":
    "The file holds no private key for its certificate.",
  "settings.eet.certificate.error.wrongPassword": "The password is wrong.",
  "settings.eet.certificate.expired.description":
    "Sales cannot be reported until a new certificate is imported.",
  "settings.eet.certificate.expired.title": "The certificate has expired",
  "settings.eet.certificate.expiresSoon.description":
    "Renew it in the EET portal and import the new certificate.",
  "settings.eet.certificate.expiresSoon.title": "The certificate expires soon",
  "settings.eet.certificate.file.description":
    "The .p12 file downloaded from the EET portal.",
  "settings.eet.certificate.file.label": "Certificate file",
  "settings.eet.certificate.import": "Import certificate",
  "settings.eet.certificate.imported": "Certificate imported",
  "settings.eet.certificate.none": "No certificate imported yet.",
  "settings.eet.certificate.password.label": "Certificate password",
  "settings.eet.certificate.testBadge": "Test certificate",
  "settings.eet.certificate.title": "Cash-register certificate",
  "settings.eet.certificate.validTo": "Valid until {date}",
  "settings.eet.enabled.description":
    "Only payments received after you turn this on are reported.",
  "settings.eet.enabled.incomplete":
    "EET cannot be turned on until the certificate and the establishment number are set.",
  "settings.eet.enabled.label": "Report sales to EET",
  "settings.eet.enabled.missing": "To turn on EET, add {missing}.",
  "settings.eet.certificateScreen.another": "Choose a different file",
  "settings.eet.certificateScreen.current": "Current certificate",
  "settings.eet.certificateScreen.eicCheck": "Is this your tax ID?",
  "settings.eet.certificateScreen.lead":
    "The cash register certificate from MOJE daně (a .p12 file) and its password.",
  "settings.eet.certificateScreen.load": "Load",
  "settings.eet.certificateScreen.new": "New certificate",
  "settings.eet.certificateScreen.noCertificate": "Create a certificate first",
  "settings.eet.certificateScreen.otherDevice": "From another device",
  "settings.eet.certificateScreen.save": "Save",
  "settings.eet.certificateScreen.thisDevice": "From this device",
  "settings.eet.certificateScreen.title": "Certificate",
  "settings.eet.certificateScreen.trial": "Just try it out",
  "settings.eet.certificateScreen.validUntil": "until {date}",
  "settings.eet.help.certificate.missingTab":
    "Can't see the tab? On the home page, tap {button}.",
  "settings.eet.help.certificate.title": "Cash register certificate",
  "settings.eet.help.certificate.continue": "I have it, continue",
  "settings.eet.help.login.title": "Logging in to MOJE daně",
  "settings.eet.help.more": "More",
  "settings.eet.help.otherDevice.title": "Certificate from another device",
  "settings.eet.help.start": "Getting started",
  "settings.eet.help.title": "Help",
  "settings.eet.help.trial.description":
    "{appName} uses one of the tax administration's official test certificates and sends sales to its test environment, where nothing counts as reported. You go live later with your own certificate.",
  "settings.eet.help.trial.title": "Trying it out",
  "settings.eet.help.unit.title": "Establishment",
  "settings.eet.transfer.code": "Type the code on the other device",
  "settings.eet.transfer.connecting": "Connecting to the other device…",
  "settings.eet.transfer.description":
    "On a computer or another phone, open {address} and put the certificate there with its password. The page shows a QR code: scan it with this phone.",
  "settings.eet.transfer.restart": "Start over",
  "settings.eet.transfer.scan": "Scan QR code",
  "settings.eet.transfer.waiting": "Waiting for the certificate",
  "settings.eet.environment.description": "Where {appName} sends sales.",
  "settings.eet.environment.playground.description":
    "Only for trying it out. Nothing is reported to the tax administrator.",
  "settings.eet.environment.playground.title": "Trial",
  "settings.eet.environment.production.description":
    "Sales are reported to the tax administrator.",
  "settings.eet.environment.production.title": "Live",
  "settings.eet.environment.productionUnavailable":
    "Live reporting is not available in this version of {appName} yet.",
  "settings.eet.environment.sandboxConfirm.cancel": "Cancel",
  "settings.eet.environment.sandboxConfirm.confirm": "Switch to the trial",
  "settings.eet.environment.sandboxConfirm.description":
    "Sales will be sent only to the EET test environment. They will not be reported to the tax administrator.",
  "settings.eet.environment.sandboxConfirm.title": "Switch EET to the trial?",
  "settings.eet.environment.saved": "Environment saved",
  "settings.eet.environment.testCertificateBlocksProduction":
    "Upload your own certificate before going live.",
  "settings.eet.environment.title": "Environment",
  "settings.eet.environment.heading": "Where sales are sent",
  "settings.eet.establishment.description":
    "The establishment number assigned in MOJE daně.",
  "settings.eet.establishment.invalid":
    "Enter a whole number without leading zeros.",
  "settings.eet.establishment.label": "Establishment number",
  "settings.eet.gap.certificate": "a cash-register certificate",
  "settings.eet.gap.certificateExpired": "a certificate that has not expired",
  "settings.eet.gap.establishment": "the establishment number",
  "settings.eet.gap.pair": "{first} and {second}",
  "settings.eet.log.code": "code {code}",
  "settings.eet.log.empty.description":
    "Nothing was sent to EET in this period.",
  "settings.eet.log.empty.payment": "Nothing was sent to EET for this payment.",
  "settings.eet.log.empty.title": "No requests",
  "settings.eet.log.export": "Export to CSV",
  "settings.eet.log.exportDialog.cancel": "Cancel",
  "settings.eet.log.exportDialog.count": "Requests",
  "settings.eet.log.exportDialog.failed": "The export failed.",
  "settings.eet.log.exportDialog.file": "File",
  "settings.eet.log.exportDialog.period": "Period",
  "settings.eet.log.exportDialog.saved": "Exported.",
  "settings.eet.log.exportDialog.submit": "Export",
  "settings.eet.log.exportDialog.withXml":
    "Attach the request and response XML",
  "settings.eet.log.exportDialog.withXml.off":
    "An overview without XML. The file will be about {size}.",
  "settings.eet.log.exportDialog.withXml.on":
    "To prove what was sent in a dispute. The file will be about {size}.",
  "settings.eet.log.exportDialog.withXml.tooMany":
    "XML can be attached to at most {max} requests. Choose a shorter period.",
  "settings.eet.log.filter.remove": "Remove the filter {name}",
  "settings.eet.log.kind.extra": "Extra payment · {title}",
  "settings.eet.log.kind.reversal": "Reversal · refund of {title}",
  "settings.eet.log.kind.sale": "Sale · {title}",
  "settings.eet.log.kind.testSale": "Test sale",
  "settings.eet.log.kind.verification": "Verification message",
  "settings.eet.log.state.accepted": "Accepted",
  "settings.eet.log.state.rejected": "Rejected",
  "settings.eet.log.state.retry": "Try again",
  "settings.eet.log.state.unanswered": "No valid answer",
  "settings.eet.log.state.unfinished": "No result",
  "settings.eet.log.state.unsent": "Not sent",
  "settings.eet.log.state.verified": "Verified",
  "settings.eet.log.submission.first": "first",
  "settings.eet.log.submission.repeat": "repeat",
  "settings.eet.log.summary":
    "Requests: {total} · accepted: {confirmed} · unconfirmed: {unconfirmed}",
  "settings.eet.log.sync.label": "Sync the log between devices",
  "settings.eet.log.sync.off":
    "Only this technical record of what went to EET and back. Sales, their FIK and the state of their reporting sync always. Usually not needed: each device keeps its own log. Turn it on only to look into an EET problem from another device.",
  "settings.eet.log.sync.on":
    "Every device sees every device's EET requests. The log goes to the account's backends, about 9 kB per request, hundreds of MB a year for a busy business. Usually not needed: sales and their FIK sync without it.",
  "settings.eet.log.title": "EET request log",
  "settings.eet.log.section": "Technical records",
  "settings.eet.log.description": "What was sent and what EET answered",
  "settings.eet.nav.off": "Off",
  "settings.eet.nav.production": "On",
  "settings.eet.nav.sandbox": "Trial",
  "settings.eet.officialTest.description":
    "In the trial you can use one of the tax administrator's official test certificates instead of a file.",
  "settings.eet.officialTest.loading":
    "Downloading the official test certificates…",
  "settings.eet.officialTest.show": "Use an official test certificate",
  "settings.eet.officialTest.single": "Official test certificate",
  "settings.eet.officialTest.title": "Official test certificates",
  "settings.eet.officialTest.unavailable.description":
    "They could not be downloaded right now. Import a certificate file instead.",
  "settings.eet.officialTest.unavailable.title":
    "Official test certificates are unavailable",
  "settings.eet.officialTest.use": "Use test certificate {name}",
  "settings.eet.officialTest.useShort": "Use",
  "settings.eet.reporting.description":
    "Reports every payment received on this account to the Czech EET 2.0 system. A payment stays paid even when EET is unavailable.",
  "settings.eet.reporting.title": "Sales reporting",
  "settings.eet.test.connection": "Test connection",
  "settings.eet.test.description":
    "Checks the configuration without taking a payment. Nothing sent from here is recorded as a sale.",
  "settings.eet.test.errorCode": "Error {code}: {message}",
  "settings.eet.test.outcome.accepted": "EET confirmed the test sale.",
  "settings.eet.test.outcome.failed": "EET did not accept the message.",
  "settings.eet.test.outcome.verified": "EET accepted the test message.",
  "settings.eet.test.pok": "POK: {pok}",
  "settings.eet.test.rawRequest": "Request",
  "settings.eet.test.rawResponse": "Response",
  "settings.eet.test.sale": "Send test sale",
  "settings.eet.test.sale.title": "Test sale",
  "settings.eet.test.sale.description":
    "Checks the whole way up to EET's confirmation",
  "settings.eet.test.sale.send": "Send",
  "settings.eet.test.title": "Test",
  "settings.eet.productionFrom.description":
    "EET 2.0 goes live on {date}. Sales made before the chosen day are not reported. If EET starts sooner, choose an earlier day and verify the connection right away.",
  "settings.eet.productionFrom.label": "Start day",
  "settings.eet.productionFrom.reset": "Use the default day",
  "settings.eet.productionFrom.title": "Report live from",
  "settings.eet.productionStart.pending":
    "EET goes live on {date}. The connection will be verified once it runs.",
  "settings.eet.test.unavailable":
    "Set up the certificate and the establishment number first.",
  "settings.eet.overview.advanced.title": "Advanced",
  "settings.eet.overview.advanced.description":
    "Which payments are reported, the trial, the log",
  "settings.eet.overview.replaceCertificate": "Replace certificate",
  "settings.eet.overview.sandbox.description":
    "Sales go only to the test environment. Nothing is reported to the tax administrator.",
  "settings.eet.overview.sandbox.goLive": "Go live",
  "settings.eet.overview.sandbox.title": "You are trying EET out",
  "settings.eet.reports.allDescription":
    "Every sale and reversal for EET with its state, newest first.",
  "settings.eet.reports.attempt.confirmed": "{time} · confirmed",
  "settings.eet.reports.attempt.none": "Not sent yet",
  "settings.eet.reports.attempt.rejected": "{time} · rejected",
  "settings.eet.reports.attempt.retry": "{time} · no valid answer",
  "settings.eet.reports.attempt.unanswered": "{time} · no answer yet",
  "settings.eet.reports.columns.document": "Document",
  "settings.eet.reports.columns.lastAttempt": "Last attempt",
  "settings.eet.reports.columns.status": "Status",
  "settings.eet.reports.day.all": "Sales and reversals: {count}",
  "settings.eet.reports.day.count": "{count} waiting",
  "settings.eet.reports.description":
    "Sales and reversals EET has not confirmed yet. They are paid and go out again on their own.",
  "settings.eet.reports.empty": "No sales for EET yet.",
  "settings.eet.reports.filter.all": "All",
  "settings.eet.reports.filter.empty": "No such sale is waiting.",
  "settings.eet.reports.filter.overdue": "Overdue",
  "settings.eet.reports.filter.rejected": "Rejected",
  "settings.eet.reports.filter.waiting": "Waiting",
  "settings.eet.reports.reversal": "Reversal · {title}",
  "settings.eet.reports.show": "Show sales",
  "settings.eet.reports.title": "EET sales overview",
  "settings.eet.saleDetail.data": "Sale data",
  "settings.eet.saleDetail.notFound": "This sale is not on the device.",
  "settings.eet.saleDetail.notInLog":
    "The last request and response are not in this device's log.",
  "settings.eet.saleDetail.title": "EET report",
  "settings.eet.portal.activate": "AKTIVOVAT",
  "settings.eet.portal.activateEet": "AKTIVOVAT EET",
  "settings.eet.portal.answerYes": "Ano",
  "settings.eet.portal.certificateLabel": "Označení certifikátu",
  "settings.eet.portal.certificates": "POKLADNÍ CERTIFIKÁTY",
  "settings.eet.portal.createCertificate": "VYTVOŘIT CERTIFIKÁT",
  "settings.eet.portal.download": "ZOBRAZIT HESLO A STÁHNOUT CERTIFIKÁT",
  "settings.eet.portal.email": "E-mail pro zasílání upozornění",
  "settings.eet.portal.finish": "DOKONČIT",
  "settings.eet.portal.finishUnit": "DOKONČIT A PŘIDAT",
  "settings.eet.portal.fixedUnit": "Pevná provozovna",
  "settings.eet.portal.later": "VYŘÍDÍM POZDĚJI",
  "settings.eet.portal.mobileUnit": "Mobilní provozovna",
  "settings.eet.portal.newCertificate": "VYTVOŘIT NOVÝ POKLADNÍ CERTIFIKÁT",
  "settings.eet.portal.newUnit": "NOVÁ EVIDENČNÍ JEDNOTKA",
  "settings.eet.portal.salesQuestion":
    "Jsou v evidenční jednotce uskutečňovány evidované tržby?",
  "settings.eet.portal.salesTab": "EVIDENCE TRŽEB",
  "settings.eet.portal.searchRegister": "VYHLEDAT V REGISTRU",
  "settings.eet.portal.select": "VYBRAT",
  "settings.eet.portal.understand": "ROZUMÍM",
  "settings.eet.setup.activate.description":
    "On the portal you confirm once that you are starting to report. Three taps are enough.",
  "settings.eet.setup.activate.missing.description":
    "You may have postponed the activation. It is on the {tab} tab, next to the magnifier.",
  "settings.eet.setup.activate.missing.title": "Can't see the button?",
  "settings.eet.setup.activate.step1": "On the home page, tap {button}.",
  "settings.eet.setup.activate.step2":
    "Confirm it again in the window with {button}.",
  "settings.eet.setup.activate.step3": "Close the notice with {button}.",
  "settings.eet.setup.activate.title": "Turn on sales reporting",
  "settings.eet.setup.certificate.description":
    "{appName} signs every sale with the certificate. It is free and valid for a year.",
  "settings.eet.setup.certificate.emailWarning":
    "It cannot be added later. A notice comes to it before the certificate expires.",
  "settings.eet.setup.certificate.later":
    "Using the portal on another device and want the certificate here? Tap {button} and download it on this device. It waits 30 days on the portal.",
  "settings.eet.setup.certificate.step1":
    "On the {tab} tab, open {tile} and tap {button}.",
  "settings.eet.setup.certificate.step2": "Fill in {field}.",
  "settings.eet.setup.certificate.step3": "In {field}, paste:",
  "settings.eet.setup.certificate.step4":
    "Tap {create}, wait about 30 seconds, then tap {download}.",
  "settings.eet.setup.certificate.step5":
    "The file downloads by itself. Copy the password with the icon next to it, tick the confirmation and tap {finish}.",
  "settings.eet.setup.certificate.where.otherDevice.title": "On another device",
  "settings.eet.setup.certificate.where.thisDevice.title": "On this device",
  "settings.eet.setup.computer.code.description":
    "That confirms you are sending the certificate from your own computer.",
  "settings.eet.setup.computer.code.title": "Type the code on the computer",
  "settings.eet.setup.computer.code.waiting":
    "Waiting for the certificate from the computer",
  "settings.eet.setup.computer.connecting": "Connecting to the computer…",
  "settings.eet.setup.computer.description":
    "On the computer, open this address:",
  "settings.eet.setup.computer.failed.cancelled":
    "The sending was cancelled on the computer.",
  "settings.eet.setup.computer.failed.codeMismatch":
    "The code was typed wrong three times on the computer.",
  "settings.eet.setup.computer.failed.conflict":
    "More than one device answered the code, so the sending was stopped for safety.",
  "settings.eet.setup.computer.failed.invalid":
    "The computer sent something that is not a certificate. Nothing was saved.",
  "settings.eet.setup.computer.failed.network":
    "Could not reach the transfer server. Check the internet connection.",
  "settings.eet.setup.computer.failed.timeout":
    "The computer did not finish sending in time.",
  "settings.eet.setup.computer.failed.title": "Sending stopped",
  "settings.eet.setup.computer.scan": "Scan the QR from a computer",
  "settings.eet.setup.computer.scanInstructions":
    "Point the camera at the QR code on the computer's screen.",
  "settings.eet.setup.computer.secure":
    "The certificate travels encrypted straight to this phone. The computer gets no access to your account.",
  "settings.eet.setup.computer.step1":
    "Drop the downloaded file onto the page and paste the password.",
  "settings.eet.setup.computer.step2":
    "The page shows a QR code. Scan it with the button below.",
  "settings.eet.setup.computer.step3":
    "This phone shows a six-digit code. Type it on the computer.",
  "settings.eet.setup.computer.title": "Send the certificate from a computer",
  "settings.eet.setup.copied": "Copied",
  "settings.eet.setup.copy": "Copy",
  "settings.eet.setup.copyFailed": "Could not copy.",
  "settings.eet.setup.done": "Done, continue",
  "settings.eet.setup.enable.action": "Turn on sales reporting",
  "settings.eet.setup.enable.verify.failed":
    "The check did not get through: {message}",
  "settings.eet.setup.enable.verify.fixUnit": "Fix the number",
  "settings.eet.setup.enable.verify.ok":
    "The check passed. The certificate and the establishment number are in order.",
  "settings.eet.setup.enable.verify.warning.clock":
    "The phone's clock is off. Turn on automatic date and time in the phone's settings.",
  "settings.eet.setup.enable.verify.warning.eic":
    "The tax ID in the certificate does not match. Upload this business's certificate.",
  "settings.eet.setup.enable.verify.warning.other":
    "The tax administration warns: {message} ({code})",
  "settings.eet.setup.enable.verify.warning.unit":
    "The tax administration accepted the message, but the establishment number does not look like one from MOJE daně.",
  "settings.eet.setup.intro.details": "Details on eet.gov.cz",
  "settings.eet.setup.intro.device.description":
    "The portal works on either. The certificate is free.",
  "settings.eet.setup.intro.device.title": "A phone or a computer",
  "settings.eet.setup.intro.eetOff":
    "Flat-rate taxpayers in the 1st band can sign up for EET OFF by 11 January 2027 and do not have to report.",
  "settings.eet.setup.intro.login.description":
    "Bank identity, eObčanka, Mobilní klíč or a data box",
  "settings.eet.setup.intro.login.title": "A login to MOJE daně",
  "settings.eet.setup.intro.needs": "What you need",
  "settings.eet.setup.intro.scope":
    "From 1 January 2027, payments taken in person or at your premises are reported: cash, card and QR payments alike. Payments taken only remotely (an e-shop) are not.",
  "settings.eet.setup.intro.start": "Start",
  "settings.eet.setup.intro.time.description":
    "Logging in to the portal for the first time may take up to 48 hours to activate",
  "settings.eet.setup.intro.time.title": "About 10 minutes",
  "settings.eet.setup.intro.title": "Do I have to report sales?",
  "settings.eet.setup.intro.trial": "Try it out first",
  "settings.eet.setup.intro.trialFailed":
    "The test certificates could not be loaded. Try again later.",
  "settings.eet.setup.intro.trialNote":
    "A trial reports to the tax administration's test environment only.",
  "settings.eet.setup.login.description":
    "The tax administration issues the establishment number and the certificate on its portal. This guide takes you through it step by step.",
  "settings.eet.setup.login.step1":
    "On the portal, choose how to log in: bank identity, eObčanka, Mobilní klíč or a data box.",
  "settings.eet.setup.login.step2":
    "Do you see {button}? Your tax box is not active yet. Tap it.",
  "settings.eet.setup.login.wait":
    "Activation takes up to 48 hours. Once it is done, come back here: {appName} remembers where you left off.",
  "settings.eet.setup.phone.change": "Change",
  "settings.eet.setup.phone.description":
    "Pick the downloaded file and paste the password you copied on the portal.",
  "settings.eet.setup.phone.passwordHint":
    "Once the certificate is saved, the password is cleared from the clipboard.",
  "settings.eet.setup.phone.paste": "Paste",
  "settings.eet.setup.phone.pick": "Choose file",
  "settings.eet.setup.phone.title": "Upload the certificate",
  "settings.eet.setup.phone.upload": "Upload certificate",
  "settings.eet.setup.phone.wrongPassword":
    "The password does not fit this file. Copy it from the portal again with the icon next to it.",
  "settings.eet.setup.portal.host": "mojedane.gov.cz",
  "settings.eet.setup.portal.name": "MOJE daně",
  "settings.eet.setup.portal.open": "Open",
  "settings.eet.setup.result.check":
    "Is this your tax ID? If not, you downloaded another taxpayer's certificate.",
  "settings.eet.setup.result.continue": "Continue",
  "settings.eet.setup.result.eic": "Tax ID",
  "settings.eet.setup.result.label": "Label",
  "settings.eet.setup.result.title": "The certificate is in order",
  "settings.eet.setup.result.validTo": "Valid until",
  "settings.eet.setup.unit.description":
    "An establishment is your premises. The portal gives it a number, which you copy here.",
  "settings.eet.setup.unit.fixed": "for a café, bistro or shop",
  "settings.eet.setup.unit.hint":
    "It is in the list of establishments on the {tab} tab.",
  "settings.eet.setup.unit.mobile": "for a stall or a food truck",
  "settings.eet.setup.unit.save": "Save and continue",
  "settings.eet.setup.unit.step1": "On the {tab} tab, tap {button}.",
  "settings.eet.setup.unit.step2": "Type of establishment:",
  "settings.eet.setup.unit.step3":
    "Main business activity: start typing and pick from the list.",
  "settings.eet.setup.unit.step4":
    "The name is optional. You can paste this one:",
  "settings.eet.setup.unit.step5":
    "To the question “{question}”, answer {answer}.",
  "settings.eet.setup.unit.step6":
    "Find the address with {search} and {select}. Finish with {finish}.",
  "settings.eet.setup.unit.warning":
    "A number from MOJE daně has at least two digits and ends in 1 to 4. Check it; you can still save it.",
  "settings.eet.tip.business.description":
    "The whole payment is reported, tip included.",
  "settings.eet.tip.business.title": "Tips belong to the business",
  "settings.eet.tip.description":
    "Whether a tip is part of the reported sale depends on who it belongs to. A tip that is the business's income must be reported by law. A tip that belongs to employees does not have to be. A change applies to payments received from then on.",
  "settings.eet.tip.employees.description":
    "The payment is reported without the tip.",
  "settings.eet.tip.employees.title": "Tips belong to employees",
  "settings.eet.tip.label": "Tips belong to",
  "settings.eet.tip.note":
    "A compulsory cover charge or service charge is not a tip. Charge it as an ordinary item on the bill, and it is always part of the sale.",
  "settings.eet.tip.title": "Tips",
  "settings.eet.certificate.expiredOn": "expired {date}",
  "settings.eet.certificate.upload": "Upload",
  "settings.eet.certificate.validUntil": "valid until {date}",
  "settings.eet.certificate.test": "test",
  "settings.eet.portal.title": "From the MOJE daně portal",
  "settings.eet.portal.where": "Where do I find them?",
  "settings.eet.connection.title": "Connection to EET",
  "settings.eet.connection.test": "Test",
  "settings.eet.connection.testing": "Checking",
  "settings.eet.connection.never": "Not verified yet",
  "settings.eet.connection.lastVerified": "Last verified {when}",
  "settings.eet.connection.lastTried": "Last tried {when}",
  "settings.eet.connection.result.verified": "Verified",
  "settings.eet.connection.result.warning": "With a warning",
  "settings.eet.connection.result.unanswered": "No answer",
  "settings.eet.connection.result.rejected": "Rejected",
  "settings.eet.connection.details": "Details",
  "settings.eet.partial.change": "Change",
  "settings.eet.partial.noDocument": "no document",
  "settings.eet.partial.none": "No payment is reported",
  "settings.eet.partial.title": "Not every payment is reported",
  "settings.eet.enabled.startsOn": "Sales will be sent from {date}.",
  "settings.eet.establishment.empty": "Enter",
  "settings.eet.status.checkUnit":
    "Check the establishment number from MOJE daně.",
  "settings.eet.status.verifyAgain": "Check again",
  "settings.eet.status.expired.description":
    "The certificate expired on {date}.",
  "settings.eet.status.expired.title": "Sales are not reported",
  "settings.eet.status.reporting.title": "EET is working",
  "settings.eet.status.reporting.description":
    "Sales are sent to the tax administrator.",
  "settings.eet.status.reporting.startsOn":
    "Sales will be reported to EET from {date}.",
  "settings.eet.status.scheduled.title": "All set",
  "settings.eet.status.none.title": "EET is not set up yet",
  "settings.eet.status.none.description":
    "Add {missing}. Then switch reporting on.",
  "settings.eet.status.unanswered.off": "Test the connection again in a while.",
  "settings.eet.status.unanswered.title": "EET is not answering now",
  "settings.eet.status.unanswered.description":
    "Keep taking payments. The sales are sent by themselves once EET answers.",
  "settings.eet.status.ready.title": "Ready to switch on",
  "settings.eet.status.ready.description":
    "The certificate and the establishment number are in place. Just switch reporting on.",
  "settings.eet.status.newCertificate": "Upload a new certificate",
  "settings.eet.status.otherCertificate": "Upload a different certificate",
  "settings.eet.status.unconfirmed.description":
    "The payments are paid. The sales are sent again by themselves.",
  "settings.eet.status.unconfirmed.title": "Sales waiting for EET: {count}",
  "settings.eet.status.verification.title":
    "The test message did not get through",
  "settings.eet.status.verification.unit.title":
    "Check the establishment number",
  "settings.eet.status.verification.certificate.title": "Check the certificate",
  "settings.eet.status.verification.clock.title": "Check the phone's clock",
  "settings.eet.tip.business.short": "Business",
  "settings.eet.tip.employees.short": "Employees",
  "settings.eet.tip.explain": "What this means",
  "settings.eet.title": "EET",
  "settings.eet.unconfirmed.description": "Sales EET has not confirmed yet.",
  "settings.eet.unconfirmed.empty": "EET has confirmed every sale.",
  "settings.eet.unconfirmed.reversal": "Reversal {amount}",
  "settings.eet.unconfirmed.title": "Unconfirmed sales",
  "settings.evoluExport.action": "Export",
  "settings.evoluExport.action.pending": "Exporting...",
  "settings.evoluExport.confirm.description":
    "The export will be saved without redaction.",
  "settings.evoluExport.confirm.label":
    "I understand that the export may contain sensitive data.",
  "settings.evoluExport.database.app": "App database",
  "settings.evoluExport.description":
    "Export local Evolu databases for backup and support",
  "settings.evoluExport.destination.capacitor":
    "The file goes to the share sheet, where you choose where to send it.",
  "settings.evoluExport.destination.web":
    "Files will be downloaded by this browser.",
  "settings.evoluExport.format.description":
    "Each selected database is exported as a raw SQLite file.",
  "settings.evoluExport.format.sqlite": "SQLite",
  "settings.evoluExport.options.description":
    "Choose which local databases should be included.",
  "settings.evoluExport.options.format": "Format",
  "settings.evoluExport.options.title": "Export settings",
  "settings.evoluExport.status.createdAt": "Created at {createdAt}",
  "settings.evoluExport.status.error": "Export failed.",
  "settings.evoluExport.status.handedOff":
    "The share sheet was closed. Check that the file arrived before relying on this backup.",
  "settings.evoluExport.status.success": "Export completed.",
  "settings.evoluExport.status.title": "Export status",
  "settings.evoluExport.title": "Evolu Export",
  "settings.evoluExport.warning.businessData": "business data",
  "settings.evoluExport.warning.description":
    "Full database exports may contain data that grants access to funds, integrations, or private business history. Store exported files securely and share them only with trusted recipients.",
  "settings.evoluExport.warning.localConfiguration":
    "local app configuration and sync settings",
  "settings.evoluExport.warning.payments": "bills, payments, and transactions",
  "settings.evoluExport.warning.secrets":
    "wallet mnemonics, recovery phrases, and API tokens",
  "settings.evoluExport.warning.title": "Sensitive export",
  "settings.evoluExport.warning.walletMetadata": "wallet-related metadata",
  "settings.fiat.czk.title": "Czech koruna",
  "settings.fiat.eur.title": "Euro",
  "settings.fiat.usd.title": "US dollar",
  "settings.fiatBankAccount.advanced": "Advanced options",
  "settings.fiatBankAccount.currency.description":
    "Payments in this currency can use this bank account.",
  "settings.fiatBankAccount.currency.label": "Bank account currency",
  "settings.fiatBankAccount.enabled.label": "Enable fiat bank account",
  "settings.fiatBankAccount.form.description":
    "This app currently uses one deterministic fiat bank account.",
  "settings.fiatBankAccount.form.title": "Bank account details",
  "settings.fiatBankAccount.iban.description":
    "Enter a Czech account number such as 123456789/0100, or an IBAN. The saved value is normalized to IBAN.",
  "settings.fiatBankAccount.iban.format.bban": "Account number",
  "settings.fiatBankAccount.iban.format.iban": "IBAN",
  "settings.fiatBankAccount.iban.invalid":
    "Enter a valid IBAN or Czech account number.",
  "settings.fiatBankAccount.iban.label": "Account number or IBAN",
  "settings.fiatBankAccount.iban.required":
    "Enter your IBAN or account number, or turn bank transfer off.",
  "settings.fiatBankAccount.iban.unknownBank":
    "Unknown bank — we couldn't tell which bank this account belongs to",
  "settings.fiatBankAccount.qrFormat.description":
    "This format is shown first for bank QR payments.",
  "settings.fiatBankAccount.qrFormat.label": "Default QR format",
  "settings.fiatBankAccount.qrFormat.payBySquare1_0_0":
    "Pay by square 1.0 (Slovakia)",
  "settings.fiatBankAccount.qrFormat.payBySquare1_2_0":
    "Pay by square 1.2 (Slovakia)",
  "settings.fiatBankAccount.qrFormat.spayd": "SPAYD (Czechia)",
  "settings.fioPlugin.active.description":
    "When enabled, the plugin checks Fio Bank transactions for the fiat bank account.",
  "settings.fioPlugin.active.label": "Enable Fio plugin",
  "settings.fioPlugin.description":
    "Configure Fio Bank transaction sync tokens",
  "settings.fioPlugin.form.description":
    "The plugin currently uses the deterministic fiat bank account.",
  "settings.fioPlugin.form.title": "Basic settings",
  "settings.fioPlugin.interval.description":
    "How often the plugin should check for new transactions.",
  "settings.fioPlugin.interval.invalid":
    "Enter a whole number greater than zero.",
  "settings.fioPlugin.interval.label": "Seconds between checks",
  "settings.fioPlugin.lastSyncedDate.description":
    "Local sync pointer. If no pointer exists yet, yesterday is used.",
  "settings.fioPlugin.lastSyncedDate.invalid": "Enter a valid date.",
  "settings.fioPlugin.lastSyncedDate.label": "Last synced date",
  "settings.fioPlugin.nativeRuntimeWarning.description":
    "Fio banka doesn't let a browser call its API, so automatic Fio payment checks don't run here. Allow the proxy for connected services in the privacy settings, or use the {appName} mobile app.",
  "settings.fioPlugin.nativeRuntimeWarning.title": "Fio needs the proxy here",
  "settings.fioPlugin.syncLookbackDays.description":
    "How many days before the last local sync pointer should be checked again.",
  "settings.fioPlugin.syncLookbackDays.invalid":
    "Enter a whole number greater than zero.",
  "settings.fioPlugin.syncLookbackDays.label": "Sync lookback days",
  "settings.fioPlugin.notFioIbanShort": "Not a Fio banka account.",
  "settings.fioPlugin.notFioIbanWarning":
    "This IBAN is not a Fio banka account, so the plugin will not find its payments.",
  "settings.fioPlugin.title": "Fio Plugin",
  "settings.fioPlugin.token.description":
    "Leave empty to update only basic settings.",
  "settings.fioPlugin.token.invalid": "Enter a token up to 255 characters.",
  "settings.fioPlugin.token.label": "Fio API token",
  "settings.fioPlugin.token.required":
    "The first token is required when creating the plugin.",
  "settings.fioPlugin.tokens.active": "Active",
  "settings.fioPlugin.tokens.add.description":
    "Saved on its own, so the settings above can be changed without rewriting it. The sync job rotates through every saved token.",
  "settings.fioPlugin.tokens.add.saved": "Fio API token added.",
  "settings.fioPlugin.tokens.add.submit": "Add token",
  "settings.fioPlugin.tokens.add.title": "Add a token",
  "settings.fioPlugin.tokens.description":
    "Stored tokens are used when checking account transactions.",
  "settings.fioPlugin.tokens.empty": "No tokens saved.",
  "settings.fioPlugin.tokens.item": "Fio API token",
  "settings.fioPlugin.tokens.remove": "Remove",
  "settings.fioPlugin.tokens.remove.confirm.title": "Remove the token?",
  "settings.fioPlugin.tokens.remove.confirm.description":
    "The sync stops using the token {token}. To use it again, add it again.",
  "settings.fioPlugin.tokens.remove.confirm.confirm": "Remove",
  "settings.fioPlugin.tokens.remove.confirm.cancel": "Cancel",
  "settings.fioPlugin.tokens.title": "Tokens",
  "settings.monetaPlugin.title": "MONETA Plugin",
  "settings.monetaPlugin.description":
    "Confirm transfers to a MONETA Money Bank account automatically",
  "settings.monetaPlugin.status.on": "On",
  "settings.monetaPlugin.status.off": "Off",
  "settings.monetaPlugin.nativeRuntimeWarning.title":
    "MONETA needs the proxy here",
  "settings.monetaPlugin.nativeRuntimeWarning.description":
    "MONETA doesn't let a browser call its API. Allow the proxy for connected services in the privacy settings, or connect the token in the {appName} mobile app; this terminal then sees the confirmed payments as well.",
  "settings.monetaPlugin.notMonetaIbanWarning":
    "The fiat bank account is not a MONETA Money Bank account (bank code 0600), so there is nothing to connect.",
  "settings.monetaPlugin.connect.title": "Connect a token",
  "settings.monetaPlugin.connect.replaceTitle": "Connect another token",
  "settings.monetaPlugin.connect.description":
    'Create the token in MONETA Internet Banka under Nastavení › Správa API tokenů, with the rights "Pasivní – pouze náhled". {appName} checks with the bank that the token sees this account.',
  "settings.monetaPlugin.connect.submit": "Connect",
  "settings.monetaPlugin.connect.saved": "MONETA token connected.",
  "settings.monetaPlugin.connect.error.unauthorized":
    "The bank refused the token. Check that it is copied whole and has not been revoked.",
  "settings.monetaPlugin.connect.error.accountNotVisible":
    "The token works, but it does not see the account {iban}. Create it for that account.",
  "settings.monetaPlugin.connect.error.rateLimited":
    "The token has used up today's requests to the bank. Try again tomorrow.",
  "settings.monetaPlugin.connect.error.unreachable":
    "The bank is not answering. Check the connection and try again.",
  "settings.monetaPlugin.connect.error.unexpected":
    "The bank answered in an unexpected way. Try again later.",
  "settings.monetaPlugin.token.label": "MONETA API token",
  "settings.monetaPlugin.token.required":
    "Paste the token from Internet Banka.",
  "settings.monetaPlugin.connected.title": "Connected account",
  "settings.monetaPlugin.connected.iban": "Account",
  "settings.monetaPlugin.connected.token": "Token",
  "settings.monetaPlugin.connected.ibanMismatch":
    "The token was connected for the account {iban}, not the current fiat bank account. Connect a token for the current account.",
  "settings.monetaPlugin.settings.title": "Sync settings",
  "settings.monetaPlugin.active.label": "Confirm payments automatically",
  "settings.monetaPlugin.active.description":
    "Checks the account for incoming transfers in the background and while a payment waits.",
  "settings.monetaPlugin.interval.label": "Seconds between background checks",
  "settings.monetaPlugin.interval.description":
    "A waiting payment is checked every few seconds regardless of this.",
  "settings.monetaPlugin.interval.invalid":
    "Enter a whole number of at least 60.",
  "settings.monetaPlugin.interval.estimate":
    "About {calls} requests a day per device, of the {limit} the bank allows for all devices together.",
  "settings.monetaPlugin.lastSyncedDate.label": "Last synced date",
  "settings.monetaPlugin.lastSyncedDate.description":
    "Where the background sync continues from. Without it, the last two months are read.",
  "settings.monetaPlugin.lastSyncedDate.invalid": "Enter a valid date.",
  "settings.monetaPlugin.disconnect.action": "Disconnect",
  "settings.monetaPlugin.disconnect.confirm.title": "Disconnect MONETA?",
  "settings.monetaPlugin.disconnect.confirm.description":
    "{appName} stops using the token on every device and stops confirming transfers. Payments already confirmed stay as they are. The token stays in the encrypted sync history, so revoke it in MONETA Internet Banka as well.",
  "settings.monetaPlugin.disconnect.confirm.confirm": "Disconnect",
  "settings.monetaPlugin.disconnect.confirm.cancel": "Cancel",
  "settings.keypadTiles.title": "Keypad tiles",
  "settings.keypadTiles.description":
    "Tiles under the keypad sell the amount typed as their item, under its name, VAT rate and business activity.",
  "settings.keypadTiles.value.builtIn": "Default",
  "settings.keypadTiles.add": "Add tile",
  "settings.keypadTiles.reorder.aria": "Drag {name} to reorder",
  "settings.keypadTiles.moveUp.aria": "Move {name} up",
  "settings.keypadTiles.moveDown.aria": "Move {name} down",
  "settings.keypadTiles.reset": "Restore default tiles",
  "settings.keypadTiles.reset.confirm.title": "Restore default tiles?",
  "settings.keypadTiles.reset.confirm.description":
    "The items leave the keypad and stay in the catalog.",
  "settings.keypadTiles.reset.confirm.confirm": "Restore",
  "settings.keypadTiles.reset.confirm.cancel": "Cancel",
  "settings.keypadTiles.more": "More options",
  "settings.keypadTiles.new.title": "New tile",
  "settings.keypadTiles.edit.title": "Edit tile",
  "settings.keypadTiles.name.label": "Name",
  "settings.keypadTiles.name.invalid": "Enter a name.",
  "settings.keypadTiles.rate.label": "VAT rate",
  "settings.keypadTiles.rate.required": "Choose a VAT rate.",
  "settings.keypadTiles.save": "Save",
  "settings.keypadTiles.delete": "Delete tile",
  "settings.keypadTiles.delete.confirm.title": "Delete the tile {name}?",
  "settings.keypadTiles.delete.confirm.description":
    "The tile leaves the keypad and its item the catalog.",
  "settings.keypadTiles.delete.confirm.lastDescription":
    "The tile leaves the keypad and its item the catalog. With no tile of your own left, the keypad offers the default tiles again.",
  "settings.keypadTiles.delete.confirm.confirm": "Delete",
  "settings.keypadTiles.delete.confirm.cancel": "Cancel",
  "settings.generalItems.title": "Item types",
  "settings.homeScreen.atLeastOneMode":
    "Keep at least one mode on — the home screen needs something to show.",
  "settings.homeScreen.keypadTiles.numpadOff":
    "Tiles show only in the {mode} mode. Turn it on above.",
  "settings.homeScreen.modes.description":
    "Choose which views the home screen lets you switch between. With just one on, the switch disappears.",
  "settings.homeScreen.modes.title": "Modes",
  "settings.homeScreen.numpad.description":
    "Type an amount and charge it straight away.",
  "settings.homeScreen.pos.description":
    "Tables and open bills, charged from the catalog.",
  "settings.homeScreen.title": "Home screen",
  "catalog.items.add": "Add item",
  "catalog.items.category.all": "All",
  "catalog.items.category.uncategorized": "Uncategorized",
  "catalog.items.delete": "Delete item",
  "catalog.items.delete.confirm.cancel": "Cancel",
  "catalog.items.delete.confirm.confirm": "Delete",
  "catalog.items.delete.confirm.description":
    "Bills and payments that already used {name} keep their own copy, but it will no longer be available to add to new ones.",
  "catalog.items.delete.confirm.title": "Delete {name}?",
  "catalog.items.description": "Manage products and services you sell",
  "catalog.items.empty.description":
    "Add the products or services you sell so you can quickly add them to a bill.",
  "catalog.items.empty.title": "No items yet",
  "catalog.items.emptySearch": "No items match your search.",
  "catalog.items.form.card.description":
    "Name, price and optional description shown when adding this item to a bill.",
  "catalog.items.form.card.title": "Details",
  "catalog.items.form.cancel": "Cancel",
  "catalog.items.form.category.label": "Category",
  "catalog.items.form.category.none": "No category",
  "catalog.items.form.currency.label": "Currency",
  "catalog.items.form.done": "Done",
  "catalog.items.form.customName.description":
    "The till offers the name for editing at every sale.",
  "catalog.items.form.customName.label": "Custom name",
  "catalog.items.form.customPrice.description":
    "The till asks for the price of one unit at every sale.",
  "catalog.items.form.customPrice.label": "Custom price",
  "catalog.items.form.customUnitQuantity.description":
    "The till asks for the quantity at every sale.",
  "catalog.items.form.customUnitQuantity.label": "Custom quantity",
  "catalog.items.form.favorite.label": "Favorite",
  "catalog.items.form.favorite.description":
    "Offered among the favorites when you sell.",
  "catalog.items.form.keypadTile.note": "This item is a keypad tile.",
  "catalog.items.form.keypadTile.leaves": "The item leaves the keypad.",
  "catalog.items.form.description.invalid":
    "Description is too long (255 characters max).",
  "catalog.items.form.description.label": "Description",
  "catalog.items.form.description.placeholder": "Optional",
  "catalog.items.form.discount.description":
    "Taken off the bill. It has no VAT rate: it is spread over the bill's goods in proportion to their prices.",
  "catalog.items.form.discount.existing":
    "This item is a discount: the amount is taken off the bill. Whether an item is a discount is set only when it is added.",
  "catalog.items.form.discount.label": "Discount",
  "catalog.items.form.internalDescription.invalid":
    "Internal description is too long (255 characters max).",
  "catalog.items.form.internalDescription.label": "Internal description",
  "catalog.items.form.internalDescription.placeholder":
    "Optional — visible only to staff",
  "catalog.items.form.internalName.hint":
    "Shown to staff instead of the public name. Customers still see the public name and description on the bill.",
  "catalog.items.form.internalName.invalid":
    "Internal name is too long (255 characters max).",
  "catalog.items.form.internalName.label": "Internal name",
  "catalog.items.form.internalName.placeholder":
    "Optional — shown to staff instead of the public name",
  "catalog.items.form.invalidId": "Invalid item id.",
  "catalog.items.form.name.invalid": "Enter a name.",
  "catalog.items.form.name.label": "Name",
  "catalog.items.form.name.placeholder": "e.g. Coffee",
  "catalog.items.form.notFound": "This item no longer exists.",
  "catalog.items.form.price.discountWithTaxRate": "A discount has no VAT rate.",
  "catalog.items.form.price.discountInvalid":
    "Enter the amount the discount takes off.",
  "catalog.items.form.price.invalid": "Enter a valid price.",
  "catalog.items.form.price.label": "Price",
  "catalog.items.form.price.missing": "Enter a price, or turn on Custom price.",
  "catalog.items.form.price.signChange":
    "A discount stays a discount and an item stays an item. Add a new item instead.",
  "catalog.items.form.price.withoutTaxRate":
    "Choose a VAT rate. With tax documents on, every item needs one.",
  "catalog.items.form.price.zeroWithoutTaxRate":
    "A free item needs a VAT rate. Pick one, or set a price.",
  "catalog.items.form.section.records": "Codes",
  "catalog.items.form.section.staff": "For staff",
  "catalog.items.form.save.create": "Add item",
  "catalog.items.form.saved.create": "Item added.",
  "catalog.items.form.scanCode.duplicate": "Already assigned to {name}.",
  "catalog.items.form.scanCode.invalid": "Enter a valid code.",
  "catalog.items.form.scanCode.label": "Scan code",
  "catalog.items.form.scanCode.placeholder": "e.g. 8594001234567",
  "catalog.items.form.scanCode.scan.aria": "Scan code",
  "catalog.items.form.sku.invalid": "SKU is too long (255 characters max).",
  "catalog.items.form.sku.label": "SKU",
  "catalog.items.form.sku.placeholder": "Optional",
  "catalog.items.form.taxRate.description":
    "Applies to bills and payments once this item is used. Manage rates in Settings › Tax rates.",
  "catalog.items.form.taxRate.label": "Tax rate",
  "catalog.items.form.taxRate.none": "No tax rate",
  "catalog.items.form.title.create": "Add item",
  "catalog.items.form.title.edit": "Edit item",
  "catalog.items.form.unit.description": "The price is for one unit.",
  "catalog.items.form.unit.label": "Unit",
  "catalog.items.form.unitQuantity.description":
    "How much one tap adds. Leave empty to add 1.",
  "catalog.items.form.unitQuantity.label": "Quantity",
  "catalog.items.form.unitQuantity.invalid":
    "Enter whole pieces, or up to three decimal places in any other unit.",
  "catalog.items.priceAtSale": "Price at sale",
  "catalog.items.onKeypad": "On the keypad",
  "catalog.items.search": "Search items...",
  "catalog.items.search.clear.aria": "Clear search",
  "catalog.items.title": "Items",
  "catalog.items.withoutTaxRate": "No VAT rate",
  "settings.language.locale.czech.title": "Czechia",
  "settings.language.locale.description":
    "Choose the regional format used for dates, numbers, and currencies.",
  "settings.language.locale.english.title": "United States",
  "settings.language.locale.slovak.title": "Slovakia",
  "settings.language.locale.vietnamese.title": "Vietnam",
  "settings.language.locale.title": "Regional format",
  "settings.language.mode.description":
    "Choose which language the app should use.",
  "settings.language.mode.title": "App language",
  "settings.language.title": "Language & Region",
  "settings.legalEntity.country.label": "Country",
  "settings.legalEntity.country.placeholder": "Select a country",
  "settings.legalEntity.currency.description":
    "The fiat currency used by default when creating payments.",
  "settings.legalEntity.currency.label": "Currency",
  "settings.legalEntity.description":
    "Your business's country, currency, and VAT status.",
  "settings.legalEntity.title": "Business",
  "settings.legalEntity.vatPayer.description":
    "Adds tax rates to catalog items.",
  "settings.legalEntity.vatPayer.label": "I am a VAT payer",
  "settings.documents.title": "Tax documents",
  "settings.documents.description":
    "What every document names as the seller. Entered once, for every device of the account.",
  "settings.documents.legalName": "Registered name",
  "settings.documents.legalNameAddition": "Addition to the name (optional)",
  "settings.documents.addressLine": "Street and number",
  "settings.documents.city": "Town",
  "settings.documents.postalCode": "Postal code",
  "settings.documents.registrationNumber": "Company ID (IČO)",
  "settings.documents.vatNumber": "VAT number (DIČ)",
  "settings.documents.registerEntry": "Register entry",
  "settings.documents.registerEntryDescription":
    "Every document prints it. A company enters its court, section and file, such as “C 123456 vedená u Městského soudu v Praze”. A sole trader enters the register that holds the trade.",
  "settings.documents.soleTrader": "Sole trader? Fill in:",
  "settings.documents.textInvalid": "Enter at most 255 characters.",
  "settings.documents.registrationNumberInvalid":
    "This IČO is not valid. An IČO has 8 digits and the last one checks the others.",
  "settings.documents.vatNumberInvalid":
    "A DIČ starts with CZ followed by 8 to 10 digits.",
  "settings.documents.missing": "Still missing: {values}",
  "settings.documents.switch": "Issue tax documents",
  "settings.documents.issuedFrom": "Documents are issued from {moment}.",
  "settings.documents.notIssued": "Documents are not issued.",
  "settings.documents.stillWaiting":
    "Payments still waiting for their document: {count}. Once documents are turned off, they are never issued.",
  "settings.documents.waitsForIdentity":
    "Documents are not issued until what is missing is filled in.",
  "settings.documents.fillInFirst": "Fill in what is missing first.",
  "settings.documents.switchOffFirst":
    "Switch documents off first. While they are on, every value they print has to stay filled in.",
  "settings.documents.vatNumberMissing":
    "The DIČ is missing. Fill it in before marking the business a VAT payer.",
  "settings.documents.switchOffToChange":
    "Switch documents off first. Only a Czech business in CZK issues them.",
  "settings.documents.switchOffToChangeRegistrationNumber":
    "Switch documents off first. While they are on, the IČO stays as it is.",
  "settings.documents.registrationNumberKept": "The IČO stays as it was.",
  "settings.documents.replaceRegistrationNumber.title": "Change the IČO?",
  "settings.documents.replaceRegistrationNumber.description":
    "The name, the registered office, the DIČ and the register entry belong to the business with the IČO {registrationNumber}. They will be cleared.",
  "settings.documents.replaceRegistrationNumber.confirm": "Change and clear",
  "settings.documents.replaceRegistrationNumber.cancel": "Keep",
  "settings.documents.registrationNumberFromEetCertificate":
    "The IČO comes from your EET certificate.",
  "settings.documents.aresReading": "Reading the business from ARES…",
  "settings.documents.aresFilled": "Filled in from ARES: {values}. Check them.",
  "settings.documents.aresMatches": "ARES holds the same values.",
  "settings.documents.aresUnknown":
    "ARES knows no business with this IČO. Fill in the values yourself.",
  "settings.documents.aresUnreachable":
    "ARES could not be read. Fill in the values yourself or try again.",
  "settings.documents.aresOffer": "ARES holds: {value}",
  "settings.documents.aresTake": "Use",
  "settings.documents.aresTakeAll": "Use everything from ARES",
  "settings.documents.aresReadAgain": "Read ARES again",
  "settings.business.aresVatPayer": "VAT payer",
  "settings.business.aresNotVatPayer": "not a VAT payer",
  "settings.business.aresSearchNameTooShort":
    "Type at least 3 characters of the name.",
  "settings.business.aresSearchTooBroad":
    "ARES found too many businesses. Type more of the name.",
  "settings.business.aresSearchNone": "ARES knows no business of that name.",
  "settings.business.title": "Business",
  "settings.business.company": "Company",
  "settings.business.countryAndCurrency": "Country and currency",
  "settings.business.countryAndCurrencyDescription":
    "Where the business is and the currency it sells in. They are not published.",
  "settings.business.lookupLabel": "Company ID (IČO) or company name",
  "settings.business.lookupDescription":
    "The name, registered office, DIČ, VAT status and register entry are filled in from the ARES register.",
  "settings.business.search": "Search ARES",
  "settings.business.searching": "Searching ARES…",
  "settings.business.fillByHand": "Fill in by hand",
  "settings.business.lookupPrivacy":
    "Only what you type goes to ARES, straight from this device. You can edit the values afterwards.",
  "settings.business.registrationNumberShort": "IČO {registrationNumber}",
  "settings.business.registeredOffice": "Registered office",
  "settings.business.valueMissing": "Missing",
  "settings.business.yes": "Yes",
  "settings.business.no": "No",
  "settings.business.edit": "Edit",
  "settings.business.loaded":
    "Loaded from ARES. Check that this is your business.",
  "settings.business.loadedConfirm": "That's right",
  "settings.business.notMine": "Not my business",
  "settings.business.aresDiffers": "ARES holds other values: {values}.",
  "settings.business.editTitle": "Company details",
  "settings.business.identification": "Identification",
  "settings.business.name": "Name",
  "settings.business.changeRegistrationNumber": "Change IČO",
  "settings.business.changeRegistrationNumberDescription":
    "Another IČO clears this business's values and reads the new ones from ARES. While documents are issued, switch them off first.",
  "settings.business.soleTrader": "I'm a sole trader – insert the sentence",
  "settings.business.save": "Save",
  "settings.documents.image": "Image on documents",
  "settings.documents.imageDescription":
    "A PNG or a JPEG, such as your logo. It prints black and white at the head of every document, at most 48 by 30 mm.",
  "settings.documents.imagePreview": "The image as it prints",
  "settings.documents.imageNotPngOrJpeg": "Choose a PNG or a JPEG image.",
  "settings.documents.imageChoose": "Choose an image",
  "settings.documents.imageReplace": "Replace the image",
  "settings.documents.imageRemove": "Remove the image",
  "settings.establishment.title": "Establishment",
  "settings.establishment.description":
    "The premises where customers buy. Documents print its address when it differs from the registered office.",
  "settings.establishment.addressLine": "Street and number",
  "settings.establishment.city": "Town",
  "settings.establishment.postalCode": "Postal code",
  "settings.receipts.status.onSimplified": "Issuing simplified tax documents",
  "settings.receipts.status.onReceipts": "Issuing receipts",
  "settings.receipts.status.onSince":
    "Documents are issued from {moment}. Which payments get one is set below.",
  "settings.receipts.status.business":
    "IČO {registrationNumber} · edit in Business",
  "settings.receipts.off.title": "Tax documents are off",
  "settings.receipts.off.description":
    "Once on, documents are issued from that moment, to the payments set below. The IČO is enough, the rest is read from ARES.",
  "settings.receipts.off.switchOn": "Switch documents on",
  "settings.receipts.off.wizardHint":
    "Company details are missing – a short guide opens.",
  "settings.receipts.preview.expand": "Show the whole receipt",
  "settings.receipts.preview.collapse": "Collapse the preview",
  "settings.receipts.eetCode.label": "POK on the receipt",
  "settings.receipts.eetCode.description":
    "Not required on a receipt, the law does not ask for it.",
  "settings.receipts.onReceipt": "On the receipt",
  "settings.receipts.onReceiptAhead": "Prepare the receipt ahead",
  "settings.receipts.onReceiptFootnote":
    "A change applies to documents issued after it. Issued documents stay as they were.",
  "settings.receipts.logo.title": "Logo",
  "settings.receipts.logo.none": "None",
  "settings.receipts.premises.none": "Not printed",
  "settings.receipts.premises.description":
    "The registered office is always on the receipt; the premises print under it only when you pick them.",
  "settings.receipts.premises.dontPrint": "Don't print",
  "settings.receipts.premises.dontPrintDescription":
    "The receipt names the registered office only",
  "settings.receipts.premises.saveOther": "Save and print",
  "settings.receipts.premises.choiceFootnote":
    "A pick is saved at once. The saved address stays when you pick “Don't print”.",
  "settings.receipts.footer.none": "None",
  "settings.receipts.footer.lines": "Lines: {count} / {max}",
  "settings.receipts.footer.characters": "Characters: {count} / 255",
  "settings.receipts.footer.insertThanks": "+ Thanks",
  "settings.receipts.footer.insertWifi": "+ Wi-Fi",
  "settings.receipts.footer.insertWeb": "+ Web",
  "settings.receipts.footer.wifiText": "Wi-Fi: ",
  "settings.receipts.footer.webText": "www.",
  "settings.receipts.footer.previewTitle": "As it prints",
  "settings.receipts.footer.previewFootnote":
    "Changes as you type: 32 characters a line, wrapped at a space. Documents issued before keep their text.",
  "settings.receipts.footer.cancel": "Cancel",
  "settings.receipts.number.title": "Document number",
  "settings.receipts.printing": "Printing on this device",
  "settings.receipts.switchOff.label": "Switch tax documents off…",
  "settings.receipts.switchOff.confirm.title": "Switch tax documents off?",
  "settings.receipts.switchOff.confirm.description":
    "Payments paid from now on get no document, and the documents already issued stay.",
  "settings.receipts.switchOff.confirm.confirm": "Switch off",
  "settings.receipts.switchOff.confirm.cancel": "Keep on",
  "settings.methodPolicy.always": "Always",
  "settings.methodPolicy.ask": "Ask",
  "settings.methodPolicy.never": "Never",
  "settings.methodPolicy.perMethod": "By payment method",
  "settings.methodPolicy.perMethodDescription":
    "Set each payment method on its own.",
  "settings.documentPolicy.title": "Issue a document",
  "settings.documentPolicy.alwaysDescription":
    "The document is issued by itself right after payment.",
  "settings.documentPolicy.askDescription":
    "After a payment, staff is asked whether it gets a document or not.",
  "settings.documentPolicy.neverDescription":
    "Not issued by itself; issue one by hand in the payment's detail.",
  "settings.documentPolicy.footnote":
    "A change applies to payments paid from when it is saved. Earlier ones follow the setting they were paid under.",
  "settings.eetPolicy.title": "Report to EET",
  "settings.eetPolicy.alwaysDescription":
    "A payment with a document is reported by itself.",
  "settings.eetPolicy.askDescription":
    "After a payment, staff is asked together with the document question.",
  "settings.eetPolicy.neverDescription": "The payment is not reported to EET.",
  "settings.eetPolicy.footnote":
    "Only payments that get a tax document are reported to EET.",
  "settings.eetPolicy.documentNever":
    "These payments get no document by themselves, so EET reports only those issued by hand.",
  "settings.eetPolicy.changeInReceipts": "Change in Receipts",
  "settings.eetPolicy.documentsOff.title":
    "EET is on, but documents are off – nothing is reported",
  "settings.eetPolicy.documentsOff.description":
    "EET reports only payments that get a tax document, so while documents are off, no sale is sent.",
  "settings.documentNumbering.next.unsaved": "Not saved",
  "settings.documentNumbering.save": "Save the format",
  "settings.documentNumbering.discard": "Discard",
  "settings.documentNumbering.next.label": "Next document from this device",
  "settings.documentNumbering.part.period": "Period",
  "settings.documentNumbering.part.code": "Device code",
  "settings.documentNumbering.part.serial": "Serial",
  "settings.documentNumbering.part.codeOwn": "{code} · this device",
  "settings.documentNumbering.part.codePending": "Given at the first payment",
  "settings.documentNumbering.part.serialValue": "No. {serial} in the period",
  "settings.documentNumbering.digits.capacityYearly":
    "Up to {count} documents a year",
  "settings.documentNumbering.digits.capacityMonthly":
    "Up to {count} documents a month",
  "settings.documentNumbering.digits.capacityDaily":
    "Up to {count} documents a day",
  "settings.documentNumbering.digits.less": "Fewer digits",
  "settings.documentNumbering.digits.more": "More digits",
  "settings.documentNumbering.change.title": "Start a new series?",
  "settings.documentNumbering.change.description":
    "Documents were already issued in this period. The next one starts a new series, which your accountant sees as a separate one.",
  "settings.documentNumbering.change.last": "Last",
  "settings.documentNumbering.change.next": "Next",
  "settings.documentNumbering.change.confirm": "Change from the next document",
  "settings.documentNumbering.change.cancel": "Keep",
  "settings.documentNumbering.codes.last": "last {number}",
  "settings.documentNumbering.codes.noneYet": "No document in this period yet",
  "settings.documentNumbering.codes.footnote":
    "Each device numbers in a series of its own, offline too. It gets its code at its first payment and never hands it on – a restored device starts with a new one.",
  "settings.receipts.title": "Receipts",
  "settings.receipts.nav.on": "On",
  "settings.receipts.nav.off": "Off",
  "settings.receipts.notOffered":
    "Tax documents are issued only by a Czech business that sells in CZK. Set the country and the currency in Business.",
  "settings.receipts.identityMissing":
    "A document must name who sells. The IČO is enough: the rest is read from ARES.",
  "settings.receipts.fillIn": "Fill in by IČO",
  "settings.receipts.openBusiness": "Company details in Business",
  "settings.receipts.preview.title": "Your receipt",
  "settings.receipts.preview.description":
    "Drawn from your details over a sample payment.",
  "settings.receipts.preview.label": "Receipt preview",
  "settings.receipts.preview.unavailable":
    "The receipt's preview shows once the company's details are complete.",
  "settings.receipts.footer.label": "Footer text",
  "settings.receipts.footer.placeholder": "Thank you for your visit!",
  "settings.receipts.footer.invalid":
    "Enter at most {max} lines and 255 characters.",
  "settings.receipts.footer.save": "Save the footer",
  "settings.receipts.premises.aresReading": "Reading the premises from ARES…",
  "settings.receipts.premises.aresNone":
    "ARES lists no premises of this business.",
  "settings.receipts.premises.aresHint": "Premises according to ARES",
  "settings.receipts.setup.title": "Switch documents on",
  "settings.receipts.setup.progress": "Step {step} of {count}",
  "settings.receipts.setup.icoTitle": "What is your company's IČO?",
  "settings.receipts.setup.icoDescription":
    "The name, registered office, DIČ, VAT status and register entry are then read from ARES. You need not copy any of it.",
  "settings.receipts.setup.checkTitle": "Is this your company?",
  "settings.receipts.setup.checkDescription":
    "Every document names it like this.",
  "settings.receipts.setup.notMine": "Not my company – enter another IČO",
  "settings.receipts.setup.premisesTitle": "Where do customers buy?",
  "settings.receipts.setup.premisesSeat":
    "At the registered office – don't print",
  "settings.receipts.setup.premisesOther": "Another address",
  "settings.receipts.setup.premisesFootnote":
    "The premises picked print on receipts. Printing can be switched off in Receipts.",
  "settings.receipts.setup.premisesIncomplete":
    "Fill in the street and number, the town and the postal code.",
  "settings.receipts.setup.switchOn": "Issue documents from now on",
  "settings.receipts.setup.switchOnDescription":
    "Every payment paid from now on gets a document, unless you choose otherwise in Receipts; earlier payments do not.",
  "access.action.switchDocuments": "Switch tax documents on or off",
  "settings.paymentAccounts.default": "Default",
  "settings.paymentAccounts.experimental": "Experimental",
  "settings.paymentAccounts.method.cashRegister": "Cash",
  "settings.paymentAccounts.method.iban": "Bank transfer",
  "settings.paymentAccounts.method.cashu": "Cashu",
  "settings.paymentAccounts.method.cardSwitchio": "Payment card",
  "settings.paymentAccounts.method.qerkoPayment": "Qerko payment (QR)",
  "settings.paymentAccounts.method.qerkoTerminal": "Card terminal (Qerko)",
  "settings.paymentAccounts.method.spark": "Bitcoin",
  "settings.paymentAccounts.moveDown.aria": "Move {name} down",
  "settings.paymentAccounts.moveUp.aria": "Move {name} up",
  "settings.paymentAccounts.reorder.aria": "Reorder {name}",
  "settings.paymentAccounts.order.description":
    "Customers see payment methods in this order. The first available one opens automatically.",
  "settings.paymentAccounts.status.currencyMismatch":
    "Set up in {currency}, but the app uses {appCurrency}",
  "settings.paymentAccounts.status.unavailableHere":
    "Not available in this version of the app yet",
  "settings.paymentAccounts.status.missingIban":
    "Add a bank account to turn this on",
  "settings.paymentAccounts.title": "Payment methods",
  "settings.documentNumbering.codes.thisDevice": "{device} (this device)",
  "settings.documentNumbering.codes.title": "Devices and their series",
  "settings.documentNumbering.codes.unnamed": "Unnamed device",
  "settings.documentNumbering.collision.description":
    "{devices} number under one code, so they can give one number twice. Give this device a new code.",
  "settings.documentNumbering.collision.takeNew": "Take a new code",
  "settings.documentNumbering.collision.title":
    "Multiple devices use code {code}",
  "settings.documentNumbering.description":
    "This device's code and the format of document numbers",
  "settings.documentNumbering.digits.label": "Serial number digits",
  "settings.documentNumbering.format.footnote":
    "A change applies from the next document; your accountant reads each format as a new series, so change it best on 1 January.",
  "settings.documentNumbering.format.title": "Format for every device",
  "settings.documentNumbering.reset.label": "A new series starts",
  "settings.documentNumbering.reset.yearly": "Every year",
  "settings.documentNumbering.reset.monthly": "Every month",
  "settings.documentNumbering.reset.daily": "Every day",
  "settings.documentNumbering.reset.yearlyDescription": "Include the year",
  "settings.documentNumbering.reset.monthlyDescription":
    "Include the year and month",
  "settings.documentNumbering.reset.dailyDescription":
    "Include the year, month and day",
  "settings.documentNumbering.title": "Document numbering",
  "settings.documentNumbering.year.default.description":
    "Include the full four-digit year in document numbers",
  "settings.documentNumbering.year.default.title": "Full year",
  "settings.documentNumbering.year.label": "Year in the number",
  "settings.documentNumbering.year.short.description":
    "Include the short two-digit year in document numbers",
  "settings.documentNumbering.year.short.title": "Short year",
  "settings.payments": "Payments",
  "settings.privacy.errorReporting.description":
    "Send crash reports and error details to help fix bugs. Off by default — nothing is sent unless you turn this on.",
  "settings.privacy.errorReporting.disable": "Disable",
  "settings.privacy.errorReporting.disabled": "Disabled",
  "settings.privacy.errorReporting.enable": "Enable",
  "settings.privacy.errorReporting.enabled": "Enabled",
  "settings.privacy.errorReporting.title": "Error reporting",
  "settings.privacy.productLookup.description":
    "When you scan a barcode that isn't in your catalog, look the product up in Open Food Facts and Open Beauty Facts and prefill its name. The scanned code is sent to those services. Off by default.",
  "settings.privacy.productLookup.disable": "Disable",
  "settings.privacy.productLookup.disabled": "Disabled",
  "settings.privacy.productLookup.enable": "Enable",
  "settings.privacy.productLookup.enabled": "Enabled",
  "settings.privacy.productLookup.title": "Product lookup",
  "settings.privacy.serviceProxy.title": "Proxy for connected services",
  "settings.privacy.serviceProxy.description":
    "Some services (for now Fio banka and MONETA Money Bank) don't let a browser call their API directly. Once you allow it, the web version sends these requests through {appName}'s server in the EU (Frankfurt). The proxy sees your bank access token and the bank's responses: the IBAN and the account's transactions, including amounts, counter-accounts, payer names, symbols and messages for the recipient. It stores none of it, it only passes it on. Applies to this device only. Off by default.",
  "settings.privacy.serviceProxy.nativeNote":
    "The mobile app calls the banks directly and doesn't use the proxy, so this setting changes nothing here.",
  "settings.privacy.serviceProxy.disable": "Disable",
  "settings.privacy.serviceProxy.disabled": "Disabled",
  "settings.privacy.serviceProxy.enable": "Enable",
  "settings.privacy.serviceProxy.enabled": "Enabled",
  "settings.privacy.serviceProxy.openPrivacySettings": "Open privacy settings",
  "settings.privacy.aiAssistant.title": "AI assistant",
  "settings.privacy.aiAssistant.description":
    "The assistant answers through {appName}'s server and an AI provider, so what you ask and what it reads leaves this device. Off by default.",
  "settings.privacy.aiAssistant.off.title": "Off",
  "settings.privacy.aiAssistant.off.description":
    "The assistant is hidden and nothing is sent.",
  "settings.privacy.aiAssistant.public.title": "Documentation and code only",
  "settings.privacy.aiAssistant.public.description":
    "It reads {appName}'s public documentation and source code. Your bills and payments stay on this device.",
  "settings.privacy.aiAssistant.all.title": "Including my data",
  "settings.privacy.aiAssistant.all.description":
    "It also reads your bills and payments on this device and sends what it reads to the AI provider.",
  "settings.profile.public.title": "Public profile",
  "settings.profile.public.description":
    "Your business's name and picture. They are published, so anyone can see them.",
  "settings.profile.business.description":
    "Your business's country, currency, and VAT status. They are not published.",
  "settings.profile.description":
    "Your Nostr profile, the same one Linky shows for this recovery phrase.",
  "settings.profile.loadFailed":
    "Could not reach any Nostr relay to load your profile. Check your connection and try again.",
  "settings.profile.name.differs":
    "Your published profile shows the name “{name}”.",
  "settings.profile.name.invalid": "The name is too long.",
  "settings.profile.name.label": "Name",
  "settings.profile.name.placeholder": "Your shop's name",
  "settings.profile.name.publish": "Publish",
  "settings.profile.name.unpublished":
    "Your name is saved but not published in your profile yet.",
  "settings.profile.name.usePublished": "Use “{name}”",
  "settings.profile.npub.copied": "Public key copied",
  "settings.profile.npub.copy": "Copy public key",
  "settings.profile.npub.copyFailed": "Could not copy the public key",
  "settings.profile.npub.label": "Public key",
  "settings.profile.picture.choose": "Choose picture",
  "settings.profile.picture.invalid":
    "This file is not an image the browser can read.",
  "settings.profile.picture.label": "Picture",
  "settings.profile.picture.remove": "Remove picture",
  "settings.profile.retry": "Try again",
  "settings.profile.saveFailed":
    "No Nostr relay accepted the profile. Try again later.",
  "settings.profile.setName": "Set your name",
  "settings.profile.title": "Profile",
  "settings.qerkoTerminal.terminal.change": "Change terminal",
  "settings.qerkoTerminal.terminal.choose": "Choose a terminal",
  "settings.qerkoTerminal.terminal.label": "Terminal on this device",
  "settings.qerkoTerminal.terminal.none": "No terminal chosen on this device",
  "settings.qerkoTerminal.terminals.choose": "Use this terminal",
  "settings.qerkoTerminal.terminals.description":
    "Every device pays on its own terminal. This choice applies to this device only.",
  "settings.qerkoTerminal.terminals.empty":
    "Qerko has no activated terminal for this company yet.",
  "settings.qerkoTerminal.terminals.empty.help":
    "Only Qerko support can set up the terminals available to your company. Contact them, ask them to activate a terminal, then come back and try again.",
  "settings.qerkoTerminal.terminals.failed":
    "The terminals could not be loaded.",
  "settings.qerkoTerminal.terminals.keyRejected":
    "Qerko no longer accepts this pairing. It may have been revoked in Qerko. Pair again to continue.",
  "settings.qerkoTerminal.terminals.keyRejected.action": "Pair again",
  "settings.qerkoTerminal.terminals.later": "Choose later",
  "settings.qerkoTerminal.terminals.platform.physical": "Terminal",
  "settings.qerkoTerminal.terminals.platform.softPos": "SoftPOS",
  "settings.qerkoTerminal.terminals.retry": "Try again",
  "settings.qerkoTerminal.terminals.title": "Choose a terminal",
  "settings.qerkoTerminal.test.action": "Test the connection",
  "settings.qerkoTerminal.test.bankUnreachable":
    "The terminal is connected but cannot reach the payment processor.",
  "settings.qerkoTerminal.test.busy":
    "The terminal is busy with another operation.",
  "settings.qerkoTerminal.test.connected": "The terminal is connected.",
  "settings.qerkoTerminal.test.notActivated":
    "The terminal is not activated in Qerko.",
  "settings.qerkoTerminal.test.notConnected": "The terminal is not connected.",
  "settings.qerkoTerminal.test.running": "Testing…",
  "settings.qerkoTerminal.test.unknownTerminal":
    "Qerko does not know this terminal. Choose it again.",
  "settings.qerkoTerminal.test.upstreamError":
    "Qerko could not reach the terminal.",
  "settings.qerkoTerminal.test.upstreamTimeout":
    "The terminal did not answer in time.",
  "settings.qerkoTerminal.title": "Qerko terminal",
  "settings.qerkoTerminal.unpair.action": "Unpair",
  "settings.qerkoTerminal.unpair.confirm.cancel": "Cancel",
  "settings.qerkoTerminal.unpair.confirm.confirm": "Unpair",
  "settings.qerkoTerminal.unpair.confirm.description":
    "Card payments on the Qerko terminal stop on every device. Payments already taken stay as they are.",
  "settings.qerkoTerminal.unpair.confirm.title": "Unpair from Qerko?",
  "settings.qerkoTerminal.unpaired.description":
    "Connect your company's Qerko account to take card payments on its payment terminals. Qerko sends a confirmation code to the company's e-mail.",
  "settings.qerkoTerminal.unpaired.title": "Pair with Qerko",
  "settings.security.mnemonic.copied": "Recovery phrase copied.",
  "settings.security.mnemonic.copy": "Copy",
  "settings.security.mnemonic.copyError": "Could not copy the recovery phrase.",
  "settings.security.mnemonic.description":
    "Read the recovery phrase for the active local account.",
  "settings.security.mnemonic.help":
    "Keep this phrase private. Anyone with it can restore the account.",
  "settings.security.mnemonic.label": "Recovery phrase",
  "settings.security.mnemonic.title": "Account recovery",
  "settings.security.mnemonic.warning":
    "If you lose this phrase, this account and its data can never be recovered — not even by us.",
  "settings.security.mnemonic.intro":
    "These 20 words are the only way to get this account back on another device or after losing this phone. Keep them in a password manager or on paper — not in a screenshot or a chat. Nobody, not even {appName}, can restore them for you.",
  "settings.security.mnemonic.savePasswords": "Save to passwords",
  "settings.security.mnemonic.savePasswords.saved":
    "Recovery phrase saved to your password manager.",
  "settings.security.mnemonic.savePasswords.unsupported":
    "This browser cannot save to a password manager. Copy the phrase or write it down.",
  "settings.security.mnemonic.savePasswords.failed":
    "Could not save to the password manager.",
  "settings.security.verify.action": "Verify backup",
  "settings.security.verify.title": "Verify your backup",
  "settings.security.verify.description":
    "Type the words {slots} from your written copy. This is optional and blocks nothing.",
  "settings.security.verify.wordLabel": "Word {index}",
  "settings.security.verify.submit": "Check",
  "settings.security.verify.cancel": "Cancel",
  "settings.security.verify.wrong":
    "Those words do not match your recovery phrase. Check your copy and try again.",
  "settings.security.verify.success": "Backup verified.",
  "settings.security.verify.status.verified": "Verified {date}",
  "settings.security.verify.status.unverified": "Not verified",
  "settings.security.backup.description":
    "Whether your recovery phrase is backed up and checked.",
  "settings.security.backup.open": "Back up",
  "settings.security.backup.view": "View backup",
  "settings.security.backup.start": "Show recovery phrase",
  "settings.security.backup.continue": "I wrote it down — verify",
  "settings.security.verify.skip": "Skip verification",
  "settings.security.transports.add": "Add transport",
  "settings.security.transports.demo":
    "This is a demo account: it never syncs, so its relays stay off.",
  "settings.security.transports.description":
    "Configure Evolu WebSocket sync endpoints for this device account.",
  "settings.security.transports.empty": "No transports saved.",
  "settings.security.transports.footer":
    "Inactive transports stay stored but are ignored when opening the app data.",
  "settings.security.transports.inactive": "Inactive",
  "settings.security.transports.saved": "Transport added.",
  "settings.security.transports.status.synced": "Synced",
  "settings.security.transports.status.syncing": "Syncing…",
  "settings.security.transports.status.connecting": "Connecting…",
  "settings.security.transports.status.offline": "Offline",
  "settings.security.transports.status.error": "Sync error",
  "settings.security.transports.status.errors.version":
    "The app and the relay use incompatible versions. Update the app.",
  "settings.security.transports.status.errors.writeKey":
    "The relay rejected this account's write key.",
  "settings.security.transports.status.errors.quota":
    "The relay's storage for this account is full.",
  "settings.security.transports.status.errors.decrypt":
    "Data from the relay could not be decrypted.",
  "settings.security.transports.status.errors.generic":
    "Syncing with this relay failed.",
  "settings.security.transports.status.lastSynced": "Last synced {time}",
  "settings.security.transports.status.firstSync": "First sync",
  "settings.security.transports.status.unreachable": "Can't reach the relay",
  "settings.security.transports.status.offlineSince": "Since {time}",
  "settings.security.transports.accountId": "account ID",
  "settings.security.transports.toggle": "Sync through {url}",
  "settings.security.transports.title": "Evolu transports",
  "settings.security.transports.url.description":
    "Only secure WebSocket URLs starting with wss: are accepted.",
  "settings.security.transports.url.invalid": "Enter a valid wss URL.",
  "settings.security.transports.url.label": "WebSocket URL",
  "settings.sparkAccount.enabled.label": "Enable Spark account",
  "settings.sparkAccount.advanced": "Advanced options",
  "settings.sparkAccount.form.customDescription":
    "{appName} receives Spark payments into your own wallet.",
  "settings.sparkAccount.form.description":
    "{appName} derives this Spark wallet from your account recovery key.",
  "settings.sparkAccount.form.title": "Spark account",
  "settings.sparkAccount.mnemonic.description":
    "Keep this mnemonic private. Anyone with it can access the Spark wallet.",
  "settings.sparkAccount.mnemonic.label": "Wallet mnemonic",
  "settings.sparkAccount.privacyMode.description":
    "Enables Spark wallet privacy mode for Lightning payments.",
  "settings.sparkAccount.privacyMode.label": "Enable privacy mode",
  "settings.sparkAccount.privacyMode.loadError":
    "Could not load the Spark privacy mode setting.",
  "settings.sparkAccount.privacyMode.loading": "Loading privacy mode...",
  "settings.sparkAccount.syncPointer.description":
    "Local sync pointer for the periodic history rescan. If no pointer exists yet, today is used; the rescan only looks back 72 hours from it.",
  "settings.sparkAccount.syncPointer.invalid": "Enter a valid date.",
  "settings.sparkAccount.syncPointer.label": "Last synced date",
  "settings.sparkAccount.wallet.cancel": "Cancel",
  "settings.sparkAccount.wallet.change": "Change wallet…",
  "settings.sparkAccount.wallet.changeDialog.current":
    "This wallet is already in use.",
  "settings.sparkAccount.wallet.changeDialog.description":
    "Choose the wallet new Spark payments go to.",
  "settings.sparkAccount.wallet.changeDialog.inUse": "In use now.",
  "settings.sparkAccount.wallet.changeDialog.invalid":
    "This is not a valid 12-word mnemonic.",
  "settings.sparkAccount.wallet.changeDialog.title": "Change wallet",
  "settings.sparkAccount.wallet.changeDialog.wordCount": "{value}/12 words",
  "settings.sparkAccount.wallet.custom.description":
    "A Spark wallet you bring by its 12-word mnemonic.",
  "settings.sparkAccount.wallet.custom.title": "Your own wallet",
  "settings.sparkAccount.wallet.label": "Wallet",
  "settings.sparkAccount.wallet.payky.description":
    "Derived from your account recovery key.",
  "settings.sparkAccount.wallet.payky.title": "{appName} wallet",
  "settings.sparkAccount.wallet.switch": "Switch",
  "settings.sparkAccount.wallet.warning.funds":
    "Its funds stay in the current wallet and are no longer shown here. Withdraw them first, or keep its mnemonic.",
  "settings.sparkAccount.wallet.warning.invoices":
    "Unpaid invoices from the current wallet will no longer be detected.",
  "settings.supportChat.teamUnavailable":
    "Support is unavailable right now. Check your connection and try again.",
  "settings.supportChat.inbox.unverified":
    "We could not check where support can reply to you, so they may not be able to answer yet.",
  "settings.supportChat.inbox.publishFailed":
    "Support cannot reply to you yet: the list of relays they reply to could not be published.",
  "settings.supportChat.inbox.publishAnyway": "Publish anyway",
  "settings.supportChat.inbox.confirm.title":
    "Publish the reply relays anyway?",
  "settings.supportChat.inbox.confirm.description":
    "If your account already has a list of relays for direct messages, for example from Linky, it will be replaced, and messages sent to the relays it named may stop reaching you there.",
  "settings.supportChat.inbox.confirm.confirm": "Publish",
  "settings.supportChat.inbox.confirm.cancel": "Cancel",
  "settings.supportChat.title": "Contact support",
  "settings.supportChat.description": "Chat with the {appName} team",
  "settings.supportChat.empty":
    "No messages yet. Describe what you need help with and the {appName} team will reply here.",
  "settings.supportChat.loadFailed":
    "Could not load the conversation. Check your connection and try again.",
  "settings.supportChat.retry": "Try again",
  "settings.supportChat.message.label": "Message",
  "settings.supportChat.message.placeholder": "Write a message…",
  "settings.supportChat.send": "Send",
  "settings.supportChat.sent": "Sent",
  "settings.supportChat.sending": "Sending…",
  "settings.supportChat.notDelivered": "Not delivered. Try again",
  "settings.assistant.title": "AI assistant",
  "settings.assistant.description":
    "Ask about your bills, payments and how {appName} works",
  "settings.assistant.empty":
    "Ask about your bills and payments, or how {appName} works. The assistant reads your data on this device and {appName}'s documentation, and answers through an AI provider.",
  "settings.assistant.emptyPublic":
    "Ask how {appName} works. The assistant reads {appName}'s documentation and code, not your data, and answers through an AI provider.",
  "settings.assistant.suggestion.openBills": "Which bills are still open?",
  "settings.assistant.suggestion.latestPayments": "What were my last payments?",
  "settings.assistant.suggestion.today": "How much did I take today?",
  "settings.assistant.suggestion.howSplit": "How does splitting a bill work?",
  "settings.assistant.suggestion.howRefund": "How do I refund a payment?",
  "settings.assistant.message.label": "Question",
  "settings.assistant.message.placeholder": "Ask a question…",
  "settings.assistant.send": "Send",
  "settings.assistant.stop": "Stop",
  "settings.assistant.thinking": "Thinking…",
  "settings.assistant.lookingUp.data": "Looking into your data…",
  "settings.assistant.lookingUp.docs": "Reading the documentation…",
  "settings.assistant.newConversation": "New conversation",
  "settings.chat.scrollToLatest": "Go to the latest message",
  "settings.assistant.stopped": "Stopped",
  "settings.assistant.failed": "Could not answer. Try again",
  "settings.support": "Support & info",
  "catalog.tables.add": "Add table",
  "catalog.tables.delete": "Delete table",
  "catalog.tables.delete.confirm.cancel": "Cancel",
  "catalog.tables.delete.confirm.confirm": "Delete",
  "catalog.tables.delete.confirm.description":
    "Closed bills keep {name} on record, but it will no longer be available to assign to new ones.",
  "catalog.tables.delete.confirm.title": "Delete {name}?",
  "catalog.tables.delete.hasOpenBills":
    "{name} still has an open bill. Close it or move it to another table first.",
  "catalog.tables.description": "Manage tables and seating",
  "catalog.tables.empty.description":
    "Add the tables in your venue so you can assign bills to them.",
  "catalog.tables.empty.title": "No tables yet",
  "catalog.tables.emptySearch": "No tables match your search.",
  "catalog.tables.form.card.description":
    "Name and optional seat count shown when assigning this table to a bill.",
  "catalog.tables.form.card.title": "Details",
  "catalog.tables.form.code.description":
    "Not used yet — reserved for a future QR code that will identify this table.",
  "catalog.tables.form.code.label": "Code",
  "catalog.tables.form.invalidId": "Invalid table id.",
  "catalog.tables.form.name.invalid": "Enter a name.",
  "catalog.tables.form.name.label": "Name",
  "catalog.tables.form.name.placeholder": "e.g. Table 5",
  "catalog.tables.form.notFound": "This table no longer exists.",
  "catalog.tables.form.save.create": "Add table",
  "catalog.tables.form.saved.create": "Table added.",
  "catalog.tables.form.seatCount.invalid": "Enter a valid seat count.",
  "catalog.tables.form.seatCount.label": "Seat count",
  "catalog.tables.form.seatCount.placeholder": "Optional — e.g. 4",
  "catalog.tables.form.title.create": "Add table",
  "catalog.tables.form.title.edit": "Edit table",
  "catalog.tables.search": "Search tables...",
  "catalog.tables.search.clear.aria": "Clear search",
  "catalog.tables.seatCount": "{value} seats",
  "catalog.tables.title": "Tables",
  "catalog.tables.areasTitle": "Tables and areas",
  "catalog.tables.areasHint":
    "Tables can be grouped into areas, such as the hall, the terrace or the bar, each with a floor plan of its own.",
  "catalog.tables.noArea": "No area",
  "catalog.tables.addToArea": "Add table to {area}",
  "catalog.tables.more": "Options for {name}",
  "catalog.tables.moveUp": "Move up",
  "catalog.tables.moveDown": "Move down",
  "catalog.tables.form.area.label": "Area",
  "catalog.tables.form.area.none": "No area",
  "catalog.tables.form.shape.label": "Shape",
  "catalog.tables.form.shape.square": "Square",
  "catalog.tables.form.shape.round": "Round",
  "catalog.tables.form.shape.rect": "Rectangular",
  "catalog.tables.form.place": "Place on the plan",
  "catalog.tables.form.place.placed": "On the plan of {area}.",
  "catalog.tables.form.place.unplaced":
    "Not on the plan yet. It sells from the grid all the same.",
  "catalog.areas.add": "Add area",
  "catalog.areas.plan": "Plan",
  "catalog.areas.summary.tables": "Tables: {count}",
  "catalog.areas.summary.seats": "Seats: {count}",
  "catalog.areas.summary.noPlan": "No plan yet",
  "catalog.areas.form.title.create": "Add area",
  "catalog.areas.form.title.edit": "Edit area",
  "catalog.areas.form.invalidId": "Invalid area id.",
  "catalog.areas.form.notFound": "This area no longer exists.",
  "catalog.areas.form.card.title": "Details",
  "catalog.areas.form.name.label": "Name",
  "catalog.areas.form.name.placeholder": "e.g. Terrace",
  "catalog.areas.form.name.invalid": "Enter a name.",
  "catalog.areas.form.room.title": "Room",
  "catalog.areas.form.room.description":
    "The room its plan draws, in steps of half a metre.",
  "catalog.areas.form.width.label": "Width",
  "catalog.areas.form.width.decrease": "Narrower",
  "catalog.areas.form.width.increase": "Wider",
  "catalog.areas.form.depth.label": "Depth",
  "catalog.areas.form.depth.decrease": "Shallower",
  "catalog.areas.form.depth.increase": "Deeper",
  "catalog.areas.form.save.create": "Add area",
  "catalog.areas.plan.title": "Floor plan",
  "catalog.areas.plan.edit": "Edit plan",
  "catalog.areas.stats.tables": "Tables",
  "catalog.areas.stats.seats": "Seats",
  "catalog.areas.stats.room": "Room",
  "catalog.areas.delete": "Delete area",
  "catalog.areas.delete.description":
    "Its tables stay, without an area, and lose their place on the plan.",
  "catalog.areas.delete.confirm.title": "Delete area {name}?",
  "catalog.areas.delete.confirm.description":
    "The area and its plan are deleted. Its tables stay, move to the tables without an area and lose their place on the plan.",
  "catalog.areas.delete.confirm.confirm": "Delete",
  "catalog.areas.delete.confirm.cancel": "Cancel",
  "settings.taxRates.activate": "Reactivate {name}",
  "settings.taxRates.activate.confirm.cancel": "Cancel",
  "settings.taxRates.activate.confirm.confirm": "Reactivate",
  "settings.taxRates.activate.confirm.description":
    "{name} will be available again when assigning tax rates to catalog items.",
  "settings.taxRates.activate.confirm.title": "Reactivate {name}?",
  "settings.taxRates.active.title": "Active",
  "settings.taxRates.add": "Add tax rate",
  "settings.taxRates.add.title": "Add a tax rate",
  "settings.taxRates.archive": "Archive {name}",
  "settings.taxRates.archive.confirm.cancel": "Cancel",
  "settings.taxRates.archive.confirm.confirm": "Archive",
  "settings.taxRates.archive.confirm.description":
    "{name} will be hidden from new catalog items. Existing items keep it until changed. You can reactivate it later.",
  "settings.taxRates.archive.confirm.title": "Archive {name}?",
  "settings.taxRates.archived.title": "Archived",
  "settings.taxRates.default.set": "Make {name} the default",
  "settings.taxRates.default.unset": "Remove {name} as the default",
  "settings.taxRates.description":
    "Rates cannot be edited or deleted once created — archive a rate instead of changing its percentage, and add a new one if the rate itself changes.",
  "settings.taxRates.empty": "No tax rates yet.",
  "settings.taxRates.generalItems.description":
    "What a keypad sale can be sold as at each rate, separated by commas. Charge asks which one.",
  "settings.taxRates.generalItems.title": "Sold from the keypad",
  "settings.taxRates.keypad.description":
    "The VAT rate of an amount typed on the keypad, which a Qerko receipt reports. Without one, the receipt lists no VAT.",
  "settings.taxRates.keypad.label": "Keypad amount VAT rate",
  "settings.taxRates.keypad.none": "Not set",
  "settings.taxRates.name.invalid": "Enter a name.",
  "settings.taxRates.name.label": "Name",
  "settings.taxRates.name.placeholder": "e.g. Standard rate",
  "settings.taxRates.rate.description":
    "The percentage, e.g. 21 or 12.5. This cannot be changed after saving.",
  "settings.taxRates.rate.invalid": "Enter a percentage between 0 and 100.",
  "settings.taxRates.rate.label": "Rate (%)",
  "settings.taxRates.rename": "Rename {name}",
  "settings.taxRates.rename.input": "New name for {name}",
  "settings.taxRates.title": "Tax rates",
  "settings.theme.animations.description":
    "Without animations the app responds faster on slower devices, such as card terminals.",
  "settings.theme.animations.off.description":
    "Never animate, for the fastest response",
  "settings.theme.animations.off.title": "Off",
  "settings.theme.animations.on.description": "Always animate",
  "settings.theme.animations.on.title": "On",
  "settings.theme.animations.system.description":
    "Follow the operating system setting",
  "settings.theme.animations.system.title": "Auto",
  "settings.theme.animations.title": "Animations",
  "settings.theme.dark.description": "Always use the dark interface",
  "settings.theme.dark.title": "Dark",
  "settings.theme.light.description": "Always use the light interface",
  "settings.theme.light.title": "Light",
  "settings.theme.mode.description":
    "Choose a fixed theme or follow your device setting.",
  "settings.theme.mode.title": "Appearance mode",
  "settings.theme.system.description": "Follow the operating system setting",
  "settings.theme.system.title": "Auto",
  "settings.theme.title": "Theme",
  "settings.tips.enabled.description": "Customers can add a tip while paying.",
  "settings.tips.enabled.label": "Enable tips",
  "settings.tips.fixedAmounts.add": "Add fixed amount",
  "settings.tips.fixedAmounts.description":
    "Customers can select these {currency} amounts when paying a bill.",
  "settings.tips.fixedAmounts.duplicate":
    "This fixed amount is already listed.",
  "settings.tips.fixedAmounts.invalid":
    "Enter a positive amount with up to two decimal places.",
  "settings.tips.fixedAmounts.label": "Fixed amount presets",
  "settings.tips.fixedAmounts.maximum":
    "You can add up to four fixed amount presets.",
  "settings.tips.fixedAmounts.placeholder": "e.g. 20.00",
  "settings.tips.form.description":
    "Configure the quick-select tip options shown when paying a bill.",
  "settings.tips.form.title": "Tip options",
  "settings.tips.percentages.add": "Add percentage",
  "settings.tips.percentages.description":
    "Customers can select these percentages when paying a bill.",
  "settings.tips.percentages.duplicate": "This percentage is already listed.",
  "settings.tips.percentages.invalid":
    "Enter a whole percentage from 1 to 100.",
  "settings.tips.percentages.label": "Percentage presets",
  "settings.tips.percentages.maximum":
    "You can add up to four percentage presets.",
  "settings.tips.percentages.placeholder": "e.g. 15",
  "settings.tips.percentages.value": "{value}%",
  "settings.tips.preset.remove": "Remove {value}",
  "settings.tips.preset.removeLabel": "Remove",
  "settings.tips.removeConfirm.title": "Remove {value}?",
  "settings.tips.removeConfirm.description":
    "Customers will no longer be offered it when paying.",
  "settings.tips.removeConfirm.confirm": "Remove",
  "settings.tips.removeConfirm.cancel": "Cancel",
  "settings.tips.resetConfirm.title": "Reset tip options?",
  "settings.tips.resetConfirm.description":
    "Your own percentages and fixed amounts will be replaced by the defaults.",
  "settings.tips.resetConfirm.confirm": "Reset",
  "settings.tips.resetConfirm.cancel": "Cancel",
  "settings.tips.reset": "Reset to defaults",
  "settings.tips.save": "Save tips",
  "settings.tips.saved": "Tip settings saved.",
  "settings.tips.title": "Tips",
  "settings.tips.entry.customer.description":
    "Picks it on the screen you turn to them.",
  "settings.tips.entry.staff.description":
    "You type what the customer pays in total.",
  "settings.tips.staff.roundUp.description":
    "Offers {totals} above the keypad, so a tap is enough.",
  "settings.tips.staff.howItWorks": "How it works",
  "settings.tips.staff.example.order": "Order",
  "settings.tips.staff.example.said": "“Make it {amount}”",
  "settings.tips.staff.example.tip": "Tip",
  "settings.tips.staff.explanation":
    "After Charge, a keypad opens at the order's amount. Type what the customer says and the difference is the tip.",
  "settings.tips.staff.section": "While typing",
  "settings.tips.preview.title": "What the customer sees",
  "settings.tips.preset.add": "Add",
  "settings.tips.entry.label": "Who enters the tip",
  "settings.tips.entry.customer.label": "Customer",
  "settings.tips.entry.staff.label": "Staff",
  "settings.tips.staff.roundUp.label": "Suggest rounded totals",
  "settings.tips.staff.confirm.label": "Confirm a high tip",
  "settings.tips.staff.confirm.description":
    "Asks before charging a tip above this share of the order, which catches a typo like 2,000 instead of 200.",
  "settings.tips.staff.confirm.never": "Never",
  "settings.title": "Settings",
  "settings.withdrawals.description":
    "Send bitcoin from a Spark account on-chain or over Lightning",
  "settings.withdrawals.title": "Withdrawals",
  "settings.taxesGroup": "Taxes & documents",
  "settings.tips.nav.on": "On",
  "settings.tips.nav.off": "Off",
  "settings.paymentAccounts.nav.none": "None",
  "settings.taxRates.nav.description": "VAT rates for your items",
  "access.action.acknowledgeExcess": "Acknowledge the excess payment",
  "access.action.addDiscount": "Add a discount to the bill",
  "access.action.moveDiscount": "Move a discount to another bill",
  "access.action.aiAccess": "Change AI data access",
  "access.action.serviceProxy": "Change the proxy for connected services",
  "access.action.cashuMints": "Change the Cashu mints",
  "access.action.moveCashuFunds": "Move funds between mints",
  "access.action.cancelPayment": "Cancel the payment",
  "access.action.changePin": "Change the PIN",
  "access.action.confirmClosedDespiteCancellation":
    "Mark the discarded bill as closed",
  "access.action.confirmPaidDespiteCancellation":
    "Mark the canceled payment as paid",
  "access.action.createItem": "Create a catalog item",
  "access.action.deletePayment": "Delete the payment",
  "access.action.disable": "Turn access control off",
  "access.action.exportDatabase": "Export the app database",
  "access.action.revealRecoveryPhrase": "Reveal the recovery phrase",
  "access.action.sendLogToSupport": "Send the log to support",
  "access.action.takeNumberingCode": "Give this device a new numbering code",
  "access.action.editFavorites": "Edit favorite items",
  "access.action.editKeypadTile": "Edit a keypad tile",
  "access.action.discardBill": "Discard the bill",
  "access.action.enable": "Turn access control on with the current PIN",
  "access.action.finishBill": "Finish the bill without a payment",
  "access.action.markCashPaid": "Confirm the cash was received",
  "access.action.markIbanPaid": "Confirm the transfer arrived",
  "access.action.markCardPaid": "Confirm the card payment",
  "access.action.correctToCash": "Correct a payment to cash",
  "access.action.cancelSurplusDocument": "Cancel a surplus document",
  "access.action.issueCorrectiveDocument":
    "Issue a refund's corrective document",
  "access.action.issueDocumentHere": "Issue a document on this device",
  "access.action.giveDocumentRates": "Choose a document's VAT rate",
  "access.action.giveDocumentBuyer": "Enter a document's buyer",
  "access.action.nameDocumentItems": "Name the items a payment paid",
  "access.action.issueWithoutBuyer": "Issue a document without a buyer",
  "access.action.removeAccount": "Remove the account from this device",
  "access.action.removeLines": "Remove items from the bill",
  "access.action.switchAccount": "Switch account",
  "access.action.unblock": "Unblock a device",
  "access.action.withdraw": "Withdraw funds",
  "access.attempts.continue": "Continue",
  "access.attempts.title":
    "Wrong PINs entered on this device since the last correct one: {count}",
  "access.cancel": "Cancel",
  "access.changePin": "Change PIN",
  "access.description":
    "One owner PIN locks settings and risky actions. Each device keeps the permissions you give it; the PIN unlocks everything else. This keeps staff and customers at the counter out — it is not protection against an attacker.",
  "access.device.adminWarning":
    "With Owner permissions this device needs no PIN for anything except changing the PIN, turning access control off and unblocking a device.",
  "access.device.blocked": "PIN blocked",
  "access.device.name": "Device name",
  "access.device.permissions": "Permissions",
  "access.device.permissions.description":
    "What this device may do without the PIN. Pick a preset, then adjust it.",
  "access.device.preset": "Permissions of {name}",
  "access.device.remove": "Remove",
  "access.device.remove.confirm": "Remove device",
  "access.device.remove.description":
    "As soon as it next connects, it is signed out of the account and deletes the account's data. Changes it has not sent yet never reach the account. Its permissions are cleared.",
  "access.device.remove.title": "Remove {name}?",
  "access.device.rename": "Rename",
  "access.device.this": "This device",
  "access.device.unblock": "Unblock",
  "access.devices.add": "Add a device",
  "access.devices.description":
    "Devices of this account and what each may do without the PIN. A device appears once it has synced.",
  "access.devices.title": "Devices",
  "access.list.blocked.title": "PIN blocked on {name}",
  "access.list.blocked.description":
    "Someone entered a wrong PIN {count} times on it. The device keeps its permissions; only the PIN can't be entered there.",
  "access.list.others": "Other devices",
  "access.list.lock.title": "PIN lock",
  "access.list.lock.switch": "Lock with a PIN",
  "access.list.lock.on":
    "Devices may do only what you give them. The owner's PIN unlocks the rest.",
  "access.list.lock.off":
    "Off — every device may do everything now, refunds and settings included.",
  "access.list.lock.changePin": "Change the owner's PIN",
  "access.list.lock.footer.on":
    "The lock keeps staff and customers at the till out, not an attacker.",
  "access.list.lock.footer.off":
    "A role applies without the lock too: it says what the device is for. Permissions apply only with the lock on.",
  "access.detail.role.title": "What the device is for",
  "access.detail.permissions.title": "Allowed without the PIN",
  "access.detail.permissions.description":
    "The owner's PIN unlocks the rest. Changes are saved at once.",
  "access.detail.permissions.off":
    "Permissions apply once the PIN lock is on. Until then, every device may do everything.",
  "access.detail.group.sales": "Sales",
  "access.detail.group.money": "Money",
  "access.detail.group.management": "Management",
  "access.detail.loseAdmin.confirm": "Take away",
  "access.detail.loseAdmin.description":
    "This device will ask for the PIN for Settings → Devices straight away. Only the PIN gives Administration back.",
  "access.detail.loseAdmin.title": "Take Administration away from this device?",
  "access.detail.notFound": "This device is no longer in the account.",
  "access.detail.remove": "Remove from the account",
  "access.newPin.description":
    "4–8 digits. Don't reuse a PIN from a bank card or phone: its hash is stored on every device of this account and in every database export.",
  "access.newPin.label": "New PIN",
  "access.newPin.mismatch": "The PINs don't match.",
  "access.newPin.repeat": "Repeat the PIN",
  "access.permission.activity": "History",
  "access.permission.activity.description":
    "Payment and bill history, payment detail, EET retries, the AI assistant",
  "access.permission.admin": "Administration",
  "access.permission.admin.description":
    "Payment accounts, accounts, profile, security, EET, data export, debug console, AI data access, access control",
  "access.permission.catalog": "Catalog",
  "access.permission.catalog.description":
    "Items, categories and tables, and creating an item from the bill",
  "access.permission.confirm": "Confirm payments",
  "access.permission.confirm.description":
    "Confirm by hand that cash or a bank transfer arrived",
  "access.permission.discard": "Discard",
  "access.permission.discard.description":
    "Discard a bill, remove items from it, cancel a payment",
  "access.permission.refund": "Refunds",
  "access.permission.refund.description":
    "Refunds and acknowledging an excess payment",
  "access.permission.sell": "Sell",
  "access.permission.sell.description":
    "Home screen, bills, splitting a bill, payments and tips",
  "access.permission.settings": "Settings",
  "access.permission.settings.description":
    "Business details, taxes, number series, tips, home screen, support chat",
  "access.permission.stats": "Statistics",
  "access.permission.stats.description":
    "Sales statistics: revenue, payment methods, top items, expected cash",
  "access.phrase.back": "Back to PIN",
  "access.phrase.description":
    "The account's recovery phrase unlocks everything on this device and clears its PIN block.",
  "access.phrase.label": "Recovery phrase",
  "access.phrase.setNewPin": "Set a new PIN",
  "access.phrase.submit": "Unlock",
  "access.phrase.warning":
    "Typing the recovery phrase at the counter can expose it to cameras and people around. It opens the whole account. Unblocking from another device in Settings → Devices is the better way.",
  "access.phrase.wrong": "This is not the recovery phrase of this account.",
  "access.pin.blocked.description":
    "Too many wrong PINs. The owner can unblock this device from another device in Settings → Devices, or with the recovery phrase here. Meanwhile the device keeps its own permissions.",
  "access.pin.blocked.title": "PIN entry is blocked on this device",
  "access.pin.cancel": "Cancel",
  "access.pin.entered": "Digits entered: {count}",
  "access.pin.erase": "Erase",
  "access.pin.forgot": "Forgot PIN",
  "access.pin.help":
    "Don't know the PIN? Ask the owner to enter it, or to allow {permission} on this device.",
  "access.pin.submit": "OK",
  "access.pin.title": "Enter the PIN",
  "access.pin.why.action": "{action} needs the PIN",
  "access.pin.why.route": "This screen needs {permission}",
  "access.pin.wrong":
    "Wrong PIN. Attempts left before this device blocks: {count}",
  "access.preset.basic": "Basic",
  "access.preset.custom": "Custom",
  "access.preset.manager": "Manager",
  "access.preset.none": "None",
  "access.preset.owner": "Owner",
  "access.preset.shiftLead": "Shift lead",
  "access.preset.staff": "Staff",
  "access.role.counter": "Main till",
  "access.role.counter.description": "The computer or tablet at the counter",
  "access.role.waiter": "Waiter's phone",
  "access.role.waiter.description": "A server's phone at the tables",
  "access.role.customerDisplay": "Customer display",
  "access.role.customerDisplay.description":
    "A tablet turned towards the guest",
  "access.role.owner": "Owner",
  "access.role.owner.description": "Your own phone, everything without the PIN",
  "access.save": "Save",
  "access.status.off": "Access control is off",
  "access.status.on": "Access control is on",
  "access.turnOff": "Turn off",
  "access.turnOn": "Turn on",
  "access.webWarning":
    "In a desktop browser this lock is cosmetic: anyone who opens the developer tools can get around it. It means something only in the Android app, ideally in kiosk mode.",
  "access.wizard.back": "Back",
  "access.wizard.devices.description":
    "What each device may do without the PIN. A device that has not synced yet is not listed and starts with no permissions.",
  "access.wizard.devices.title": "Device default permissions",
  "access.wizard.keepPin": "Use the current PIN",
  "access.wizard.next": "Next",
  "access.wizard.noPin": "Set a new PIN; there is no current one.",
  "access.wizard.pin.description":
    "The owner PIN unlocks everything. Only the owner should know it.",
  "access.wizard.pin.title": "Owner PIN",
  "access.wizard.title": "Turn on the PIN lock",
  "access.wizard.step.devices": "Devices",
  "access.wizard.pin.heading": "Choose the owner PIN",
  "access.wizard.pin.hint":
    "4–8 digits only the owner knows. Not a card or phone PIN: its fingerprint is on every device of the account.",
  "access.wizard.roles.title": "What may each device do?",
  "access.wizard.roles.description":
    "By its role. Without the PIN a device may do only what its role allows; the PIN unlocks the rest.",
  "access.wizard.roles.missing":
    "A device missing here hasn't synced yet. It starts with no permissions until you give it a role.",
  "access.wizard.role.label": "Role of {name}",
  "access.wizard.turnOn": "Turn on the lock",
  "access.wizard.allowsAll": "everything",
  "access.wizard.allowsNothing": "nothing",
  "access.changePin.description":
    "The new PIN replaces the current one on every device of the account. Saving asks for the current PIN first.",
  "access.addDevice.role.title": "How will the new device be used?",
  "access.addDevice.role.allows": "Without the PIN it may: {permissions}.",
  "settings.paymentAccounts.method.lightningAddress": "Lightning address",
  "settings.paymentAccounts.status.missingLightningAddress":
    "No Lightning address set",
  "settings.lightningAddress.enabled.label":
    "Accept payments to a Lightning address",
  "settings.lightningAddress.form.title": "Your own wallet",
  "settings.lightningAddress.form.description":
    "Payments go straight to the wallet behind the address. {appName} only asks it for an invoice and watches whether it is paid; it holds no keys and no money.",
  "settings.lightningAddress.address.label": "Lightning address",
  "settings.lightningAddress.address.placeholder": "name@wallet.com",
  "settings.lightningAddress.address.description":
    "The wallet must support LUD-21 verify and reveal the proof of payment (preimage). Otherwise {appName} cannot tell that a payment is paid.",
  "settings.lightningAddress.address.required": "Enter a Lightning address.",
  "settings.lightningAddress.address.invalid":
    "This is not a Lightning address. It looks like name@wallet.com.",
  "settings.lightningAddress.submit": "Check and save",
  "settings.lightningAddress.saved": "Saved.",
  "settings.lightningAddress.error.verifyUnsupported":
    "This wallet does not let {appName} check whether an invoice is paid (LUD-21 verify). Use another wallet.",
  "settings.lightningAddress.error.rejected":
    "The wallet refused the request. Check the address.",
  "settings.lightningAddress.error.unreachable":
    "The wallet could not be reached. Check the address and your connection.",
  "settings.lightningAddress.error.invalid":
    "The wallet answered with something {appName} cannot use.",
  "settings.paymentAccounts.method.bitcoin": "Bitcoin",
  "settings.bitcoin.enabled.label": "Accept Bitcoin",
  "settings.bitcoin.wallet.spark": "Spark",
  "settings.bitcoin.wallet.linky": "Linky wallet",
  "settings.salesGroup": "Sales",
  "catalog.items.form.category.search": "Search or add a category",
  "catalog.items.form.category.add": "Add “{name}”",
  "catalog.items.form.category.edit.aria": "Edit category {name}",
  "catalog.items.form.category.edit.name": "Category name",
  "catalog.items.form.businessActivity.label": "Business activity",
  "catalog.items.form.businessActivity.help":
    "The accountant's export of documents is split by business activity. A change applies to later sales.",
  "catalog.items.form.businessActivity.default": "default",
  "catalog.items.form.businessActivity.defaultName": "Main business activity",
  "catalog.items.form.businessActivity.search":
    "Search or add a business activity",
  "catalog.items.form.businessActivity.add": "Add “{name}”",
  "catalog.items.form.businessActivity.edit.aria":
    "Edit business activity {name}",
  "catalog.businessActivity.form.title.edit": "Edit business activity",
  "catalog.businessActivity.form.title.editDefault":
    "Edit default business activity",
  "catalog.businessActivity.form.name.label": "Business activity name",
  "catalog.businessActivity.form.name.placeholder": "e.g. Shop",
  "catalog.businessActivity.form.name.invalid": "Enter a name.",
  "catalog.businessActivity.form.name.taken":
    "Another business activity already has this name.",
  "catalog.businessActivity.form.notFound":
    "This business activity was deleted in the meantime.",
  "catalog.businessActivity.form.defaultNotDeletable":
    "The default business activity cannot be deleted. Items without another business activity, free amounts from the keypad and tips belong to it.",
  "catalog.businessActivity.form.save": "Save",
  "catalog.businessActivity.form.cancel": "Cancel",
  "catalog.businessActivity.delete": "Delete business activity",
  "catalog.businessActivity.delete.confirm.title":
    "Delete business activity {name}?",
  "catalog.businessActivity.delete.confirm.description":
    "Items of {name} will belong to the default business activity {defaultName} once it is deleted. Earlier sales keep their business activity in the export.",
  "catalog.businessActivity.delete.confirm.confirm": "Delete",
  "catalog.businessActivity.delete.confirm.cancel": "Cancel",
  "catalog.categories.form.name.taken":
    "Another category already has this name.",
  "catalog.categories.form.save.edit": "Save",
  "catalog.categories.form.cancel": "Cancel",
  "catalog.library.suggestionsLabel": "Suggestions from the product library",
  "catalog.library.linked": "From the library: {name}",
  "catalog.library.unlink": "Unlink from library",
  "catalog.library.inCatalog": "In the catalog",
  "catalog.editor.more": "More options",
  "catalog.editor.addDiscount": "Add a discount",
  "catalog.editor.addDiscount.description": "An item with a negative price",
  "catalog.editor.addFull": "Item with all fields",
  "catalog.editor.addFull.description":
    "Barcode, SKU, descriptions, internal name",
  "catalog.editor.column.name": "Name",
  "catalog.editor.column.price": "Price",
  "catalog.editor.column.vat": "VAT",
  "catalog.editor.row.vat": "VAT {rate} %",
  "catalog.editor.row.noVat": "—",
  "catalog.editor.row.open": "Open item {name}",
  "catalog.editor.row.name": "Name of {name}",
  "catalog.editor.row.price": "Price of {name}",
  "catalog.editor.row.vatLabel": "VAT of {name}",
  "catalog.editor.vat.none": "No VAT",
  "catalog.editor.vat.rate": "{rate} %",
  "catalog.editor.added": "Added",
  "catalog.editor.section.count": "Items: {count}",
  "catalog.editor.section.name": "Name of category {name}",
  "catalog.editor.section.rename": "Rename",
  "catalog.editor.section.rename.aria": "Rename category {name}",
  "catalog.editor.section.more": "Options for category {name}",
  "catalog.editor.section.moveUp": "Move up",
  "catalog.editor.section.moveDown": "Move down",
  "catalog.editor.newItem.name": "New item in {category}",
  "catalog.editor.newItem.name.placeholder": "New item",
  "catalog.editor.newItem.price": "Price of the new item in {category}",
  "catalog.editor.newItem.vat": "VAT of the new item in {category}",
  "catalog.editor.newItem.hint":
    "A suggestion fills in the name, picture and VAT. Without one, Enter takes you to the price.",
  "catalog.editor.newItem.duplicate":
    "{name} is already in this category. It will be added once more.",
  "catalog.editor.newItem.discount":
    "Add a discount through ⋯ › Add a discount.",
  "catalog.editor.newCategory": "New category",
  "catalog.editor.newCategory.placeholder": "New category, e.g. Coffee",
  "catalog.editor.empty.title": "Your own categories",
  "catalog.editor.empty.description":
    "Type a name and press Enter. Then type the items right under the category: name, price, VAT.",
  "catalog.editor.empty.hint":
    "Add a discount or an item with a barcode from ⋯ at the top.",
  "catalog.editor.empty.heading": "No items yet",
  "catalog.editor.empty.intro":
    "Start with a ready menu, or type your own categories and items.",
  "catalog.editor.empty.or": "or",
  "catalog.starterPack.priceLabel": "Price of {name}",
  "catalog.starterPack.pricePlaceholder": "Price",
  "catalog.starterPack.unreadablePrice":
    "A marked price can't be read. Fix it, or clear it to skip the product.",
  "catalog.starterPack.pricingFailed":
    "An item for 0 needs a VAT rate, and one of yours has none. Type another price, or clear it to skip the product.",
  "catalog.starterPack.withoutTaxRate":
    "With tax documents on, every item needs a VAT rate, and one of these products has none. Add its rate in Settings, or clear its price to skip the product.",
  "catalog.starterPack.title": "Starter pack",
  "catalog.starterPack.description":
    "Type the prices of the products you sell. Only those with a price are added, with their name, picture and VAT from the library.",
  "catalog.starterPack.hint":
    "Products without a price are skipped. Enter goes to the next empty price.",
  "catalog.starterPack.add": "Add items ({count})",
  "catalog.starterPack.cancel": "Cancel",
  "catalog.editor.empty.packs.title": "Start with a ready menu",
  "catalog.editor.empty.packs.description":
    "Products from the library come with their name, picture and VAT. You type the prices.",
  "catalog.library.title": "Product library",
  "catalog.library.hint":
    "A product you pick goes to its category, or to the section where you have started typing an item. You type its price in the editor.",
  "catalog.library.hint.typing":
    "A product you pick now goes to {section}, where you have started typing an item. You type its price in the editor.",
  "catalog.library.packs": "Starter packs",
  "catalog.library.search": "Search the library",
  "catalog.library.search.clear": "Clear the library search",
  "catalog.library.empty": "No product matches.",
  "catalog.library.addCategory": "Add the whole category",
  "catalog.library.addCategory.label": "Add the whole category {name}",
  "catalog.library.add": "Add {name} to {section}",
  "catalog.library.addTo": "to {section}",
  "catalog.library.pending": "Waiting for a price",
  "catalog.library.pendingCount": "Waiting for a price: {count}",
  "catalog.library.discard": "Discard",
  "catalog.editor.related.title": "Add also:",
  "catalog.editor.related.dismiss": "Hide the suggestions",
  "catalog.editor.pending.drop": "Discard {name}",
  "catalog.editor.pending.hint":
    "Enter saves and goes to the next missing price · Tab: price → VAT · Esc discards",
  "catalog.editor.section.new": "New",
  "catalog.editor.leave.title": "Discard unfinished items?",
  "catalog.editor.leave.description":
    "These have no valid price yet, so they were not saved: {names}. If you leave, they will not be in the catalog.",
  "catalog.editor.leave.stay": "Stay",
  "catalog.editor.leave.discard": "Discard and leave",
  "settings.paymentAccounts.status.nativeOnly": "Only in the native app",
  "settings.cashuAccount.balance.switchUnit": "Switch the unit",
  "settings.fiat.czk.symbol": "Kč",
  "settings.fiat.eur.symbol": "€",
  "settings.fiat.usd.symbol": "$",
  "settings.profile.vatPayer": "VAT payer",
  "settings.bitcoin.mainMethod": "Main method",
  "settings.cashuAccount.qr.title": "Payment QR",
  "settings.cashuAccount.qr.both": "Both",
  "settings.cashuAccount.qr.cashu": "Cashu",
  "settings.cashuAccount.qr.lightning": "Lightning",
  "accountShare.title": "Account request",
  "accountShare.caller": "{caller} asks for this account",
  "accountShare.claimed": "The app calls itself “{claimed}”.",
  "accountShare.mismatch.title": "The names do not match",
  "accountShare.mismatch.description":
    "Android says this is {caller}, but the request claims to come from “{claimed}”. Approve only a request you started yourself, in an app you trust.",
  "accountShare.code.instructions": "Check that {caller} shows the same code:",
  "accountShare.account": "Account to share: {name}",
  "accountShare.warning.title": "Full access to the account",
  "accountShare.warning.description":
    "By approving, you give this app full access to the account and its money. {appName} support never asks you for this.",
  "accountShare.validFor": "Valid for {time}",
  "accountShare.approve": "Approve",
  "accountShare.reject": "Decline",
  "accountShare.expired":
    "The request has expired or was replaced by another one. Start it again in the app that asked.",
  "accountShare.none": "There is no account request to answer.",
  "settings.cardClosure.title": "Terminal closures",
  "settings.cardClosure.action": "Run the closure",
  "access.action.closeCardBatch": "Close the terminal",
  "access.action.exportForAccountant": "Export for the accountant",
  "access.action.exportSales": "Export sales",
  "settings.cardClosure.confirm.title": "Run the terminal closure?",
  "settings.cardClosure.confirm.description":
    "Card payments since the last closure will be sent for settlement.",
  "settings.cardClosure.confirm.cancel": "Cancel",
  "settings.cardClosure.thisTerminal.title": "This terminal",
  "settings.cardClosure.thisTerminal.description":
    "The closure sends the card payments taken on this terminal for settlement. Run it every day after the end of the shift.",
  "settings.cardClosure.thisTerminal.last": "Last closure",
  "settings.cardClosure.thisTerminal.never": "Not yet run",
  "settings.cardClosure.result.title": "Summary",
  "settings.cardClosure.result.payments": "Payments (incl. tips)",
  "settings.cardClosure.result.refunds": "Refunded payments",
  "settings.cardClosure.result.adjustments": "Payment adjustments",
  "settings.cardClosure.result.countAndAmount": "{count}× · {amount}",
  "settings.cardClosure.result.batch": "Batch number",
  "settings.cardClosure.result.shift": "Shift number",
  "settings.cardClosure.result.terminalTime": "Time on the terminal",
  "settings.cardClosure.result.batchAndShift": "Batch {batch}, shift {shift}",
  "settings.cardClosure.terminals.title": "All terminals",
  "settings.cardClosure.terminals.description":
    "A terminal can only be closed on the terminal itself.",
  "settings.cardClosure.terminals.notClosedToday": "Not closed today",
  "settings.cardClosure.terminals.closedToday": "Closed today",
  "settings.cardClosure.terminals.thisDevice": "This device",
  "settings.cardClosure.terminals.unknownDevice": "Unknown device",
  "settings.cardClosure.terminals.empty": "No closure has been run yet.",
  "settings.cardClosure.detail.title": "Closure detail",
  "settings.cardClosure.detail.notFound": "The closure could not be found.",
  "settings.cardClosure.result.device": "Terminal",
  "settings.cardClosure.history.title": "Closure history",
  "settings.cardClosure.history.empty": "No closures yet",
  "settings.cardClosure.error.failed":
    "The closure did not go through. Try again, or check it in the SwitchioPay app.",
  "settings.cardClosure.error.busy":
    "The terminal is handling another operation. Finish it and try again.",
  "settings.cardClosure.error.demo":
    "A real terminal closure cannot be run in a demo account.",
  "settings.cardClosure.error.unavailable":
    "The SwitchioPay app is not available on this device.",
  "settings.cardClosure.error.accountMissing":
    "Card payments are not turned on.",
  "settings.cardClosure.error.unknown":
    "We don't know whether the closure went through. Check it in the SwitchioPay app.",
  "settings.cardClosure.restored.closed": "The terminal closure is complete.",
  "settings.cardClosure.restored.unanswered":
    "A terminal closure got no answer from SwitchioPay. Check in the SwitchioPay app whether the batch was closed.",
  "settings.cardClosure.restored.unresolved":
    "The closure's result could not be read. Check it in the SwitchioPay app.",
  "settings.cardSwitchioAccount.closureLink": "Terminal closures",
  "devices.title": "Devices",
  "devices.nav.description":
    "Devices of this account and what each may do without the PIN",
  "devices.removedHere":
    "This device was removed from {name}. The account's data is deleted from it.",
  "access.action.removeDevice": "Remove a device",
  "settings.backup.title": "Backup",
  "settings.backup.description": "The recovery phrase of this account",
  "settings.backup.lead":
    "These 20 words bring the account back on a new phone. Whoever has them can open it too. If you lose them, not even we can restore them.",
  "settings.backup.show": "Show words",
  "settings.backup.hide": "Hide words",
  "settings.backup.save": "Save to password manager",
  "settings.backup.save.hint": "The words stay hidden while saving.",
  "settings.backup.save.again": "Save to password manager again",
  "settings.backup.copy": "Copy for password manager",
  "settings.backup.copy.hint":
    "This browser cannot save the words itself. Paste them into your password manager as a password.",
  "settings.backup.written": "I wrote them down",
  "settings.backup.done": "Backed up {date}",
  "settings.backup.missing": "Missing",
  "settings.backup.noManager.title":
    "Saving to a password manager is not possible here",
  "settings.backup.noManager.description":
    "Write the words on paper, or back the account up from another device where you have it open.",
  "settings.backup.confirmSaved.title": "Did the words get saved?",
  "settings.backup.confirmSaved.description":
    "The browser does not tell the app, so please confirm it yourself.",
  "settings.backup.confirmSaved.yes": "Yes, saved",
  "settings.backup.confirmSaved.no": "No",
  "settings.backup.check.title": "Which word is number {number}?",
  "settings.backup.check.step": "{step} of {total}",
  "settings.backup.check.description": "Look at your written copy.",
  "settings.backup.check.wrong": "That word does not match. Check your copy.",
  "settings.backup.check.back": "Back to the words",
  "settings.backends.title": "Backends",
  "settings.backends.description": "Servers this account syncs through",
  "settings.accounts.add.description":
    "Start a new business or open an account you already have",
  "settings.accounts.remove.confirm.otherDevices":
    "This device forgets the account and deletes its data, and changes it has not sent yet are never sent. It stays on the account's other devices.",
  "settings.accounts.remove.backupFirst.title":
    "Back up the recovery phrase first",
  "settings.accounts.remove.backupFirst.description":
    "{name} is on no other device and its recovery phrase is not backed up. Removed now, it would be gone for good.",
  "settings.accounts.remove.backupFirst.confirm": "Back up",
  "settings.features.title": "Experimental features",
  "settings.features.description":
    "Try out features that are not finished yet.",
  "settings.features.website": "Website",
  "settings.features.websiteDescription":
    "A public page for your business. Shows the Website tab in the menu and keeps the page up to date.",
  "settings.features.openingHours": "Opening hours",
  "settings.features.openingHoursDescription":
    "Set up your business's opening hours, with seasons, exceptions and public holidays.",
  "settings.openingHours.title": "Opening hours",
  "settings.openingHours.save": "Save",
  "settings.openingHours.delete": "Delete",
  "settings.openingHours.cancel": "Cancel",
  "settings.openingHours.closed": "Closed",
  "settings.openingHours.opens": "Opens",
  "settings.openingHours.closes": "Closes",
  "settings.openingHours.addInterval": "Add hours",
  "settings.openingHours.removeInterval": "Remove these hours",
  "settings.openingHours.midnight":
    "A closing time of 00:00 means open until midnight.",
  "settings.openingHours.interval.missingTime": "Pick both times.",
  "settings.openingHours.interval.closesBeforeOpens":
    "The closing time must be after the opening time.",
  "settings.openingHours.interval.overlap": "These hours overlap.",
  "settings.openingHours.from": "From",
  "settings.openingHours.to": "To",
  "settings.openingHours.rangeBackwards":
    "The end must not be before the start.",
  "settings.openingHours.tooLong": "At most 255 characters.",
  "settings.openingHours.week.title": "Week",
  "settings.openingHours.week.description": "Your usual hours, day by day.",
  "settings.openingHours.holidays.title": "Public holidays",
  "settings.openingHours.holidays.description":
    "Closed on the public holidays of the chosen country, unless an exception says otherwise.",
  "settings.openingHours.holidays.none": "Do not close",
  "settings.openingHours.seasons.title": "Seasons",
  "settings.openingHours.seasons.description":
    "A different week between two dates, such as summer hours.",
  "settings.openingHours.seasons.add": "Add season",
  "settings.openingHours.season.new": "New season",
  "settings.openingHours.season.edit": "Season",
  "settings.openingHours.season.unnamed": "Season",
  "settings.openingHours.season.notFound": "This season no longer exists.",
  "settings.openingHours.season.name": "Name",
  "settings.openingHours.season.namePlaceholder": "Summer",
  "settings.openingHours.season.nameDescription":
    "Optional. Public: it can appear on your business's public page.",
  "settings.openingHours.season.delete": "Delete season",
  "settings.openingHours.season.delete.title": "Delete this season?",
  "settings.openingHours.season.delete.description":
    "Its days go back to your usual week.",
  "settings.openingHours.exceptions.title": "Exceptions",
  "settings.openingHours.exceptions.description":
    "Closed or other hours on particular days, such as a holiday or an inventory.",
  "settings.openingHours.exceptions.add": "Add exception",
  "settings.openingHours.exception.new": "New exception",
  "settings.openingHours.exception.edit": "Exception",
  "settings.openingHours.exception.notFound":
    "This exception no longer exists.",
  "settings.openingHours.exception.mode": "Hours on these days",
  "settings.openingHours.exception.otherHours": "Other hours",
  "settings.openingHours.exception.note": "Note",
  "settings.openingHours.exception.notePlaceholder": "Inventory",
  "settings.openingHours.exception.noteDescription":
    "Optional. Public: it can appear on your business's public page.",
  "settings.openingHours.exception.delete": "Delete exception",
  "settings.openingHours.exception.delete.title": "Delete this exception?",
  "settings.openingHours.exception.delete.description":
    "These days follow the rest of your opening hours again.",
  "settings.openingHours.nextDays.title": "Next 14 days",
  "settings.openingHours.nextDays.description":
    "How your hours work out, day by day.",
  "settings.openingHours.source.exception": "Exception",
  "settings.openingHours.source.exceptionNote": "Exception: {note}",
  "settings.openingHours.source.holiday": "Public holiday",
  "settings.features.offers": "Menu",
  "settings.features.offersDescription":
    "Put together what you serve and show it on your website. Adds the Menu tab.",
  "settings.features.reservations": "Reservations",
  "settings.features.reservationsDescription":
    "Keep table bookings your staff take by phone or in person, on every device of the account. Adds the Reservations tab.",
  "settings.features.businessActivities": "Business activities",
  "settings.features.businessActivitiesDescription":
    "Items can be given a business activity, and the accountant's export of documents is split by it.",
  "settings.website.title": "Website",
  "settings.website.empty.title": "No site connected",
  "settings.website.empty.description":
    "Ask for a pairing link to your website, then connect it here.",
  "settings.website.connect": "Connect a site",
  "settings.website.connect.description":
    "Paste the pairing link you were given for your site. It works once.",
  "settings.website.connect.link": "Pairing link",
  "settings.website.connect.submit": "Connect",
  "settings.website.connect.error.invalid":
    "This is not a pairing link. Copy the whole link and try again.",
  "settings.website.connect.error.foreignSite":
    "This link leads to a site {appName} cannot connect to.",
  "settings.website.connect.error.missingCode":
    "The link is missing its pairing code. Copy the whole link, including the part after #.",
  "settings.website.connect.error.refused":
    "This pairing link has expired or was already used. Ask for a new one.",
  "settings.website.connect.error.unreachable":
    "Could not reach the site. Check your connection and try again.",
  "settings.website.cancel": "Cancel",
  "settings.website.notFound": "This site is no longer connected.",
  "settings.website.status.live": "Live",
  "settings.website.status.live.description":
    "Visitors see your latest changes.",
  "settings.website.status.hidden": "Not published",
  "settings.website.status.hidden.description":
    "Not published: visitors find nothing at this address.",
  "settings.website.status.waiting": "Waiting to publish",
  "settings.website.status.waiting.description":
    "Your latest changes have not reached the site yet. They are sent as soon as this device is online.",
  "settings.website.status.disconnected": "Disconnected",
  "settings.website.status.disconnected.description":
    "The site no longer accepts this connection. Ask for a new pairing link and connect again.",
  "settings.website.status.blocked": "Taken down",
  "settings.website.status.blocked.description":
    "The site has been taken down. Contact support to bring it back.",
  "settings.website.status.unreachable": "Unreachable",
  "settings.website.status.unreachable.description":
    "Could not reach the site. Your changes are kept and sent once it answers.",
  "settings.website.open": "Open the site",
  "settings.website.skipped":
    "Some fields of this site need a newer version of {appName}. Update it to fill them in.",
  "settings.website.unreadable":
    "This site needs a newer version of {appName}. Update it to edit the site.",
  "settings.website.required": "Fill this in.",
  "settings.website.invalid": "Check this value.",
  "settings.website.offer.none": "None",
  "settings.website.offer.off":
    "Menus are switched off: switch them on under Experimental features to edit them.",
  "settings.website.openingHours.edit": "Edit opening hours",
  "settings.website.openingHours.off":
    "Opening hours are switched off: switch them on under Experimental features to show them here.",
  "settings.website.published.label": "Published",
  "settings.website.published.description":
    "Off, the site shows nothing to visitors.",
  "settings.website.save": "Save",
  "settings.website.disconnect": "Disconnect",
  "settings.website.disconnect.title": "Disconnect {name}?",
  "settings.website.disconnect.description":
    "The site keeps showing what it last received. To take it down, switch Published off and save before you disconnect.",
  "offers.title": "Menu",
  "offers.new": "New menu",
  "offers.name.label": "Name",
  "offers.name.placeholder": "Lunch menu",
  "offers.name.invalid": "Enter a name of at most 255 characters.",
  "offers.cancel": "Cancel",
  "offers.empty.title": "No menu yet",
  "offers.empty.description":
    "Put together what you serve from your items and publish it on your website.",
  "offers.status.draft": "Draft",
  "offers.status.published": "Published",
  "offers.status.live": "On the website",
  "offers.status.scheduled": "Scheduled from {date}",
  "offers.status.ended": "Ended",
  "offers.notFound": "This menu no longer exists.",
  "offers.link.copy": "Copy link",
  "offers.link.copied": "Link copied.",
  "offers.link.copyFailed": "Could not copy the link.",
  "offers.link.open": "Open on website",
  "offers.link.copySite": "Copy the link to {site}",
  "offers.link.openSite": "Open {site}",
  "offers.moveUp": "Move up",
  "offers.moveDown": "Move down",
  "offers.section.add": "Add section",
  "offers.section.name.label": "Section name",
  "offers.section.delete": "Delete section",
  "offers.section.delete.confirm.title": "Delete {name}?",
  "offers.section.delete.confirm.description":
    "The section goes with all its items.",
  "offers.section.empty": "No dishes yet. Type the first one below.",
  "offers.sections.empty":
    "Add a section, such as Soups or Mains, then type its dishes.",
  "offers.items.add": "Add from the catalog",
  "offers.picker.search": "Search items",
  "offers.picker.search.clear": "Clear the search",
  "offers.picker.add": "Add {name}",
  "offers.picker.added": "{name} added",
  "offers.picker.empty": "No item matches.",
  "offers.picker.noItems": "Your catalog has no items yet.",
  "offers.done": "Done",
  "offers.line.title": "Item",
  "offers.line.description.label": "Description",
  "offers.line.description.placeholder": "Served with bread",
  "offers.line.description.invalid": "At most 255 characters.",
  "offers.line.price.label": "Price",
  "offers.line.availability.label": "Availability",
  "offers.line.availability.description":
    "Sold out shows struck through, hidden is left off the website.",
  "offers.line.available": "Available",
  "offers.line.soldOut": "Sold out",
  "offers.line.hidden": "Hidden",
  "offers.line.delete": "Remove from the menu",
  "offers.line.delete.confirm.title": "Remove {name}?",
  "offers.line.delete.confirm.description": "The item stays in your catalog.",
  "offers.line.delete.confirm.confirm": "Remove",
  "offers.duplicate": "Duplicate",
  "offers.copyName": "{name} (copy)",
  "offers.delete": "Delete menu",
  "offers.delete.confirm.title": "Delete {name}?",
  "offers.delete.confirm.description": "It also goes from your website.",
  "offers.delete.confirm.confirm": "Delete",
  "offers.publish": "Publish",
  "offers.unpublish": "Unpublish",
  "offers.repeatOn": "Repeat on {date}",
  "offers.more": "More actions",
  "offers.validity.current": "Validity: {validity}",
  "offers.validity.none": "No limit",
  "offers.validity.today": "Today",
  "offers.validity.tomorrow": "Tomorrow",
  "offers.validity.thisWeek": "This week",
  "offers.validity.custom": "Custom",
  "offers.newLine.name.label": "New dish",
  "offers.newLine.name.placeholder": "Dish name…",
  "offers.newLine.price.label": "Price of the new dish",
  "offers.newLine.suggestions": "Matching catalog items",
  "offers.newLine.suggestion": "Add {name} from the catalog",
  "offers.newLine.suggestion.added":
    "Add {name} from the catalog again, it is already in the menu",
  "offers.section.new.placeholder": "New section name…",
  "offers.section.target": "Add here",
  "offers.sections.emptyWithCatalog":
    "Name a section below and type its dishes, or pick a category or an item in the catalog.",
  "offers.catalog.title": "Catalog",
  "offers.catalog.other": "Other",
  "offers.catalog.addCategory": "Add the whole category",
  "offers.catalog.addCategory.label": "Add all of {name}",
  "offers.catalog.byCategory":
    "An item goes to the section named after its category. Choose Add here on a section to add to it instead.",
  "offers.catalog.target": "Adding to {name}.",
  "offers.catalog.byCategory.action": "Add by category",
  "offers.line.open": "Open {name}",
  "offers.validity.title": "Validity",
  "offers.validity.description":
    "The menu shows on your website only between these times. Without them, it shows for as long as it is published.",
  "offers.validity.from": "Valid from",
  "offers.validity.from.date": "Start date",
  "offers.validity.from.time": "Start time",
  "offers.validity.from.clear": "Clear the start",
  "offers.validity.to": "Valid to",
  "offers.validity.to.date": "End date",
  "offers.validity.to.time": "End time",
  "offers.validity.to.clear": "Clear the end",
  "offers.validity.dateMissing": "Pick a date too.",
  "offers.validity.backwards": "The end must not be before the start.",
  "offers.validity.since": "From {date}",
  "offers.validity.until": "Until {date}",
  "offers.defaultName": "Menu {date}",
  "offers.dailyName": "Daily menu {date}",
  "offers.group.live": "Live now",
  "offers.group.scheduled": "Scheduled",
  "offers.group.draft": "Drafts",
  "offers.group.past": "Past ({count})",
  "offers.newMenu.empty.title": "Empty",
  "offers.newMenu.empty.description": "Add sections and items yourself.",
  "offers.newMenu.today.title": "Today's daily menu",
  "offers.newMenu.today.description": "Valid today only.",
  "offers.newMenu.catalog.title": "From your catalog",
  "offers.newMenu.catalog.description":
    "A section for each category, with all its items.",
  "offers.newMenu.catalog.noItems": "Your catalog has no items yet.",
  "settings.receiptPrinter.title": "Printer",
  "settings.receiptPrinter.nav.none": "None",
  "settings.receiptPrinter.printer.title": "Receipt printer",
  "settings.receiptPrinter.printer.description":
    "A Bluetooth printer paired with this phone. The choice stays on this device.",
  "settings.receiptPrinter.printer.descriptionBuiltIn":
    "This terminal prints on its own printer, or on a Bluetooth printer paired with it. The choice stays on this device.",
  "settings.receiptPrinter.empty":
    "No printer is paired with this phone. Pair it in Android's Bluetooth settings with the PIN from its manual, often 0000.",
  "settings.receiptPrinter.openBluetoothSettings": "Open Bluetooth settings",
  "settings.receiptPrinter.showAll": "Show all paired devices",
  "settings.receiptPrinter.notPrinter": "Not a printer",
  "settings.receiptPrinter.builtIn": "Terminal printer",
  "settings.receiptPrinter.builtIn.description": "Built into this terminal",
  "settings.receiptPrinter.otherPrinter": "Other printer",
  "settings.receiptPrinter.remove": "Remove printer",
  "settings.receiptPrinter.choosePrinter": "Choose printer",
  "settings.receiptPrinter.browserPrinter": "Printer chosen in the browser",
  "settings.receiptPrinter.connectAnotherWay": "Connect another way",
  "settings.receiptPrinter.way.serialPort": "Over the Bluetooth serial port",
  "settings.receiptPrinter.way.bluetoothLe": "Over Bluetooth LE",
  "settings.receiptPrinter.bluetoothFlag.title":
    "Let Chrome remember the printer",
  "settings.receiptPrinter.bluetoothFlag.description":
    "Chrome forgets the printer when the page reloads, so the first print after a reload asks for it again. To make Chrome remember it, open this address, turn on “Use the new permissions backend for Web Bluetooth” and relaunch Chrome.",
  "settings.receiptPrinter.bluetoothFlag.copy": "Copy address",
  "settings.receiptPrinter.bluetoothFlag.copied": "Address copied",
  "settings.receiptPrinter.bluetoothFlag.copyFailed":
    "Could not copy the address",
  "settings.receiptPrinter.chosenGone":
    "Printer {name} is no longer paired with this phone.",
  "settings.receiptPrinter.charset.title": "Characters",
  "settings.receiptPrinter.charset.description":
    "How the printer gets its letters. Print a test page and choose the option whose line reads right.",
  "settings.receiptPrinter.charset.windows1250.title": "Windows-1250",
  "settings.receiptPrinter.charset.windows1250.description":
    "Most printers sold in Czechia, such as the DIR-E58V.",
  "settings.receiptPrinter.charset.cp852.title": "Latin 2",
  "settings.receiptPrinter.charset.cp852.description":
    "A printer set to code page 852, such as a Goojprt switched to it.",
  "settings.receiptPrinter.charset.plain.title": "Without diacritics",
  "settings.receiptPrinter.charset.plain.description":
    "Any printer. Letters print without their accents.",
  "settings.receiptPrinter.testPage": "Print test page",
  "settings.receiptPrinter.testPage.sent": "Test page sent to {name}",
  "settings.receiptPrinter.goojprt.title": "Goojprt printer",
  "settings.receiptPrinter.goojprt.description":
    "Experimental. A Goojprt printer prints Czech and Slovak letters only once it is switched to Latin 2.",
  "settings.receiptPrinter.goojprt.action": "Switch to Latin 2",
  "settings.receiptPrinter.goojprt.confirm.title":
    "Switch the printer to Latin 2?",
  "settings.receiptPrinter.goojprt.confirm.description":
    "This changes a setting stored in the printer itself and is meant for Goojprt printers. Another printer may print nonsense or change in a way {appName} cannot undo.",
  "settings.receiptPrinter.goojprt.confirm.cancel": "Cancel",
  "settings.receiptPrinter.goojprt.switched.title": "Printer switched",
  "settings.receiptPrinter.goojprt.switched.description":
    "Print a test page and check the Latin 2 line?",
  "settings.receiptPrinter.goojprt.switched.later": "Not now",
  "settings.receiptPrinter.failure.unsupported":
    "This device cannot print over Bluetooth.",
  "settings.receiptPrinter.failure.bluetoothOff":
    "Bluetooth is off. Turn it on and try again.",
  "settings.receiptPrinter.failure.permissionDenied":
    "Printing needs the nearby devices permission. Allow it in the app's settings.",
  "settings.receiptPrinter.failure.notPaired":
    "The printer is no longer paired with this phone. Pair it again or choose another printer.",
  "settings.receiptPrinter.failure.noAnswer":
    "The printer did not answer. Check that it is on and nearby.",
  "settings.receiptPrinter.failure.writeFailed":
    "The printer stopped taking the print. Try again.",
  "settings.receiptPrinter.failure.noAnswerOrBluetoothOff":
    "The printer did not answer. Check that Bluetooth is on and the printer is on and nearby.",
  "settings.receiptPrinter.failure.accessWithdrawn":
    "The browser no longer has access to the printer. Choose it again.",
  "settings.receiptPrinter.failure.outOfPaper":
    "The printer is out of paper. Put in a new roll and try again.",
  "settings.receiptPrinter.failure.overheated":
    "The printer is too hot. Let it cool down and try again.",
  "settings.receiptPrinter.failure.busy":
    "The printer is busy. Wait a moment and try again.",
  "settings.receiptPrinter.tryAgain": "Try again",
  "settings.receiptPrinter.openAppSettings": "Open app settings",
  "settings.accountTransactions.title": "Account transactions",
  "settings.accountTransactions.empty.title": "No transactions yet",
  "settings.accountTransactions.empty.description":
    "Money this account receives or sends will show up here.",
  "settings.accountTransactions.accountNotFound":
    "This account could not be found.",
  "settings.accountTransactions.incoming": "Incoming",
  "settings.accountTransactions.outgoing": "Outgoing",
  "settings.accountTransactions.linked.payment": "Payment",
  "settings.accountTransactions.linked.withdrawal": "Withdrawal",
  "settings.accountTransactions.detail.title": "Transaction",
  "settings.accountTransactions.detail.notFound":
    "This transaction could not be found.",
  "settings.accountTransactions.detail.direction": "Direction",
  "settings.accountTransactions.detail.kind": "Type",
  "settings.accountTransactions.detail.linked": "Linked to",
  "settings.accountTransactions.detail.constantSymbol": "Constant symbol",
  "settings.accountTransactions.detail.specificSymbol": "Specific symbol",
  "settings.accountTransactions.detail.exitSpeed": "Speed",
  "settings.accountTransactions.detail.cashuQuoteId": "Quote ID",
  "settings.accountTransactions.detail.cashuOperationId": "Cashu operation",
  "settings.accountTransactions.detail.coopExitRequestId": "Exit request",
  "settings.accountTransactions.detail.sparkInvoice": "Spark invoice",
  "settings.accountTransactions.detail.internalTransfer": "Internal transfer",
  "settings.accountTransactions.detail.sentToRecipient":
    "Sent to the recipient",
  "settings.accountTransactions.detail.paidByPayer": "Paid by the payer",
  "catalog.tablePlan.title": "Floor plan",
  "catalog.tablePlan.namePrefix": "Table",
  "catalog.tablePlan.undo": "Undo",
  "catalog.tablePlan.redo": "Redo",
  "catalog.tablePlan.more": "More actions",
  "catalog.tablePlan.arrange": "Arrange automatically",
  "catalog.tablePlan.arrange.description":
    "Puts the unplaced tables in free spots",
  "catalog.tablePlan.numbering": "Number tables",
  "catalog.tablePlan.numbering.description":
    "Renames the tables in the order you tap them",
  "catalog.tablePlan.roomSize": "Room size",
  "catalog.tablePlan.clear": "Clear plan",
  "catalog.tablePlan.clear.confirm.title": "Clear the plan?",
  "catalog.tablePlan.clear.confirm.description":
    "Every table leaves the plan and stays in the area, unplaced. Zones stay.",
  "catalog.tablePlan.zoom.in": "Zoom in",
  "catalog.tablePlan.zoom.out": "Zoom out",
  "catalog.tablePlan.zoom.fit": "Fit to window",
  "catalog.tablePlan.zoom.value": "{value} %",
  "catalog.tablePlan.metres": "{value} m",
  "catalog.tablePlan.size": "{w} × {h} m",
  "catalog.tablePlan.position": "X {x} m · Y {y} m",
  "catalog.tablePlan.unplaced": "Not on the plan",
  "catalog.tablePlan.summary":
    "On the plan: {placed} of {total} tables · {seats} seats",
  "catalog.tablePlan.dropToRemove": "Drop here to take it off the plan",
  "catalog.tablePlan.inspector.empty":
    "Tap a table or a zone to edit it. Hold a table to select several.",
  "catalog.tablePlan.seats": "Seats",
  "catalog.tablePlan.seats.decrease": "One seat fewer",
  "catalog.tablePlan.seats.increase": "One seat more",
  "catalog.tablePlan.width": "Width",
  "catalog.tablePlan.width.decrease": "Narrower",
  "catalog.tablePlan.width.increase": "Wider",
  "catalog.tablePlan.depth": "Depth",
  "catalog.tablePlan.depth.decrease": "Shallower",
  "catalog.tablePlan.depth.increase": "Deeper",
  "catalog.tablePlan.turn": "Turn 90°",
  "catalog.tablePlan.duplicate": "Duplicate",
  "catalog.tablePlan.place": "Place on the plan",
  "catalog.tablePlan.unplace": "Take off the plan",
  "catalog.tablePlan.openForm": "All details",
  "catalog.tablePlan.zone.untitled": "Zone",
  "catalog.tablePlan.zone.label": "Label",
  "catalog.tablePlan.zone.label.invalid": "Enter a shorter label.",
  "catalog.tablePlan.zone.add": "Labelled zone",
  "catalog.tablePlan.zone.delete": "Delete zone",
  "catalog.tablePlan.zone.delete.confirm.title": "Delete this zone?",
  "catalog.tablePlan.zone.delete.confirm.description":
    "The zone leaves the plan. The tables stay where they are.",
  "catalog.tablePlan.selection.title": "Selected tables: {count}",
  "catalog.tablePlan.selection.summary": "Seats: {seats}",
  "catalog.tablePlan.selection.clear": "Clear the selection",
  "catalog.tablePlan.align": "Align",
  "catalog.tablePlan.align.left": "Align left",
  "catalog.tablePlan.align.centre": "Align horizontal centres",
  "catalog.tablePlan.align.right": "Align right",
  "catalog.tablePlan.align.top": "Align top",
  "catalog.tablePlan.align.middle": "Align vertical centres",
  "catalog.tablePlan.align.bottom": "Align bottom",
  "catalog.tablePlan.distribute": "Distribute evenly",
  "catalog.tablePlan.distribute.horizontal": "Horizontally",
  "catalog.tablePlan.distribute.vertical": "Vertically",
  "catalog.tablePlan.add": "Add to the plan",
  "catalog.tablePlan.add.tables": "New table",
  "catalog.tablePlan.add.elements": "Elements",
  "catalog.tablePlan.add.hint":
    "A tap puts it in the first free spot. A new table also joins the list of tables.",
  "catalog.tablePlan.preset": "{shape} · {seats}",
  "catalog.tablePlan.preset.square": "Square",
  "catalog.tablePlan.preset.round": "Circle",
  "catalog.tablePlan.preset.rect": "Rectangle",
  "catalog.tablePlan.unplacedTables": "Unplaced: {count}",
  "catalog.tablePlan.unplacedTables.none":
    "Every table of this area is on the plan.",
  "catalog.tablePlan.noRoom":
    "There is no free spot left in the room, so a table stayed off the plan.",
  "catalog.tablePlan.empty.title": "Nothing on the plan yet",
  "catalog.tablePlan.empty.description":
    "Arrange the area's tables automatically, or add them one by one with Add to the plan.",
  "catalog.tablePlan.empty.description.wide":
    "Arrange the area's tables automatically, or tap the unplaced ones on the left one by one.",
  "catalog.tablePlan.empty.noTables":
    "This area has no tables yet. Add a new table to the plan.",
  "catalog.tablePlan.checks.ok": "No collisions",
  "catalog.tablePlan.checks.errors": "Errors: {count}",
  "catalog.tablePlan.checks.warnings": "Warnings: {count}",
  "catalog.tablePlan.checks.title": "Plan check",
  "catalog.tablePlan.checks.summary": "Errors: {errors} · warnings: {warnings}",
  "catalog.tablePlan.checks.show": "Show",
  "catalog.tablePlan.checks.footnote":
    "The plan saves with its errors too. Staff see the tables exactly as they stand here.",
  "catalog.tablePlan.issue.tablesOverlap": "{a} and {b} overlap",
  "catalog.tablePlan.issue.tablesOverlap.hint": "Guests would not fit at them.",
  "catalog.tablePlan.issue.tableOverlapsElement": "{table} overlaps {element}",
  "catalog.tablePlan.issue.tableOverlapsElement.hint":
    "Part of the table stands on the zone.",
  "catalog.tablePlan.issue.tableOutsideRoom":
    "{table} reaches {cm} cm past the walls",
  "catalog.tablePlan.issue.tableOutsideRoom.hint":
    "Part of the table lies outside the room.",
  "catalog.tablePlan.issue.duplicateTableName":
    "The name {name} is used by {count} tables",
  "catalog.tablePlan.issue.duplicateTableName.hint":
    "Staff could not tell these tables apart.",
  "catalog.tablePlan.issue.narrowPassage": "Only {cm} cm between {a} and {b}",
  "catalog.tablePlan.issue.narrowPassage.hint":
    "Staff need at least 60 cm to pass.",
  "catalog.tablePlan.numbering.hint":
    "Tap the tables in the order you want them numbered. A second tap takes the number back.",
  "catalog.tablePlan.numbering.prefix": "Prefix",
  "catalog.tablePlan.numbering.start": "Start at",
  "catalog.tablePlan.numbering.start.decrease": "Lower",
  "catalog.tablePlan.numbering.start.increase": "Higher",
  "catalog.tablePlan.numbering.progress": "Numbered: {count} of {total}",
  "catalog.tablePlan.numbering.leftToRight": "Left to right",
  "catalog.tablePlan.numbering.cancel": "Cancel",
  "catalog.tablePlan.numbering.apply": "Apply",
} as const
