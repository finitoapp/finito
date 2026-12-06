import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { createDateDep } from "@payky/core/deps"
import {
  type EetCertificateFile,
  readEetCertificateFile,
} from "@payky/core/integrations/eet/eet-certificate"
import {
  type EetCertificateTransferPayload,
  parseEetCertificateTransferUri,
  startEetCertificateTransferTarget,
} from "@payky/core/integrations/eet/eet-certificate-transfer"
import {
  formatTransferCode,
  type TransferTargetState,
} from "@payky/core/integrations/nostr/nostr-account-transfer"
import { createNostrDep } from "@payky/core/integrations/nostr/nostr-client"
import { storeEetCertificate } from "@payky/core/modules/eet/eet-actions"
import { EetBase64Schema } from "@payky/core/modules/eet/eet-types"
import { eetBase64ToBytes } from "@payky/core/modules/eet/eet-utils"
import type {
  PaykyUriError,
  WrongPaykyUriTypeError,
} from "@payky/core/modules/shared/payky-uri"
import { useAtomValue } from "jotai"
import Lock from "lucide-react-native/icons/lock"
import Monitor from "lucide-react-native/icons/monitor"
import RotateCcw from "lucide-react-native/icons/rotate-ccw"
import ScanLine from "lucide-react-native/icons/scan-line"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { useEffect, useRef, useState } from "react"
import { ActivityIndicator } from "react-native"
import { Text, useTheme, XStack, YStack } from "tamagui"
import { evoluCounterAtom } from "../../../atoms/evolu-counter.ts"
import {
  QR_SCAN_TYPES,
  ScanCodeScanner,
} from "../../../components/scan-code-scanner.tsx"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "../../../components/ui/alert.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import { Icon } from "../../../components/ui/icon.tsx"
import { appBrand } from "../../../core/app-brand.ts"
import { nativeEnv } from "../../../core/native-env.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useScreenWakeLock } from "../../../hooks/use-screen-wake-lock.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { eetNativeCrypto } from "../../../platform/eet-crypto"
import { fontSize, fontWeight, shape } from "../../../theme/tokens.ts"
import { certificateErrorKeys } from "./eet-certificate-from-phone.tsx"
import {
  CertificateSummary,
  SetupHeading,
  StepList,
} from "./eet-setup-parts.tsx"
import {
  footerButtonProps,
  type WizardNav,
  WizardScreen,
} from "./eet-setup-wizard.tsx"

const scanErrorKeys = {
  NotPaykyUri: "accountTransfer.target.error.NotPaykyUri",
  UnknownPaykyUriType: "accountTransfer.target.error.UnknownPaykyUriType",
  UnsupportedPaykyUriVersion:
    "accountTransfer.target.error.UnsupportedPaykyUriVersion",
  InvalidPaykyUri: "accountTransfer.target.error.InvalidPaykyUri",
  WrongPaykyUriType: "accountTransfer.target.error.WrongPaykyUriType",
} satisfies Record<
  (PaykyUriError | WrongPaykyUriTypeError)["type"],
  TranslationKey
>

type FailureReason = Extract<TransferTargetState, { phase: "failed" }>["reason"]

const failureKeys = {
  cancelled: "settings.eet.setup.computer.failed.cancelled",
  conflict: "settings.eet.setup.computer.failed.conflict",
  codeMismatch: "settings.eet.setup.computer.failed.codeMismatch",
  timeout: "settings.eet.setup.computer.failed.timeout",
  network: "settings.eet.setup.computer.failed.network",
  invalid: "settings.eet.setup.computer.failed.invalid",
} satisfies Record<FailureReason, TranslationKey>

type View =
  | { readonly phase: "instructions" }
  | { readonly phase: "scan"; readonly error: TranslationKey | null }
  | { readonly phase: "connecting" }
  | { readonly phase: "code"; readonly code: string }
  | { readonly phase: "storing" }
  | { readonly phase: "stored"; readonly certificate: EetCertificateFile }
  | { readonly phase: "failed"; readonly message: TranslationKey }

/** `finito.fit/eet`: the landing page that sends the certificate. */
const computerPageAddress = `${new URL(appBrand.websiteUrl).host}/eet`

/**
 * Step 4 from a computer (eet/0016): the landing page at
 * `computerPageAddress` reads the downloaded file and shows a `payky:eet-cert`
 * QR; this phone scans it, shows the code the merchant types there, and
 * receives the file and its password encrypted between two throwaway keys.
 * The computer never gets the account. The certificate is checked again
 * here before it is stored, and nothing received is kept beyond this
 * screen's state. Leaving the screen or switching account cancels the
 * session.
 */
export function EetCertificateFromComputer({
  nav,
  onStored,
}: {
  readonly nav: WizardNav
  readonly onStored: () => void
}) {
  const { t } = useTranslation()
  const theme = useTheme()
  const runToast = useRunToast()
  const accountVersion = useAtomValue(evoluCounterAtom)
  const [view, setView] = useState<View>({ phase: "instructions" })
  const cancelRef = useRef<(() => void) | null>(null)
  useScreenWakeLock(view.phase === "connecting" || view.phase === "code")

  // biome-ignore lint/correctness/useExhaustiveDependencies: restarts on account switch only
  useEffect(() => () => cancelRef.current?.(), [accountVersion])

  const store = async (payload: EetCertificateTransferPayload) => {
    setView({ phase: "storing" })
    const certificate = await readEetCertificateFile({
      file: eetBase64ToBytes(EetBase64Schema.decode(payload.p12)),
      password: payload.password,
      now: new Date(),
      native: eetNativeCrypto,
    })
    if (!certificate.ok) {
      setView({
        phase: "failed",
        message: certificateErrorKeys[certificate.error.type],
      })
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
    setView(
      saved
        ? { phase: "stored", certificate: certificate.value }
        : { phase: "instructions" }
    )
  }

  const onScan = (text: string) => {
    if (view.phase !== "scan") return
    const pair = parseEetCertificateTransferUri(text)
    if (!pair.ok) {
      setView({ phase: "scan", error: scanErrorKeys[pair.error.type] })
      return
    }
    setView({ phase: "connecting" })
    const session = startEetCertificateTransferTarget(
      {
        ...createNostrDep(nativeEnv.EXPO_PUBLIC_PAYKY_NOSTR_RELAYS),
        ...createDateDep(),
      },
      {
        pair: pair.value,
        onState: (state) => {
          if (state.phase === "connecting") return
          if (state.phase === "code") {
            setView({ phase: "code", code: state.code })
            return
          }
          cancelRef.current = null
          if (state.phase === "received") {
            void store(state.payload)
            return
          }
          setView({ phase: "failed", message: failureKeys[state.reason] })
        },
      }
    )
    cancelRef.current = session.cancel
  }

  const cancelSession = () => {
    cancelRef.current?.()
    cancelRef.current = null
    setView({ phase: "instructions" })
  }

  if (view.phase === "stored") {
    return (
      <WizardScreen
        nav={nav}
        footer={
          <Button
            {...footerButtonProps}
            label={t("settings.eet.setup.result.continue")}
            onPress={onStored}
          />
        }
      >
        <SetupHeading title={t("settings.eet.setup.computer.title")} />
        <CertificateSummary certificate={view.certificate} />
      </WizardScreen>
    )
  }

  if (view.phase === "instructions") {
    return (
      <WizardScreen
        nav={nav}
        footer={
          <Button
            {...footerButtonProps}
            iconStart={ScanLine}
            label={t("settings.eet.setup.computer.scan")}
            onPress={() => setView({ phase: "scan", error: null })}
          />
        }
      >
        <SetupHeading
          title={t("settings.eet.setup.computer.title")}
          description={t("settings.eet.setup.computer.description")}
        />
        <XStack
          items="center"
          justify="center"
          gap={12}
          px={16}
          py={20}
          rounded={shape.card}
          bg="tile-primary-10"
        >
          <Icon icon={Monitor} size={24} color="accent-text" />
          <Text
            fontSize={fontSize["2xl"]}
            lineHeight={fontSize["2xl"]}
            fontWeight={fontWeight.bold}
            color="accent-text"
            select="text"
          >
            {computerPageAddress}
          </Text>
        </XStack>
        <StepList
          steps={[
            {
              id: "file",
              content: (
                <Text fontSize={fontSize.sm} lineHeight={fontSize.sm}>
                  {t("settings.eet.setup.computer.step1")}
                </Text>
              ),
            },
            {
              id: "qr",
              content: (
                <Text fontSize={fontSize.sm} lineHeight={fontSize.sm}>
                  {t("settings.eet.setup.computer.step2")}
                </Text>
              ),
            },
            {
              id: "code",
              content: (
                <Text fontSize={fontSize.sm} lineHeight={fontSize.sm}>
                  {t("settings.eet.setup.computer.step3")}
                </Text>
              ),
            },
          ]}
        />
        <Alert icon={Lock}>
          <AlertDescription>
            {t("settings.eet.setup.computer.secure")}
          </AlertDescription>
        </Alert>
      </WizardScreen>
    )
  }

  return (
    <WizardScreen
      nav={nav}
      footer={
        view.phase === "failed" ? (
          <Button
            {...footerButtonProps}
            iconStart={RotateCcw}
            label={t("accountTransfer.target.scanAgain")}
            onPress={() => setView({ phase: "scan", error: null })}
          />
        ) : view.phase === "storing" ? undefined : (
          <Button
            {...footerButtonProps}
            variant="secondary"
            label={t("accountTransfer.cancel")}
            onPress={cancelSession}
          />
        )
      }
    >
      {view.phase === "scan" ? (
        <>
          <SetupHeading
            title={t("settings.eet.setup.computer.scan")}
            description={t("settings.eet.setup.computer.scanInstructions")}
          />
          <ScanCodeScanner types={QR_SCAN_TYPES} onScan={onScan} />
          {view.error === null ? null : (
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color="destructive"
              role="alert"
            >
              {t(view.error)}
            </Text>
          )}
        </>
      ) : null}

      {view.phase === "connecting" || view.phase === "storing" ? (
        <XStack items="center" gap={8} aria-live="polite">
          <ActivityIndicator size="small" color={theme.primary.val} />
          <Text fontSize={fontSize.sm} lineHeight={fontSize.sm}>
            {t("settings.eet.setup.computer.connecting")}
          </Text>
        </XStack>
      ) : null}

      {view.phase === "code" ? (
        <>
          <SetupHeading
            title={t("settings.eet.setup.computer.code.title")}
            description={t("settings.eet.setup.computer.code.description")}
          />
          <Card>
            <CardContent>
              <YStack items="center" gap={20} py={12} aria-live="polite">
                <Text
                  fontSize="5xl"
                  lineHeight="5xl"
                  fontWeight="600"
                  letterSpacing={4.8}
                  text="center"
                  // Read digit by digit, not as one number.
                  aria-label={view.code.split("").join(" ")}
                  testID="eet-setup-transfer-code"
                >
                  {formatTransferCode(view.code)}
                </Text>
                <XStack items="center" gap={8}>
                  <ActivityIndicator
                    size="small"
                    color={theme["muted-foreground"].val}
                  />
                  <Text
                    fontSize={fontSize.sm}
                    lineHeight={fontSize.sm}
                    color="muted-foreground"
                  >
                    {t("settings.eet.setup.computer.code.waiting")}
                  </Text>
                </XStack>
              </YStack>
            </CardContent>
          </Card>
        </>
      ) : null}

      {view.phase === "failed" ? (
        <Alert variant="destructive" icon={TriangleAlert}>
          <AlertTitle>
            {t("settings.eet.setup.computer.failed.title")}
          </AlertTitle>
          <AlertDescription>{t(view.message)}</AlertDescription>
        </Alert>
      ) : null}
    </WizardScreen>
  )
}
