# 0015 The backup is one screen, and a password manager save counts

Status: accepted
Date: 2026-12-30

## Context

`account/0009` left the backup on a path of four steps: a card with the
status, an introduction, the 20 words, then typing three of them back. The
only backup it knew in Finito was paper, although the introduction and the
help guide both sent people to a password manager. Someone who already
keeps their passwords there had to write down 20 words and type three of
them, and the settings said nowhere that the backup was missing.

Whether a password manager really saved something can be known on Android
only: Credential Manager answers once the user confirmed its sheet. Chromium's
`navigator.credentials.store()` resolves at once, before the user answers and
even when nothing is stored, and Safari and Firefox cannot save a password
from a page at all.

## Decision

In Finito:

- **The backup is one screen** (`/settings/security`, owner-only): what the
  20 words are for, the words masked, and under them the control that shows
  and hides them. `/settings/security/backup` is gone.
- **A password manager is the first choice.** "Save to password manager"
  hands the words over without showing them. The entry is named by the
  business and the end of the account's id, so two accounts of one name do
  not overwrite each other.
- **The account is backed up once** a password manager confirmed the save
  (Android), or the user confirmed it where the browser cannot tell, or the
  check of the written copy passed. All three write
  `appSettings.recoveryPhraseVerifiedAt`, whose meaning is now "backed up
  at"; it still holds no word and syncs between the account's devices.
- **What the platform can do decides the button.** Android and Chromium save;
  a browser that cannot gets "Copy for password manager" instead; a device
  without a password manager (a card terminal) says so and points to paper
  or to a phone.
- **The check is tapped, not typed**: three slots, four words of the phrase
  each. A wrong pick starts over with other slots, so tapping around does
  not pass it. The words are masked behind it.
- **Settings warn "Missing"** on the Backup row until the account is backed
  up, never on a demo account.
- **The restore form fills from the password manager** where the platform can
  read one. Only a password that is a valid recovery phrase is filled in: any
  other is refused without showing it.
- The words appear, and leave for the password manager or the clipboard, only
  after the owner permission. They hide again when the app leaves the
  foreground or the PIN session ends, and stay out of screen capture
  (account/0010), logs, error reports and stored state.

What `account/0009` decided otherwise still holds and is restated here:

- Backing up is optional and nothing is blocked by its absence, except
  removing an account no other device has (account/0011).
- The reminder is a notification raised by a background job, due after the
  account's first paid payment by any method until the account is backed up,
  never on a demo account, and only to a device with `admin`. "Back up" only
  opens the backup and does not snooze; "Later" snoozes it for 7 days on this
  device.

Payky, the web app, keeps `account/0009`'s screens as they are: it is no
longer developed, and its "Save to passwords" never marked the backup done.

## Alternatives considered

- Asking first whether to back up to a password manager or to paper: one more
  screen before anything happens, for a choice two buttons make.
- Linky's screen as it is, with no check and no status: nothing would tell a
  wrong transcription or a missing backup.
- Counting the browser's `store()` as saved: it resolves with nothing stored.
- Counting a revealed or copied phrase as a backup: neither says the words
  are kept anywhere.
- Keeping the typed check: on a phone it costs three words of typing and
  proves no more than picking them.
- Staying on the question after a wrong pick: its four words can be tapped
  through without a copy.

## Consequences

The words pass through the clipboard in Safari and Firefox, where other apps
can read them until they are replaced. A user who confirms a save that did
not happen has no backup, and the app cannot tell. The APK and the PWA are
different apps to a password manager, so an entry saved in one is not offered
in the other until the domain vouches for the app (`assetlinks.json`). The
password manager needs a native module, so an APK built before it, even with
a newer over-the-air update, offers paper only.

## Enforced by

- `packages/core/src/background-jobs/jobs/recovery-backup-reminder-job.test.ts > recovery backup reminder job > raises nothing before the first paid payment`
- `packages/core/src/background-jobs/jobs/recovery-backup-reminder-job.test.ts > recovery backup reminder job > raises the notification once a payment is paid`
- `packages/core/src/background-jobs/jobs/recovery-backup-reminder-job.test.ts > recovery backup reminder job > drops it while snoozed and raises it again once the snooze runs out`
- `packages/core/src/background-jobs/jobs/recovery-backup-reminder-job.test.ts > recovery backup reminder job > drops it once the phrase is verified`
- `packages/core/src/modules/app-settings/app-settings-utils.test.ts > isBackupReminderDue > shows after the first paid payment until verified`
- `packages/core/src/modules/app-settings/app-settings-utils.test.ts > isBackupReminderDue > shows nothing before a payment`
- `packages/core/src/modules/app-settings/app-settings-utils.test.ts > isBackupReminderDue > never shows on a demo account`
- `packages/core/src/modules/app-settings/app-settings-utils.test.ts > isBackupReminderDue > stays away until the snooze runs out`
- `packages/app-shared/src/recovery-backup.test.ts > backupReminderSnoozedUntil > puts the reminder off for a week`
- `packages/app-shared/src/recovery-backup.test.ts > createBackupQuestions > offers each slot's word once among other words of the phrase`
- `packages/core/src/modules/app-settings/app-settings-actions.test.ts > markRecoveryPhraseVerified > writes the stamp and stays verified when run again`
- `packages/core/src/modules/app-settings/app-settings-actions.test.ts > markRecoveryPhraseVerified > a settings row written without the column still counts as onboarded`
- `packages/core/src/modules/payment/payment-first-paid.test.ts > firstPaidPaymentQuery > finds nothing for a payment that was only created`
- `apps/native-app/src/platform/password-manager.test.ts > offers no password manager where the device has none`
- `apps/native-app/src/platform/password-manager.test.ts > passes on what the password manager answered and hides what it threw`
- `apps/native-app/src/platform/password-manager.test.ts > logs nothing about the password and forwards no provider message`
- `apps/native-app/src/platform/password-manager.web.test.ts > a Chromium browser > never claims a password was saved, only that it was handed over`
- `apps/native-app/src/platform/password-manager.web.test.ts > copies the password where the browser cannot save one`
- `apps/native-app/src/features/settings/security/security-settings-page.test.ts > shows and hands over the recovery phrase only behind the owner permission, never stored`
- `apps/native-app/src/features/settings/security/security-settings-page.test.ts > marks the account backed up only on a confirmed save or a passed check`
- `apps/native-app/src/features/settings/security/security-settings-page.test.ts > fills the restore form only with a valid recovery phrase`
- `apps/native-app/src/core/error-reporting.test.ts > native error reporting > records no tapped element, whose label may be a secret`
- `apps/web-app/e2e/recovery-backup.spec.ts > the backup reminder waits for the first payment and Later puts it off`
- `apps/web-app/src/hooks/use-active-notifications.test.ts > useActiveNotifications > hides the backup reminder from a device without admin`
