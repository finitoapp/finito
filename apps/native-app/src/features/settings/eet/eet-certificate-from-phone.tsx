import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import {
  type EetCertificateError,
  type EetCertificateFile,
  readEetCertificateFile,
} from "@payky/core/integrations/eet/eet-certificate"
import { storeEetCertificate } from "@payky/core/modules/eet/eet-actions"
import * as Clipboard from "expo-clipboard"
import ClipboardPaste from "lucide-react-native/icons/clipboard-paste"
import FileKey from "lucide-react-native/icons/file-key"
import { useState } from "react"
import { Text, XStack, YStack } from "tamagui"
import { Button } from "../../../components/ui/button.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "../../../components/ui/field.tsx"
import { Icon } from "../../../components/ui/icon.tsx"
import { Input } from "../../../components/ui/input.tsx"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { eetNativeCrypto } from "../../../platform/eet-crypto"
import { pickCertificateFile } from "../../../platform/pick-certificate-file"
import { edge, fontSize, fontWeight, shape } from "../../../theme/tokens.ts"
import { CertificateSummary, SetupHeading } from "./eet-setup-parts.tsx"
import {
  footerButtonProps,
  type WizardNav,
  WizardScreen,
} from "./eet-setup-wizard.tsx"

export const certificateErrorKeys = {
  EetCertificateUnreadableError: "settings.eet.certificate.error.unreadable",
  EetCertificateWrongPasswordError: "settings.eet.setup.phone.wrongPassword",
  EetCertificateWithoutKeyError: "settings.eet.certificate.error.withoutKey",
  EetCertificateWithoutEicError: "settings.eet.certificate.error.withoutEic",
  EetCertificateExpiredError: "settings.eet.certificate.error.expired",
  EetCertificateNotYetValidError: "settings.eet.certificate.error.notYetValid",
} satisfies Record<EetCertificateError["type"], TranslationKey>

interface ChosenFile {
  readonly name: string
  readonly bytes: Uint8Array
}

/**
 * Step 4 from this phone: the downloaded PKCS#12 file and the password DIS+
 * showed, pasted with one tap. The file's bytes and the password live only
 * in this screen's state, never logged or put in a query, and go once the
 * certificate is stored; a password pasted here is then cleared from the
 * clipboard too, where the portal's copy button put it.
 */
export function EetCertificateFromPhone({
  nav,
  onStored,
}: {
  readonly nav: WizardNav
  readonly onStored: () => void
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const [file, setFile] = useState<ChosenFile | null>(null)
  const [password, setPassword] = useState("")
  const [pasted, setPasted] = useState(false)
  const [error, setError] = useState<TranslationKey | null>(null)
  const [pending, setPending] = useState(false)
  const [stored, setStored] = useState<EetCertificateFile | null>(null)

  const choose = async () => {
    const picked = await pickCertificateFile()
    if (picked === null) return
    setError(null)
    // Read at once, so a second try after a wrong password still has it:
    // the picker's cache copy is gone after one read.
    const bytes = await picked.read().catch(() => null)
    if (bytes === null) {
      setFile(null)
      setError("settings.eet.certificate.error.unreadable")
      return
    }
    setFile({ name: picked.name, bytes })
  }

  const paste = async () => {
    const text = await Clipboard.getStringAsync().catch(() => "")
    if (text === "") return
    setPassword(text.trim())
    setPasted(true)
    setError(null)
  }

  const upload = async () => {
    if (file === null) {
      setError("settings.eet.certificate.error.fileRequired")
      return
    }
    setPending(true)
    const certificate = await readEetCertificateFile({
      file: file.bytes,
      password,
      now: new Date(),
      native: eetNativeCrypto,
    })
    if (!certificate.ok) {
      setPending(false)
      setError(certificateErrorKeys[certificate.error.type])
      return
    }
    const saved = await runToast(async (run) => {
      await run.ok(
        storeEetCertificate({
          certificate: certificate.value,
          isTestCertificate: false,
        })
      )
    })
    setPending(false)
    if (!saved) return
    if (pasted) await Clipboard.setStringAsync("").catch(() => undefined)
    setFile(null)
    setPassword("")
    setPasted(false)
    setStored(certificate.value)
  }

  if (stored !== null) {
    return (
      <WizardScreen
        nav={nav}
        footer={
          <>
            <Button
              {...footerButtonProps}
              label={t("settings.eet.setup.result.continue")}
              onPress={onStored}
            />
            <Button
              {...footerButtonProps}
              variant="ghost"
              label={t("settings.eet.setup.result.another")}
              onPress={() => setStored(null)}
            />
          </>
        }
      >
        <SetupHeading title={t("settings.eet.setup.phone.title")} />
        <CertificateSummary certificate={stored} />
      </WizardScreen>
    )
  }

  return (
    <WizardScreen
      nav={nav}
      footer={
        <Button
          {...footerButtonProps}
          label={t("settings.eet.setup.phone.upload")}
          pending={pending}
          onPress={() => void upload()}
        />
      }
    >
      <SetupHeading
        title={t("settings.eet.setup.phone.title")}
        description={t("settings.eet.setup.phone.description")}
      />
      <Card>
        <CardContent>
          <FieldGroup>
            <Field>
              <FieldLabel>
                {t("settings.eet.certificate.file.label")}
              </FieldLabel>
              {file === null ? (
                <Button
                  label={t("settings.eet.setup.phone.pick")}
                  variant="outline"
                  iconStart={FileKey}
                  disabled={pending}
                  onPress={() => void choose()}
                />
              ) : (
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
              )}
            </Field>
            <Field>
              <FieldLabel>
                {t("settings.eet.certificate.password.label")}
              </FieldLabel>
              <XStack gap={8} items="center">
                <YStack flex={1}>
                  <Input
                    value={password}
                    invalid={error !== null}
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
                    onSubmitEditing={() => void upload()}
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
              {error !== null ? (
                <FieldError>{t(error)}</FieldError>
              ) : pasted ? (
                <FieldDescription>
                  {t("settings.eet.setup.phone.passwordHint")}
                </FieldDescription>
              ) : null}
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>
    </WizardScreen>
  )
}
