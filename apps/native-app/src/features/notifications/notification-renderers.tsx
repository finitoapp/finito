import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { backupReminderSnoozedUntil } from "@payky/app-shared/recovery-backup"
import type { JobNotificationType } from "@payky/core/background-jobs/notifications"
import { snoozeBackupReminder } from "@payky/core/evolu/device-account"
import { router } from "expo-router"
import { useAtomValue } from "jotai"
import type { LucideIcon } from "lucide-react-native"
import Receipt from "lucide-react-native/icons/receipt"
import ShieldCheck from "lucide-react-native/icons/shield-check"
import Stamp from "lucide-react-native/icons/stamp"
import { accountAtom } from "../../atoms/account.ts"
import { deviceEvoluAtom } from "../../atoms/device-evolu.ts"

/** One of a notification card's buttons, in the order the card shows them. */
export interface NotificationAction {
  readonly label: TranslationKey
  readonly variant: "default" | "outline"
  readonly run: () => void
}

/**
 * How the app draws one type of notification a background job raises. The
 * permission that may see it is not here but in `notificationPermissions`
 * (`core/notification-permissions.ts`), which the dots read as well.
 */
export interface NotificationRenderer {
  readonly icon: LucideIcon
  readonly title: TranslationKey
  readonly description: TranslationKey
  /** A hook: called once per card render, in the same order every time. */
  readonly useActions: () => ReadonlyArray<NotificationAction>
}

/** Puts the backup reminder off for a week on this device (account/0007). */
function useSnoozeBackupReminder(): () => void {
  const account = useAtomValue(accountAtom)
  const deviceEvolu = useAtomValue(deviceEvoluAtom)
  return () => {
    snoozeBackupReminder(
      deviceEvolu,
      account.id,
      backupReminderSnoozedUntil(Date.now())
    )
  }
}

/**
 * Web's `notificationRenderers`: one renderer per notification type.
 * `satisfies Record` fails the build on a type without a renderer or a
 * renderer for a type that is gone.
 */
export const notificationRenderers = {
  recoveryPhraseBackup: {
    icon: ShieldCheck,
    title: "notifications.recoveryBackup.title",
    description: "notifications.recoveryBackup.description",
    useActions: () => {
      const snooze = useSnoozeBackupReminder()
      // Back up does not snooze: the reminder stays until the backup is
      // verified, so a backup left unfinished keeps the dot lit (account/0009).
      return [
        {
          label: "notifications.recoveryBackup.later",
          variant: "outline",
          run: snooze,
        },
        {
          label: "notifications.recoveryBackup.action",
          variant: "default",
          run: () => {
            router.push("/settings/security/backup")
          },
        },
      ]
    },
  },
  eetCertificateExpiring: {
    icon: Stamp,
    title: "notifications.eetCertificate.title",
    description: "notifications.eetCertificate.description",
    useActions: () => [
      {
        label: "notifications.eetCertificate.action",
        variant: "default",
        run: () => {
          // Straight to the wizard's certificate step.
          router.push({
            pathname: "/settings/eet",
            params: { step: "certificate" },
          })
        },
      },
    ],
  },
  documentsUndecided: {
    icon: Receipt,
    title: "notifications.documentsUndecided.title",
    description: "notifications.documentsUndecided.description",
    useActions: () => [
      {
        label: "notifications.documentsUndecided.action",
        variant: "default",
        run: () => {
          // Activity's payments, filtered to the undecided ones.
          router.navigate({
            pathname: "/activity",
            params: { filter: "undecided" },
          })
        },
      },
    ],
  },
} satisfies Record<JobNotificationType, NotificationRenderer>
