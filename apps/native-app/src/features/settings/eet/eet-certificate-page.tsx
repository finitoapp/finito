import { formatDate } from "@payky/app-shared/format-date"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import {
  type EetCertificateError,
  type EetCertificateFile,
  readEetCertificateFile,
} from "@payky/core/integrations/eet/eet-certificate"
import { storeOwnEetCertificate } from "@payky/core/modules/eet/eet-actions"
import * as Clipboard from "expo-clipboard"
import { router } from "expo-router"
import ClipboardPaste from "lucide-react-native/icons/clipboard-paste"
import FileKey from "lucide-react-native/icons/file-key"
import FilePlus from "lucide-react-native/icons/file-plus"
import Monitor from "lucide-react-native/icons/monitor"
import Smartphone from "lucide-react-native/icons/smartphone"
import { type ReactNode, useState } from "react"
import { Text, XStack, YStack } from "tamagui"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { Screen, screenPaddingX } from "../../../components/screen.tsx"
import { Button } from "../../../components/ui/button.tsx"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "../../../components/ui/field.tsx"
import { Icon } from "../../../components/ui/icon.tsx"
import { Input } from "../../../components/ui/input.tsx"
import { VerticalNav } from "../../../components/vertical-nav.tsx"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"
import { eetNativeCrypto } from "../../../platform/eet-crypto"
import { pickCertificateFile } from "../../../platform/pick-certificate-file"
import { edge, fontSize, fontWeight, shape } from "../../../theme/tokens.ts"
import { useEetSettings } from "../../shared/use-eet-settings.ts"
import { environmentErrorKeys } from "./eet-advanced-page.tsx"
import { useEetTrial } from "./use-eet-trial.ts"
import { useSendEetVerification } from "./use-eet-verification.ts"

export const certificateErrorKeys = {
  EetCertificateUnreadableError: "settings.eet.certificate.error.unreadable",
  EetCertificateWrongPasswordError: "settings.eet.setup.phone.wrongPassword",
  EetCertificateWithoutKeyError: "settings.eet.certificate.error.withoutKey",
  EetCertificateWithoutEicError: "settings.eet.certificate.error.withoutEic",
  EetCertificateExpiredError: "settings.eet.certificate.error.expired",
  EetCertificateNotYetValidError: "settings.eet.certificate.error.notYetValid",
} satisfies Record<EetCertificateError["type"], TranslationKey>

/**
 * Where the EET page is, which a stored certificate returns to. `checkUnit`
 * after going live from the sandbox: the page then asks for the
 * establishment number from MOJE daně in place of the trial's, once.
 */
export const backToEetSettings = (options?: { readonly checkUnit: boolean }) =>
  router.dismissTo(
    options?.checkUnit === true
      ? { pathname: "/settings/eet", params: { check: "unit" } }
      : "/settings/eet"
  )

interface ChosenFile {
  readonly name: string
  readonly bytes: Uint8Array
}

/** A failure, shown at the part it is about: the file or the password. */
interface CertificateFormError {
  readonly at: "file" | "password"
  readonly key: TranslationKey
}

type Phase =
  | { readonly kind: "choose" }
  | { readonly kind: "file"; readonly file: ChosenFile }
  | { readonly kind: "review"; readonly certificate: EetCertificateFile }

/**
 * `/settings/eet/certificate`: the cash register certificate, the first one
 * or its replacement, or the portal's steps to create one first. From this
 * device the system file picker opens at
 * once, then the password DIS+ showed, pasted with one tap; from another
 * device the transfer screen sends it (eet/0016). What was read is shown
 * before it is stored, so a wrong taxpayer's file is caught. The file's
 * bytes and the password live only in this screen's state, never logged or
 * put in a query, and go once the certificate is read; a password pasted
 * here is cleared from the clipboard once it is stored, where the portal's
 * copy button put it.
 */
export function EetCertificatePage() {
  const { t } = useTranslation()
  const trial = useEetTrial()
  const [phase, setPhase] = useState<Phase>({ kind: "choose" })
  const [password, setPassword] = useState("")
  const [pasted, setPasted] = useState(false)
  const [error, setError] = useState<CertificateFormError | null>(null)
  const [pending, setPending] = useState(false)
  const choose = async () => {
    const picked = await pickCertificateFile()
    if (picked === null) return
    setError(null)
    // Read at once, so a second try after a wrong password still has it:
    // the picker's cache copy is gone after one read.
    const bytes = await picked.read().catch(() => null)
    if (bytes === null) {
      setError({ at: "file", key: "settings.eet.certificate.error.unreadable" })
      return
    }
    setPhase({ kind: "file", file: { name: picked.name, bytes } })
  }

  const startTrial = async () => {
    if (await trial.start()) backToEetSettings()
  }

  const paste = async () => {
    const text = await Clipboard.getStringAsync().catch(() => "")
    if (text === "") return
    setPassword(text.trim())
    setPasted(true)
    setError(null)
  }

  const load = async (file: ChosenFile) => {
    setPending(true)
    const certificate = await readEetCertificateFile({
      file: file.bytes,
      password,
      now: new Date(),
      native: eetNativeCrypto,
    })
    setPending(false)
    if (!certificate.ok) {
      setError({
        at:
          certificate.error.type === "EetCertificateWrongPasswordError"
            ? "password"
            : "file",
        key: certificateErrorKeys[certificate.error.type],
      })
      return
    }
    setPassword("")
    setPhase({ kind: "review", certificate: certificate.value })
  }

  if (phase.kind === "review") {
    return (
      <EetCertificateReview
        title={t("settings.eet.certificateScreen.title")}
        certificate={phase.certificate}
        onSaved={async ({ wentLive }) => {
          if (pasted) await Clipboard.setStringAsync("").catch(() => undefined)
          backToEetSettings({ checkUnit: wentLive })
        }}
        another={{
          label: t("settings.eet.certificateScreen.another"),
          onPress: () => {
            setPasted(false)
            setPhase({ kind: "choose" })
            void choose()
          },
        }}
      />
    )
  }

  const lead = (
    <Text
      fontSize={fontSize.sm}
      lineHeight={fontSize.sm}
      color="muted-foreground"
    >
      {t("settings.eet.certificateScreen.lead")}
    </Text>
  )

  if (phase.kind === "choose") {
    return (
      <Screen>
        <FadeHeader title={t("settings.eet.certificateScreen.title")} />
        {lead}
        <YStack gap={8}>
          <Button
            variant="outline"
            iconStart={Smartphone}
            label={t("settings.eet.certificateScreen.thisDevice")}
            disabled={trial.pending}
            onPress={() => void choose()}
          />
          <Button
            variant="outline"
            iconStart={Monitor}
            label={t("settings.eet.certificateScreen.otherDevice")}
            disabled={trial.pending}
            onPress={() =>
              router.push("/settings/eet/certificate/other-device")
            }
          />
          {/* The portal's steps, which end in a way back here. */}
          <Button
            variant="outline"
            iconStart={FilePlus}
            label={t("settings.eet.certificateScreen.noCertificate")}
            disabled={trial.pending}
            onPress={() => router.push("/settings/eet/help/certificate")}
          />
          {error === null ? null : <FieldError>{t(error.key)}</FieldError>}
        </YStack>
        <YStack items="center" gap={4}>
          {/* A trial swaps the certificate for a test one: not offered over
              the merchant's own (useEetTrial). */}
          {trial.available ? (
            <Button
              variant="link"
              size="sm"
              label={t("settings.eet.certificateScreen.trial")}
              pending={trial.pending}
              onPress={() => void startTrial()}
            />
          ) : null}
        </YStack>
      </Screen>
    )
  }

  const { file } = phase
  return (
    <Screen
      footer={
        <CertificateFooter>
          <Button
            size="lg"
            w="100%"
            label={t("settings.eet.certificateScreen.load")}
            pending={pending}
            onPress={() => void load(file)}
          />
        </CertificateFooter>
      }
    >
      <FadeHeader title={t("settings.eet.certificateScreen.title")} />
      {lead}
      <FieldGroup>
        <Field>
          <FieldLabel>{t("settings.eet.certificate.file.label")}</FieldLabel>
          <XStack
            items="center"
            gap={10}
            minH={52}
            pl={12}
            pr={6}
            py={6}
            rounded={shape.control}
            bg="input-bg"
            {...edge("control")}
          >
            <Icon icon={FileKey} color="accent-text" />
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              flex={1}
              numberOfLines={1}
              fontWeight={fontWeight.semibold}
            >
              {file.name}
            </Text>
            <Button
              size="sm"
              variant="secondary"
              label={t("settings.eet.setup.phone.change")}
              disabled={pending}
              onPress={() => void choose()}
            />
          </XStack>
          {error?.at === "file" ? (
            <FieldError>{t(error.key)}</FieldError>
          ) : null}
        </Field>
        <Field>
          <FieldLabel>
            {t("settings.eet.certificate.password.label")}
          </FieldLabel>
          <XStack gap={8} items="center">
            <YStack flex={1}>
              <Input
                value={password}
                invalid={error?.at === "password"}
                disabled={pending}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="off"
                spellCheck={false}
                importantForAutofill="no"
                keyboardType="visible-password"
                onChangeText={(next) => {
                  setPassword(next)
                  setPasted(false)
                  setError(null)
                }}
                onSubmitEditing={() => void load(file)}
              />
            </YStack>
            <Button
              variant="secondary"
              iconStart={ClipboardPaste}
              label={t("settings.eet.setup.phone.paste")}
              disabled={pending}
              onPress={() => void paste()}
            />
          </XStack>
          {error?.at === "password" ? (
            <FieldError>{t(error.key)}</FieldError>
          ) : pasted ? (
            <FieldDescription>
              {t("settings.eet.setup.phone.passwordHint")}
            </FieldDescription>
          ) : null}
        </Field>
      </FieldGroup>
    </Screen>
  )
}

function CertificateFooter({ children }: { readonly children: ReactNode }) {
  return (
    <YStack px={screenPaddingX} pt={12} pb={16} gap={10}>
      {children}
    </YStack>
  )
}

/**
 * A certificate read but not stored yet, as its own screen: what it says
 * about itself (the tax ID the merchant checks, how long it is valid, that
 * it is a production one) under the one it replaces, and Save. Stored as
 * the merchant's own (`isTestCertificate: false`): only the official test
 * certificates are stored as test ones.
 */
export function EetCertificateReview({
  title,
  certificate,
  onSaved,
  another,
}: {
  readonly title: string
  readonly certificate: EetCertificateFile
  /** `wentLive` when saving it left the sandbox (`storeOwnEetCertificate`). */
  readonly onSaved: (saved: {
    readonly wentLive: boolean
  }) => void | Promise<void>
  /** A way back to read another certificate. */
  readonly another?: { readonly label: string; readonly onPress: () => void }
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const runToast = useRunToast()
  const eet = useEetSettings()
  const verify = useSendEetVerification()
  const [pending, setPending] = useState(false)
  const currentValidTo = eet.settings?.validTo ?? null

  const save = async () => {
    setPending(true)
    let wentLive = false
    const saved = await runToast(async (run) => {
      const result = await run(storeOwnEetCertificate({ certificate }))
      if (!result.ok) return environmentErrorKeys[result.error.type]
      wentLive = result.value.wentLive
      return undefined
    })
    setPending(false)
    if (!saved) return
    // Reporting already on checks the new certificate at once (eet/0026).
    if (eet.isEnabled) verify()
    await onSaved({ wentLive })
  }

  return (
    <Screen
      footer={
        <CertificateFooter>
          <Button
            size="lg"
            w="100%"
            label={t("settings.eet.certificateScreen.save")}
            pending={pending}
            onPress={() => void save()}
          />
          {another === undefined ? null : (
            <Button
              size="lg"
              w="100%"
              variant="ghost"
              label={another.label}
              disabled={pending}
              onPress={another.onPress}
            />
          )}
        </CertificateFooter>
      }
    >
      <FadeHeader title={title} />
      {currentValidTo === null ? null : (
        <VerticalNav
          items={[
            {
              kind: "static",
              label: t("settings.eet.certificateScreen.current"),
              value: t("settings.eet.certificateScreen.validUntil", {
                date: formatDate(new Date(currentValidTo), locale),
              }),
            },
          ]}
        />
      )}
      <VerticalNav
        title={t("settings.eet.certificateScreen.new")}
        testID="eet-certificate-review"
        items={[
          {
            kind: "static",
            id: "eic",
            label: (
              <YStack gap={4}>
                <Text
                  fontSize={fontSize.sm}
                  lineHeight={fontSize.sm}
                  fontWeight={fontWeight.medium}
                >
                  {t("settings.eet.setup.result.eic")}
                </Text>
                <Text
                  fontSize={fontSize.xs}
                  lineHeight={fontSize.xs}
                  color="muted-foreground"
                >
                  {t("settings.eet.certificateScreen.eicCheck")}
                </Text>
              </YStack>
            ),
            accessibilityLabel: `${t("settings.eet.setup.result.eic")}, ${certificate.eic}`,
            value: (
              <Text
                fontSize={fontSize.sm}
                lineHeight={fontSize.sm}
                fontWeight={fontWeight.semibold}
                testID="eet-certificate-eic"
              >
                {certificate.eic}
              </Text>
            ),
          },
          {
            kind: "static",
            id: "validTo",
            label: t("settings.eet.setup.result.validTo"),
            value: formatDate(certificate.validTo, locale),
          },
          ...(certificate.description === null
            ? []
            : [
                {
                  kind: "static" as const,
                  id: "label",
                  label: t("settings.eet.setup.result.label"),
                  value: certificate.description,
                },
              ]),
        ]}
      />
    </Screen>
  )
}
