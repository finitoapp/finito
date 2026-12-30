import { formatDate } from "@payky/app-shared/format-date"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { splitPhraseInput } from "@payky/app-shared/restore-words"
import {
  accountListQuery,
  deviceAccountDisplayName,
} from "@payky/core/evolu/device-account"
import { markRecoveryPhraseVerified } from "@payky/core/modules/app-settings/app-settings-actions"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { masterKeyToMnemonic } from "@payky/core/modules/shared/key-derivation"
import { useQuery } from "@tanstack/react-query"
import { useAtomValue } from "jotai"
import Check from "lucide-react-native/icons/check"
import Copy from "lucide-react-native/icons/copy"
import Eye from "lucide-react-native/icons/eye"
import EyeOff from "lucide-react-native/icons/eye-off"
import KeyRound from "lucide-react-native/icons/key-round"
import PencilLine from "lucide-react-native/icons/pencil-line"
import { useEffect, useState } from "react"
import { AppState } from "react-native"
import { Text, XStack, YStack } from "tamagui"
import { accountAtom } from "../../../atoms/account.ts"
import { routeLockedAtom } from "../../../atoms/route-locked.ts"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { Screen } from "../../../components/screen.tsx"
import { Alert, AlertTitle } from "../../../components/ui/alert.tsx"
import { Button } from "../../../components/ui/button.tsx"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../../components/ui/card.tsx"
import { Separator } from "../../../components/ui/separator.tsx"
import { useRequirePermission } from "../../../core/use-access.ts"
import {
  useDeviceEvoluQuery,
  useEvoluQuery,
} from "../../../hooks/use-evolu-query.ts"
import { usePreventScreenCapture } from "../../../hooks/use-prevent-screen-capture.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useToast } from "../../../hooks/use-toast.ts"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"
import {
  getPasswordManager,
  type PasswordManager,
  savePassword,
} from "../../../platform/password-manager"
import { fontSize } from "../../../theme/tokens.ts"
import { RecoveryCheckDialog } from "./recovery-check-dialog.tsx"
import { RecoveryWordsGrid } from "./recovery-words-grid.tsx"

/**
 * Settings → Backup: the active account's recovery phrase on one screen
 * (account/0015), where web's Payky keeps its card, intro, words and check
 * apart. The 20 words are masked until asked for, and the account is backed
 * up once a password manager saved them or the check of the written copy
 * passed.
 */
export function RecoveryBackupPage() {
  const { t } = useTranslation()
  const account = useAtomValue(accountAtom)

  return (
    <Screen>
      <FadeHeader title={t("settings.backup.title")} />
      <RecoveryBackup key={account.id} />
    </Screen>
  )
}

/** `check` masks the words again behind the check's dialog. */
type PhraseView = "hidden" | "words" | "check"

/** The label and hint of handing the words over, by what the platform can do. */
const saveKeys = {
  save: {
    label: "settings.backup.save",
    again: "settings.backup.save.again",
    hint: "settings.backup.save.hint",
    failed: "settings.security.mnemonic.savePasswords.failed",
  },
  clipboard: {
    label: "settings.backup.copy",
    again: "settings.backup.copy",
    hint: "settings.backup.copy.hint",
    failed: "settings.security.mnemonic.copyError",
  },
} as const satisfies Record<
  Exclude<PasswordManager, "none">,
  Record<"label" | "again" | "hint" | "failed", TranslationKey>
>

/**
 * The phrase is derived only while its words show or on its way to the
 * password manager, never stored or logged, and only after the owner
 * permission. The words hide again when the screen unmounts, the app leaves
 * the foreground or the PIN session ends; a save under way goes on, as the
 * system's sheet itself puts the app in the background.
 */
function RecoveryBackup() {
  const { t } = useTranslation()
  const locale = useLocale()
  const toast = useToast()
  const runToast = useRunToast()
  const { require } = useRequirePermission()
  const account = useAtomValue(accountAtom)
  const listed = useDeviceEvoluQuery(accountListQuery).data.find(
    ({ id }) => id === account.id
  )
  const name =
    listed === undefined ? account.name : deviceAccountDisplayName(listed)
  const [settings] = useEvoluQuery(settingsQuery).data
  const backedUpAt = settings?.recoveryPhraseVerifiedAt ?? null
  const [manager, setManager] = useState(getPasswordManager)
  const [view, setView] = useState<PhraseView>("hidden")
  const shown = view !== "hidden"
  const [saving, setSaving] = useState(false)
  const [confirming, setConfirming] = useState(false)

  const hide = () => setView("hidden")

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      // Anything but "active": Android takes the recents thumbnail when the
      // state turns "inactive", before "background" arrives.
      if (state !== "active") setView("hidden")
    })
    return () => subscription.remove()
  }, [])

  // The gate only hides this screen under the PIN pad: the check's dialog,
  // drawn in a portal, would stay over it, and the words come back after it.
  const routeLocked = useAtomValue(routeLockedAtom) === true
  useEffect(() => {
    if (routeLocked) setView("hidden")
  }, [routeLocked])

  const reveal = async () => {
    if (await require("admin", "access.action.revealRecoveryPhrase")) {
      setView("words")
    }
  }

  const markBackedUp = () => {
    hide()
    setConfirming(false)
    void runToast(async (run) => {
      await run.ok(markRecoveryPhraseVerified())
    })
  }

  const save = async (failed: TranslationKey) => {
    if (!(await require("admin", "access.action.revealRecoveryPhrase"))) return
    setSaving(true)
    // The end of the account's id, the same on all its devices, keeps two
    // accounts of one name apart in the password manager.
    const result = await savePassword(
      `${name} · ${account.id.slice(-4)}`,
      masterKeyToMnemonic(account.masterKey)
    )
    setSaving(false)
    if (result === "saved") markBackedUp()
    if (result === "handedOver") {
      hide()
      setConfirming(true)
    }
    if (result === "unavailable") {
      setManager("none")
      // The masked screen explains it in a card; elsewhere only the button goes.
      if (shown || backedUpAt !== null) {
        toast.error(t("settings.backup.noManager.title"))
      }
    }
    if (result === "failed") toast.error(t(failed))
  }

  const saveButton = (variant: "default" | "secondary", again = false) => {
    if (manager === "none") return null
    const keys = saveKeys[manager]
    return (
      <Button
        size="lg"
        variant={variant}
        label={t(again ? keys.again : keys.label)}
        iconStart={manager === "clipboard" ? Copy : KeyRound}
        pending={saving}
        onPress={() => void save(keys.failed)}
      />
    )
  }

  return (
    <YStack gap={16}>
      {backedUpAt === null ? null : (
        <Alert variant="success" icon={Check}>
          <AlertTitle>
            {t("settings.backup.done", {
              date: formatDate(new Date(backedUpAt), locale),
            })}
          </AlertTitle>
        </Alert>
      )}
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        color="muted-foreground"
      >
        {t("settings.backup.lead")}
      </Text>
      <Card gap={0} pb={0}>
        <CardContent pb={12}>
          {shown ? (
            <RevealedPhrase
              checking={view === "check"}
              onCheckingChange={(open) => setView(open ? "check" : "words")}
              onPassed={markBackedUp}
            />
          ) : (
            <RecoveryWordsGrid words={null} />
          )}
        </CardContent>
        <Separator />
        <Button
          size="lg"
          variant="ghost"
          rounded={0}
          label={t(shown ? "settings.backup.hide" : "settings.backup.show")}
          iconStart={shown ? EyeOff : Eye}
          onPress={() => (shown ? hide() : void reveal())}
        />
      </Card>
      {confirming ? (
        <Card>
          <CardHeader>
            <CardTitle>{t("settings.backup.confirmSaved.title")}</CardTitle>
            <CardDescription>
              {t("settings.backup.confirmSaved.description")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <XStack gap={8}>
              <Button
                flex={1}
                variant="secondary"
                label={t("settings.backup.confirmSaved.no")}
                onPress={() => setConfirming(false)}
              />
              <Button
                flex={1}
                label={t("settings.backup.confirmSaved.yes")}
                onPress={markBackedUp}
              />
            </XStack>
          </CardContent>
        </Card>
      ) : backedUpAt !== null ? (
        saveButton("secondary", true)
      ) : shown ? (
        <YStack gap={8}>
          <Button
            size="lg"
            label={t("settings.backup.written")}
            iconStart={PencilLine}
            onPress={() => setView("check")}
          />
          {manager === "clipboard" ? null : saveButton("secondary")}
        </YStack>
      ) : manager === "none" ? (
        <Card>
          <CardHeader>
            <CardTitle>{t("settings.backup.noManager.title")}</CardTitle>
            <CardDescription>
              {t("settings.backup.noManager.description")}
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <YStack gap={8}>
          {saveButton("default")}
          <Text
            fontSize={fontSize.xs}
            lineHeight={fontSize.xs}
            color="muted-foreground"
            style={{ textAlign: "center" }}
          >
            {t(saveKeys[manager].hint)}
          </Text>
        </YStack>
      )}
    </YStack>
  )
}

/** Mounted only while shown, so unmounting drops the zero-lifetime query and the phrase with it. */
function RevealedPhrase({
  checking,
  onCheckingChange,
  onPassed,
}: {
  readonly checking: boolean
  readonly onCheckingChange: (checking: boolean) => void
  readonly onPassed: () => void
}) {
  usePreventScreenCapture()
  const { id, masterKey } = useAtomValue(accountAtom)
  const phrase = useQuery({
    queryKey: ["recovery-phrase", id],
    queryFn: () => masterKeyToMnemonic(masterKey),
    gcTime: 0,
    staleTime: 0,
  })
  const words = phrase.data === undefined ? null : splitPhraseInput(phrase.data)

  return (
    <>
      {/* Masked behind the check, which would otherwise test nothing. */}
      <RecoveryWordsGrid words={checking ? null : words} />
      {words === null ? null : (
        <RecoveryCheckDialog
          words={words}
          open={checking}
          onOpenChange={onCheckingChange}
          onPassed={onPassed}
        />
      )}
    </>
  )
}
