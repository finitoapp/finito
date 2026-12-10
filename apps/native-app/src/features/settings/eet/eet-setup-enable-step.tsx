import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import type { EetDeliveryOutcome } from "@payky/core/integrations/eet/eet-client"
import {
  enableEet,
  selectEetEnvironment,
  sendEetTestMessage,
} from "@payky/core/modules/eet/eet-actions"
import type { EetWarning } from "@payky/core/modules/eet/eet-types"
import { useQuery } from "@tanstack/react-query"
import { useAtomValue } from "jotai"
import Check from "lucide-react-native/icons/check"
import RotateCcw from "lucide-react-native/icons/rotate-ccw"
import ShieldCheck from "lucide-react-native/icons/shield-check"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { useState } from "react"
import { ActivityIndicator } from "react-native"
import { Text, useTheme, XStack, YStack } from "tamagui"
import { accountAtom } from "../../../atoms/account.ts"
import {
  Alert,
  AlertAction,
  AlertDescription,
} from "../../../components/ui/alert.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import { Icon } from "../../../components/ui/icon.tsx"
import { Separator } from "../../../components/ui/separator.tsx"
import { useAppRun } from "../../../hooks/use-app-run.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize, fontWeight } from "../../../theme/tokens.ts"
import { useEetSettings } from "../../shared/use-eet-settings.ts"
import { SetupHeading } from "./eet-setup-parts.tsx"
import {
  footerButtonProps,
  type WizardNav,
  WizardScreen,
} from "./eet-setup-wizard.tsx"
import { EetProductionPendingAlert } from "./eet-test-section.tsx"
import { EetTipOwnerChoice } from "./eet-tip-owner-choice.tsx"

/**
 * The warnings of the interface description (chapter 3.4.4) a merchant can
 * act on, in plain words; any other is shown as EET worded it.
 */
const warningKeys: Readonly<Partial<Record<number, TranslationKey>>> = {
  1: "settings.eet.setup.enable.verify.warning.eic",
  4: "settings.eet.setup.enable.verify.warning.clock",
  5: "settings.eet.setup.enable.verify.warning.clock",
  6: "settings.eet.setup.enable.verify.warning.unit",
}

const EIC_MISMATCH_WARNING = 1
const ESTABLISHMENT_FORMAT_WARNING = 6

/**
 * Step 5: what is stored, the verification message EET answers without
 * recording anything, whose the tips are, and the switch to live reporting.
 * The check goes to production even while the sandbox is selected, since
 * that is where turning on sends the sales; a failed check only informs, as
 * EET never blocks checkout (eet/0002).
 */
export function EetSetupEnableStep({
  nav,
  onFixUnit,
  onFixCertificate,
  onEnabled,
}: {
  readonly nav: WizardNav
  readonly onFixUnit: () => void
  readonly onFixCertificate: () => void
  readonly onEnabled: () => void
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const runToast = useRunToast()
  const { settings, tipOwner, isProductionAvailable, isEnabled, environment } =
    useEetSettings()
  // Reporting already runs live: a replaced certificate is all that changed,
  // and turning it on again would move `enabledAt` past payments not yet
  // reported.
  const alreadyLive = isEnabled && environment === "production"
  const verification = useVerification()
  const [pending, setPending] = useState(false)
  const eic = settings?.eic ?? null
  const establishmentId = settings?.establishmentId ?? null
  const validTo = settings?.validTo ?? null

  const enable = async () => {
    if (alreadyLive) {
      onEnabled()
      return
    }
    setPending(true)
    const enabled = await runToast(async (run) => {
      if (isProductionAvailable) {
        const selected = await run(selectEetEnvironment("production"))
        if (!selected.ok) {
          return "settings.eet.environment.testCertificateBlocksProduction"
        }
      }
      const result = await run(enableEet())
      return result.ok ? undefined : "settings.eet.enabled.incomplete"
    })
    setPending(false)
    if (enabled) onEnabled()
  }

  return (
    <WizardScreen
      nav={nav}
      footer={
        <>
          <Button
            {...footerButtonProps}
            label={t(
              alreadyLive
                ? "settings.eet.setup.enable.done"
                : "settings.eet.setup.enable.action"
            )}
            pending={pending}
            onPress={() => void enable()}
          />
          {alreadyLive ? null : (
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color="muted-foreground"
              text="center"
            >
              {t("settings.eet.setup.enable.note")}
            </Text>
          )}
        </>
      }
    >
      <SetupHeading
        title={t("settings.eet.setup.enable.title")}
        description={t("settings.eet.setup.enable.description")}
      />
      <Card>
        <CardContent>
          <YStack gap={12}>
            <SummaryRow
              label={t("settings.eet.setup.result.eic")}
              value={eic ?? ""}
            />
            <Separator />
            <SummaryRow
              label={t("settings.eet.overview.unit")}
              value={establishmentId ?? ""}
            />
            <Separator />
            <SummaryRow
              label={t("settings.eet.overview.certificateValidTo")}
              value={
                validTo === null
                  ? ""
                  : new Intl.DateTimeFormat(locale).format(new Date(validTo))
              }
            />
          </YStack>
        </CardContent>
      </Card>
      <VerificationResult
        verification={verification}
        onFixUnit={onFixUnit}
        onFixCertificate={onFixCertificate}
      />
      <EetTipOwnerChoice tipOwner={tipOwner} />
    </WizardScreen>
  )
}

function SummaryRow({
  label,
  value,
}: {
  readonly label: string
  readonly value: string
}) {
  return (
    <XStack items="center" gap={12}>
      <Icon icon={Check} size={18} color="success" />
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        flex={1}
        color="muted-foreground"
      >
        {label}
      </Text>
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        fontWeight={fontWeight.semibold}
      >
        {value}
      </Text>
    </XStack>
  )
}

/** The verification message's answer, asked once per stored configuration. */
function useVerification() {
  const appRun = useAppRun()
  const deviceId = useAtomValue(accountAtom).device.id
  const { settings } = useEetSettings()
  return useQuery({
    queryKey: [
      "eet",
      "setup-verification",
      settings?.eic ?? null,
      settings?.establishmentId ?? null,
      settings?.validTo ?? null,
    ],
    enabled:
      settings?.eic !== undefined &&
      settings.eic !== null &&
      settings.establishmentId !== null,
    retry: false,
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<EetDeliveryOutcome> => {
      await using run = appRun()
      const result = await run(
        sendEetTestMessage({
          kind: "verification",
          deviceId,
          environment: "production",
        })
      )
      if (!result.ok) throw result.error
      return result.value.outcome
    },
  })
}

function VerificationResult({
  verification,
  onFixUnit,
  onFixCertificate,
}: {
  readonly verification: ReturnType<typeof useVerification>
  readonly onFixUnit: () => void
  readonly onFixCertificate: () => void
}) {
  const { t } = useTranslation()
  const theme = useTheme()
  const eet = useEetSettings()
  // The check asks production whatever environment is stored, so it is
  // production's start that explains a failure, unless a test certificate
  // or a build without production sends it to the playground.
  const isBeforeProductionStart =
    eet.isProductionPending &&
    eet.isProductionAvailable &&
    !eet.isTestCertificate

  if (verification.isFetching) {
    return (
      <XStack items="center" gap={8} aria-live="polite">
        <ActivityIndicator size="small" color={theme.primary.val} />
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          color="muted-foreground"
        >
          {t("settings.eet.setup.enable.verify.pending")}
        </Text>
      </XStack>
    )
  }

  const retry = (
    <AlertAction>
      <Button
        size="sm"
        variant="outline"
        iconStart={RotateCcw}
        label={t("settings.eet.setup.enable.verify.retry")}
        onPress={() => void verification.refetch()}
      />
    </AlertAction>
  )

  const outcome = verification.data
  const succeeded =
    outcome !== undefined &&
    (outcome.type === "verified" || outcome.type === "accepted")
  if (!succeeded && isBeforeProductionStart) {
    return <EetProductionPendingAlert startsAt={eet.productionStartsAt} />
  }

  if (outcome === undefined) {
    return (
      <Alert variant="warning" icon={TriangleAlert}>
        <AlertDescription>
          {t("settings.eet.test.unavailable")}
        </AlertDescription>
        {retry}
      </Alert>
    )
  }

  if (outcome.type !== "verified" && outcome.type !== "accepted") {
    return (
      <Alert variant="warning" icon={TriangleAlert}>
        <AlertDescription>
          {t("settings.eet.setup.enable.verify.failed", {
            message:
              outcome.code === null
                ? outcome.message
                : `${outcome.message} (${outcome.code})`,
          })}
        </AlertDescription>
        {retry}
      </Alert>
    )
  }

  if (outcome.warnings.length === 0) {
    return (
      <Alert variant="success" icon={ShieldCheck}>
        <AlertDescription>
          {t("settings.eet.setup.enable.verify.ok")}
        </AlertDescription>
      </Alert>
    )
  }

  return (
    <Alert variant="warning" icon={TriangleAlert}>
      <AlertDescription>
        {describeWarnings(outcome.warnings, t).map((text) => (
          <Text key={text} fontSize={fontSize.xs} lineHeight={fontSize.xs}>
            {text}
          </Text>
        ))}
      </AlertDescription>
      <AlertAction>
        <XStack gap={8} flexWrap="wrap">
          {hasWarning(outcome.warnings, ESTABLISHMENT_FORMAT_WARNING) ? (
            <Button
              size="sm"
              variant="outline"
              label={t("settings.eet.setup.enable.verify.fixUnit")}
              onPress={onFixUnit}
            />
          ) : null}
          {hasWarning(outcome.warnings, EIC_MISMATCH_WARNING) ? (
            <Button
              size="sm"
              variant="outline"
              label={t("settings.eet.setup.result.another")}
              onPress={onFixCertificate}
            />
          ) : null}
        </XStack>
      </AlertAction>
    </Alert>
  )
}

/** Each warning once, in plain words where the merchant can act on it. */
const describeWarnings = (
  warnings: ReadonlyArray<EetWarning>,
  t: ReturnType<typeof useTranslation>["t"]
): ReadonlyArray<string> => [
  ...new Set(
    warnings.map((warning) => {
      const key = warningKeys[warning.code]
      return key === undefined
        ? t("settings.eet.setup.enable.verify.warning.other", {
            message: warning.message ?? "",
            code: String(warning.code),
          })
        : t(key)
    })
  ),
]

const hasWarning = (
  warnings: ReadonlyArray<EetWarning>,
  code: number
): boolean => warnings.some((warning) => warning.code === code)
