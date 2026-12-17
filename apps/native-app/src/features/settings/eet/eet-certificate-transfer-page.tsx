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
import { EetBase64Schema } from "@payky/core/modules/eet/eet-types"
import { eetBase64ToBytes } from "@payky/core/modules/eet/eet-utils"
import type {
  PaykyUriError,
  WrongPaykyUriTypeError,
} from "@payky/core/modules/shared/payky-uri"
import { useAtomValue } from "jotai"
import CircleX from "lucide-react-native/icons/circle-x"
import Clock from "lucide-react-native/icons/clock"
import RotateCcw from "lucide-react-native/icons/rotate-ccw"
import ScanLine from "lucide-react-native/icons/scan-line"
import { useEffect, useRef, useState } from "react"
import { ActivityIndicator } from "react-native"
import { Text, useTheme, XStack, YStack } from "tamagui"
import { evoluCounterAtom } from "../../../atoms/evolu-counter.ts"
import { FadeHeader } from "../../../components/fade-header.tsx"
import {
  QR_SCAN_TYPES,
  ScanCodeScanner,
} from "../../../components/scan-code-scanner.tsx"
import { Screen, screenPaddingX } from "../../../components/screen.tsx"
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "../../../components/ui/alert.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { Icon } from "../../../components/ui/icon.tsx"
import { nativeEnv } from "../../../core/native-env.ts"
import { useScreenWakeLock } from "../../../hooks/use-screen-wake-lock.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { eetNativeCrypto } from "../../../platform/eet-crypto"
import { fontSize } from "../../../theme/tokens.ts"
import {
  backToEetSettings,
  certificateErrorKeys,
  EetCertificateReview,
} from "./eet-certificate-page.tsx"
import {
  certificatePageAddress,
  PortalText,
  strong,
} from "./eet-help-guides.tsx"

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
  | { readonly phase: "reading" }
  | { readonly phase: "review"; readonly certificate: EetCertificateFile }
  | { readonly phase: "failed"; readonly message: TranslationKey }

/**
 * `/settings/eet/certificate/other-device` (eet/0016): the landing page at
 * `certificatePageAddress` reads the file downloaded on a computer or
 * another phone and shows a `payky:eet-cert` QR; this phone scans it, shows
 * the code the merchant types there, and receives the file and its
 * password encrypted between two throwaway keys. The other device never
 * gets the account. The certificate is read again here and shown before it
 * is stored, as one picked on this device is; nothing received is kept
 * beyond this screen's state. Every failure is one block with its reason
 * and the way to start over. Leaving the screen or switching account
 * cancels the session.
 */
export function EetCertificateTransferPage() {
  const { t } = useTranslation()
  const theme = useTheme()
  const accountVersion = useAtomValue(evoluCounterAtom)
  const [view, setView] = useState<View>({ phase: "instructions" })
  const cancelRef = useRef<(() => void) | null>(null)
  useScreenWakeLock(view.phase === "connecting" || view.phase === "code")
  const title = t("settings.eet.certificateScreen.otherDevice")

  // biome-ignore lint/correctness/useExhaustiveDependencies: restarts on account switch only
  useEffect(() => () => cancelRef.current?.(), [accountVersion])

  const read = async (payload: EetCertificateTransferPayload) => {
    setView({ phase: "reading" })
    const certificate = await readEetCertificateFile({
      file: eetBase64ToBytes(EetBase64Schema.decode(payload.p12)),
      password: payload.password,
      now: new Date(),
      native: eetNativeCrypto,
    })
    setView(
      certificate.ok
        ? { phase: "review", certificate: certificate.value }
        : {
            phase: "failed",
            message: certificateErrorKeys[certificate.error.type],
          }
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
            void read(state.payload)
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

  if (view.phase === "review") {
    return (
      <EetCertificateReview
        title={title}
        certificate={view.certificate}
        onSaved={({ wentLive }) => backToEetSettings({ checkUnit: wentLive })}
      />
    )
  }

  const footer =
    view.phase === "instructions" ? (
      <Button
        size="lg"
        w="100%"
        iconStart={ScanLine}
        label={t("settings.eet.transfer.scan")}
        onPress={() => setView({ phase: "scan", error: null })}
      />
    ) : view.phase === "failed" || view.phase === "reading" ? null : (
      <Button
        size="lg"
        w="100%"
        variant="secondary"
        label={t("accountTransfer.cancel")}
        onPress={cancelSession}
      />
    )

  return (
    <Screen
      footer={
        footer === null ? undefined : (
          <YStack px={screenPaddingX} pt={12} pb={16}>
            {footer}
          </YStack>
        )
      }
    >
      <FadeHeader title={title} />

      {view.phase === "instructions" ? (
        <PortalText
          muted
          text={t("settings.eet.transfer.description", {
            address: strong(certificatePageAddress),
          })}
        />
      ) : null}

      {view.phase === "scan" ? (
        <>
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color="muted-foreground"
          >
            {t("settings.eet.transfer.scanInstructions")}
          </Text>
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

      {view.phase === "connecting" || view.phase === "reading" ? (
        <XStack items="center" gap={8} aria-live="polite">
          <ActivityIndicator size="small" color={theme.primary.val} />
          <Text fontSize={fontSize.sm} lineHeight={fontSize.sm}>
            {t("settings.eet.transfer.connecting")}
          </Text>
        </XStack>
      ) : null}

      {view.phase === "code" ? (
        <YStack items="center" gap={20} py={40} aria-live="polite">
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color="muted-foreground"
          >
            {t("settings.eet.transfer.code")}
          </Text>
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
            <Icon icon={Clock} size={16} color="muted-foreground" />
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color="muted-foreground"
            >
              {t("settings.eet.transfer.waiting")}
            </Text>
          </XStack>
        </YStack>
      ) : null}

      {view.phase === "failed" ? (
        <Alert variant="destructive" icon={CircleX}>
          <AlertTitle>
            {t("settings.eet.setup.computer.failed.title")}
          </AlertTitle>
          <AlertDescription>{t(view.message)}</AlertDescription>
          <AlertAction>
            <Button
              size="sm"
              iconStart={RotateCcw}
              label={t("settings.eet.transfer.restart")}
              onPress={() => setView({ phase: "instructions" })}
            />
          </AlertAction>
        </Alert>
      ) : null}
    </Screen>
  )
}
