import { formatDate } from "@payky/app-shared/format-date"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { useNow } from "@payky/app-shared/use-now"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import {
  disableEet,
  enableEet,
  saveEetEstablishmentId,
} from "@payky/core/modules/eet/eet-actions"
import { latestEetVerificationQuery } from "@payky/core/modules/eet/eet-attempt-queries"
import {
  deriveEetOverviewStatus,
  deriveEetVerificationFailure,
  isWaitingForEet,
} from "@payky/core/modules/eet/eet-overview-utils"
import {
  eetSettingsQuery,
  unconfirmedEetReversalsQuery,
  unconfirmedEetSalesQuery,
} from "@payky/core/modules/eet/eet-queries"
import {
  type EetConfigurationGap,
  EetEstablishmentIdSchema,
  type EetOverviewStatus,
  type EetVerificationFix,
} from "@payky/core/modules/eet/eet-types"
import {
  deriveEetCertificateExpiry,
  eetPolicyWarnings,
  findEetConfigurationGaps,
  looksLikeDisEstablishmentId,
} from "@payky/core/modules/eet/eet-utils"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import { documentsAreOn } from "@payky/core/modules/legal-entity/legal-entity-utils"
import { methodPolicyChangesQuery } from "@payky/core/modules/method-policy/method-policy-queries"
import type { TimestampMs } from "@payky/core/modules/shared/schema"
import { Redirect, router, useLocalSearchParams } from "expo-router"
import type { LucideIcon } from "lucide-react-native"
import CircleCheck from "lucide-react-native/icons/circle-check"
import CircleQuestionMark from "lucide-react-native/icons/circle-question-mark"
import CircleX from "lucide-react-native/icons/circle-x"
import Clock from "lucide-react-native/icons/clock"
import FlaskConical from "lucide-react-native/icons/flask-conical"
import Pencil from "lucide-react-native/icons/pencil"
import ScrollText from "lucide-react-native/icons/scroll-text"
import SlidersHorizontal from "lucide-react-native/icons/sliders-horizontal"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { type ReactNode, useEffect, useRef, useState } from "react"
import { Text, View, XStack, YStack } from "tamagui"
import { z } from "zod"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { InlineEditField } from "../../../components/inline-edit-field.tsx"
import { Screen } from "../../../components/screen.tsx"
import {
  SettingsTile,
  SettingsTileList,
} from "../../../components/settings-tile.tsx"
import { SwitchRow } from "../../../components/switch-row.tsx"
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "../../../components/ui/alert.tsx"
import { Badge } from "../../../components/ui/badge.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { Icon } from "../../../components/ui/icon.tsx"
import {
  VerticalNav,
  VerticalNavRow,
} from "../../../components/vertical-nav.tsx"
import { useEetLogOwnerId } from "../../../hooks/use-eet-log-owner-id.ts"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../../hooks/use-evolu-query.ts"
import { useInlineChoice } from "../../../hooks/use-inline-choice.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useToast } from "../../../hooks/use-toast.ts"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize } from "../../../theme/tokens.ts"
import {
  MethodPolicySection,
  useCurrentMethodPolicies,
} from "../../shared/method-policy-section.tsx"
import { eetWarningView } from "../../shared/method-policy-view.ts"
import { useEetSettings } from "../../shared/use-eet-settings.ts"
import { eetHelpHref } from "./eet-help-page.tsx"
import { EetTipOwnerChoice } from "./eet-tip-owner-choice.tsx"
import { useSendEetVerification } from "./use-eet-verification.ts"

type Focusable = { readonly focus: () => void } | null

const establishmentIdCodec = z.codec(
  z.string(),
  EetEstablishmentIdSchema.nullable(),
  {
    decode: (value) => value.trim(),
    encode: (value) => value ?? "",
  }
)

const configurationGapKeys = {
  certificate: "settings.eet.gap.certificate",
  certificateExpired: "settings.eet.gap.certificateExpired",
  establishment: "settings.eet.gap.establishment",
} satisfies Record<EetConfigurationGap, TranslationKey>

/** What a failed verification says, for the fixes EET names a reason for. */
const verificationFixKeys = {
  certificate: "settings.eet.setup.enable.verify.warning.eic",
  unit: "settings.eet.setup.enable.verify.warning.unit",
  clock: "settings.eet.setup.enable.verify.warning.clock",
} satisfies Record<Exclude<EetVerificationFix, "other">, TranslationKey>

const certificateHref = "/settings/eet/certificate"

/**
 * Settings → EET: one page that is the setup and the overview at once,
 * drawn from what is stored (eet/0025). Above the settings at most one
 * status block, what needs the merchant or else that all is ready
 * (eet/0028); the switch, refusing while the number or the certificate is
 * missing; the
 * establishment number edited in its row; the certificate's row opening its
 * screen; once both are stored, whose the tips are and the EET policy; the
 * log and Advanced. `?step=certificate`, the expiry notification's old link,
 * opens the certificate's screen; `?check=unit`, which going live from the
 * sandbox returns with (eet/0025), opens the number for the merchant to
 * check, once.
 */
export function EetSettingsPage() {
  const { step, check } = useLocalSearchParams<{
    step?: string
    check?: string
  }>()
  if (step === "certificate") return <Redirect href={certificateHref} />
  return <EetSettings checkUnit={check === "unit"} />
}

function EetSettings({ checkUnit }: { readonly checkUnit: boolean }) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const verify = useSendEetVerification()
  const logOwnerId = useEetLogOwnerId()
  usePreloadEvoluQueries([
    eetSettingsQuery,
    unconfirmedEetSalesQuery,
    unconfirmedEetReversalsQuery,
    latestEetVerificationQuery(logOwnerId),
    methodPolicyChangesQuery("eet"),
    methodPolicyChangesQuery("document"),
    legalEntityQuery,
    settingsQuery,
  ])

  const eet = useEetSettings()
  const settings = eet.settings
  const establishmentId = settings?.establishmentId ?? null
  const validTo = settings?.validTo ?? null
  const now = useNow([validTo])
  const [verification] = useEvoluQuery(
    latestEetVerificationQuery(logOwnerId)
  ).data
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const [appSettings] = useEvoluQuery(settingsQuery).data
  const { data: sales } = useEvoluQuery(unconfirmedEetSalesQuery)
  const { data: reversals } = useEvoluQuery(unconfirmedEetReversalsQuery)
  const unitInput = useRef<Focusable>(null)
  // After going live the number is the trial's, maybe: focused to check it.
  useEffect(() => {
    if (checkUnit) unitInput.current?.focus()
  }, [checkUnit])

  const gaps = findEetConfigurationGaps({ validTo, establishmentId, now })
  const status = deriveEetOverviewStatus({
    enabledAt: settings?.enabledAt ?? null,
    environment: eet.environment,
    certificate: validTo === null ? null : { validTo },
    unconfirmed: [...sales, ...reversals],
    verificationFailure: deriveEetVerificationFailure({
      verification: verification ?? null,
      eic: settings?.eic ?? null,
      establishmentId,
      productionFrom: eet.productionFrom,
    }),
    configured: gaps.length === 0,
    documentsOn: documentsAreOn(legalEntity, appSettings),
    now,
  })
  const configured = establishmentId !== null && validTo !== null
  const waiting = [...sales, ...reversals].filter(isWaitingForEet).length

  return (
    <Screen>
      <FadeHeader
        title={t("settings.eet.title")}
        endAddon={
          <Button
            variant="ghost"
            size="icon"
            iconStart={CircleQuestionMark}
            aria-label={t("settings.eet.help.title")}
            onPress={() => router.push("/settings/eet/help")}
          />
        }
      />
      <EetStatusBlock
        status={status}
        startsAt={eet.isBeforeProductionStart ? eet.productionStartsAt : null}
        onFixUnit={() => unitInput.current?.focus()}
        onVerifyAgain={verify}
        onGoLive={
          eet.isTestCertificate
            ? () => router.push(certificateHref)
            : eet.isProductionAvailable
              ? // The merchant's own certificate in the sandbox they chose:
                // going live is choosing production again.
                () => router.push("/settings/eet/advanced")
              : null
        }
      />
      <YStack gap={8}>
        {checkUnit ? (
          <Alert variant="warning" icon={TriangleAlert}>
            <AlertDescription>
              {t("settings.eet.status.checkUnit")}
            </AlertDescription>
          </Alert>
        ) : null}
        <SettingsTileList>
          <VerticalNavRow
            item={{
              kind: "link",
              href: certificateHref,
              label: t("settings.eet.certificateScreen.title"),
              value: <CertificateValue />,
            }}
          />
          <SettingsTile
            title={t("settings.eet.overview.unit")}
            onPress={() => unitInput.current?.focus()}
            description={
              <Button
                variant="link"
                size="xs"
                px={0}
                minH={0}
                self="flex-start"
                label={t("settings.eet.establishment.where")}
                onPress={() => router.push(eetHelpHref("unit"))}
              />
            }
            trailing={
              <View w={160}>
                <InlineEditField
                  onEditFinished={() => {
                    if (checkUnit) router.setParams({ check: undefined })
                  }}
                  look="quiet"
                  label={t("settings.eet.establishment.label")}
                  placeholder={t("settings.eet.establishment.empty")}
                  keyboardType="number-pad"
                  defaultValue={establishmentId}
                  codec={establishmentIdCodec}
                  errorKey="settings.eet.establishment.invalid"
                  // A quiet field reads as text: the pencil says it edits.
                  trailing={
                    <Icon icon={Pencil} size={16} color="muted-foreground" />
                  }
                  inputRef={(element) => {
                    unitInput.current = element
                  }}
                  onSave={(next) =>
                    runToast(async (run) => {
                      if (next === null) {
                        return "settings.eet.establishment.invalid"
                      }
                      await run.ok(saveEetEstablishmentId(next))
                      if (eet.isEnabled) verify()
                    })
                  }
                />
              </View>
            }
          />
          <ReportingSwitch
            gaps={gaps}
            onEnabled={verify}
            // The status above says the day reporting starts.
            showStart={status.type !== "reporting"}
          />
        </SettingsTileList>
        {establishmentId !== null &&
        !looksLikeDisEstablishmentId(establishmentId) ? (
          <Alert variant="warning" icon={TriangleAlert}>
            <AlertDescription>
              {t("settings.eet.setup.unit.warning")}
            </AlertDescription>
          </Alert>
        ) : null}
      </YStack>
      {configured ? (
        <>
          <EetTipOwnerChoice tipOwner={eet.tipOwner} />
          <EetPolicy />
          {/* Nothing waits, nothing is logged and nothing advanced is
              needed before the number and a certificate (eet/0031). */}
          <VerticalNav
            items={[
              // Once set up, always there with its count, so nothing waiting shows
              // and the waiting ones stay a press away under a more urgent
              // status block (eet/0028).
              {
                kind: "link",
                id: "pending",
                href: "/settings/eet/pending",
                label: t("settings.eet.pending.title"),
                icon: <Icon icon={Clock} color="muted-foreground" />,
                value:
                  waiting === 0 ? (
                    <Badge variant="secondary" label="0" />
                  ) : (
                    <Badge
                      variant="secondary"
                      label={String(waiting)}
                      bg="warning-10"
                      labelColor="warning"
                    />
                  ),
              },
              // Once set up, always there: its screen holds its sync switch
              // (eet/0017). No count beside it, which would read the log here.
              {
                kind: "link",
                id: "log",
                href: "/settings/eet/log",
                label: t("settings.eet.log.title"),
                icon: <Icon icon={ScrollText} color="muted-foreground" />,
              },
              {
                kind: "link",
                id: "advanced",
                href: "/settings/eet/advanced",
                label: t("settings.eet.overview.advanced.title"),
                icon: (
                  <Icon icon={SlidersHorizontal} color="muted-foreground" />
                ),
              },
            ]}
          />
        </>
      ) : null}
      {configured ? null : (
        <XStack justify="center">
          <Button
            variant="link"
            size="sm"
            label={t("settings.eet.help.howToStart")}
            onPress={() => router.push("/settings/eet/help")}
          />
        </XStack>
      )}
    </Screen>
  )
}

/** How long a refused switch shows itself on before it flips back. */
const REFUSED_SWITCH_MS = 400

/**
 * Reporting on or off. While the stored settings leave a gap the switch
 * still takes the press: it shows itself on for a moment, flips back and
 * a toast names what is missing (eet/0025). On at once otherwise, the
 * verification message sent after it without being waited for (eet/0028).
 * Before production opens it says from when sales go out (eet/0018).
 */
function ReportingSwitch({
  gaps,
  onEnabled,
  showStart,
}: {
  readonly gaps: ReadonlyArray<EetConfigurationGap>
  readonly onEnabled: () => void
  /** Whether its description says the day reporting starts. */
  readonly showStart: boolean
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const runToast = useRunToast()
  const toast = useToast()
  const eet = useEetSettings()
  const cannotEnable = !eet.isEnabled && gaps.length > 0
  const [refused, setRefused] = useState(false)
  useEffect(() => {
    if (!refused) return
    const timeout = setTimeout(() => setRefused(false), REFUSED_SWITCH_MS)
    return () => clearTimeout(timeout)
  }, [refused])
  const enabled = useInlineChoice(eet.isEnabled, (checked) =>
    runToast(async (run) => {
      if (!checked) {
        await run.ok(disableEet())
        return undefined
      }
      const result = await run(enableEet())
      if (!result.ok) return "settings.eet.enabled.incomplete"
      onEnabled()
      return undefined
    })
  )

  const description =
    showStart && !cannotEnable && eet.isBeforeProductionStart
      ? t("settings.eet.enabled.startsOn", {
          date: formatDate(new Date(eet.productionStartsAt), locale),
        })
      : undefined

  return (
    <SwitchRow
      label={t("settings.eet.enabled.label")}
      {...(description === undefined ? {} : { description })}
      checked={refused || enabled.value}
      disabled={refused || enabled.saving}
      onCheckedChange={(checked) => {
        if (checked && cannotEnable) {
          setRefused(true)
          toast.error(
            t("settings.eet.enabled.missing", {
              missing: gaps
                .map((gap) => t(configurationGapKeys[gap]))
                .join(", "),
            })
          )
          return
        }
        void enabled.choose(checked)
      }}
    />
  )
}

/** The certificate row's value: none, until when, a test one, or expired. */
function CertificateValue() {
  const { t } = useTranslation()
  const locale = useLocale()
  const eet = useEetSettings()
  const validTo = eet.settings?.validTo ?? null
  const now = useNow([validTo])

  if (validTo === null) {
    return <ValueText>{t("settings.eet.certificate.notUploaded")}</ValueText>
  }
  if (eet.isTestCertificate) {
    return (
      <Badge
        variant="secondary"
        label={t("settings.eet.certificate.testBadge")}
        bg="info-10"
        labelColor="info"
      />
    )
  }
  const date = formatDate(new Date(validTo), locale)
  return deriveEetCertificateExpiry({ validTo: new Date(validTo), now }) ===
    "expired" ? (
    <ValueText color="destructive">
      {t("settings.eet.certificate.expiredOn", { date })}
    </ValueText>
  ) : (
    <ValueText>
      {t("settings.eet.certificateScreen.validUntil", { date })}
    </ValueText>
  )
}

function ValueText({
  children,
  color = "muted-foreground",
}: {
  readonly children: string
  readonly color?: "muted-foreground" | "destructive"
}) {
  return (
    <Text
      fontSize={fontSize.sm}
      lineHeight={fontSize.sm}
      color={color}
      numberOfLines={1}
    >
      {children}
    </Text>
  )
}

/**
 * The one status block (eet/0028), with its one action at most: a new
 * certificate, the number to fix (focused in its row), the verification
 * sent again where nothing in the app fixes it, or the way out of the
 * sandbox (`onGoLive`, none in a build without production). A calm state
 * says that all is ready, with no action.
 */
function EetStatusBlock({
  status,
  startsAt,
  onFixUnit,
  onVerifyAgain,
  onGoLive,
}: {
  readonly status: EetOverviewStatus
  /** When production opens, while reporting there waits for it (eet/0018). */
  readonly startsAt: TimestampMs | null
  readonly onFixUnit: () => void
  readonly onVerifyAgain: () => void
  readonly onGoLive: (() => void) | null
}): ReactNode {
  const { t } = useTranslation()
  const locale = useLocale()
  const toCertificate = () => router.push(certificateHref)
  const verifyAgain = {
    label: t("settings.eet.status.verifyAgain"),
    onPress: onVerifyAgain,
  }
  const verificationActions = {
    certificate: {
      label: t("settings.eet.status.otherCertificate"),
      onPress: toCertificate,
    },
    unit: {
      label: t("settings.eet.setup.enable.verify.fixUnit"),
      onPress: onFixUnit,
    },
    clock: verifyAgain,
    other: verifyAgain,
  } satisfies Record<EetVerificationFix, StatusAction>

  switch (status.type) {
    case "none":
      return null
    case "expired":
      return (
        <StatusAlert
          variant="destructive"
          icon={CircleX}
          title={t("settings.eet.status.expired.title")}
          description={t("settings.eet.status.expired.description", {
            date: formatDate(new Date(status.validTo), locale),
          })}
          action={{
            label: t("settings.eet.status.newCertificate"),
            onPress: toCertificate,
          }}
        />
      )
    case "unconfirmed":
      return (
        <StatusAlert
          variant="warning"
          icon={Clock}
          title={t("settings.eet.status.unconfirmed.title", {
            count: status.count,
          })}
          description={t("settings.eet.status.unconfirmed.description")}
          action={{
            label: t("settings.eet.pending.show"),
            onPress: () => router.push("/settings/eet/pending"),
          }}
        />
      )
    case "documentsOff":
      return (
        <StatusAlert
          variant="warning"
          icon={TriangleAlert}
          title={t("settings.eetPolicy.documentsOff.title")}
          description={t("settings.eetPolicy.documentsOff.description")}
          action={{
            label: t("settings.receipts.off.switchOn"),
            onPress: () => router.push("/settings/receipts"),
          }}
        />
      )
    case "verificationFailed":
      return (
        <StatusAlert
          variant="warning"
          icon={TriangleAlert}
          title={t("settings.eet.status.verification.title")}
          description={
            status.fix !== "other"
              ? t(verificationFixKeys[status.fix])
              : status.code === null
                ? t("settings.eet.setup.enable.verify.failed", {
                    message: status.message ?? "",
                  })
                : t("settings.eet.setup.enable.verify.warning.other", {
                    message: status.message ?? "",
                    code: String(status.code),
                  })
          }
          action={verificationActions[status.fix]}
        />
      )
    case "sandbox":
      return (
        <StatusAlert
          variant="info"
          icon={FlaskConical}
          title={t("settings.eet.overview.sandbox.title")}
          description={t("settings.eet.overview.sandbox.description")}
          {...(onGoLive === null
            ? {}
            : {
                action: {
                  label: t("settings.eet.overview.sandbox.goLive"),
                  onPress: onGoLive,
                },
              })}
        />
      )
    case "reporting":
      return (
        <StatusAlert
          variant="success"
          icon={CircleCheck}
          title={t("settings.eet.status.reporting.title")}
          description={
            startsAt === null
              ? t("settings.eet.status.reporting.description")
              : t("settings.eet.status.reporting.startsOn", {
                  date: formatDate(new Date(startsAt), locale),
                })
          }
        />
      )
    case "ready":
      return (
        <StatusAlert
          variant="info"
          icon={CircleCheck}
          title={t("settings.eet.status.ready.title")}
          description={t("settings.eet.status.ready.description")}
        />
      )
    case "expiresSoon":
      return (
        <StatusAlert
          variant="warning"
          icon={TriangleAlert}
          title={t("settings.eet.certificate.expiresSoon.title")}
          description={t("settings.eet.certificate.expiresSoon.description")}
          action={{
            label: t("settings.eet.overview.replaceCertificate"),
            onPress: toCertificate,
          }}
        />
      )
  }
}

interface StatusAction {
  readonly label: string
  readonly onPress: () => void
}

function StatusAlert({
  variant,
  icon,
  title,
  description,
  action,
}: {
  readonly variant: "destructive" | "warning" | "info" | "success"
  readonly icon: LucideIcon
  readonly title: string
  readonly description: string
  readonly action?: StatusAction
}) {
  return (
    <Alert variant={variant} icon={icon}>
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{description}</AlertDescription>
      {action === undefined ? null : (
        <AlertAction>
          <Button size="sm" label={action.label} onPress={action.onPress} />
        </AlertAction>
      )}
    </Alert>
  )
}

/**
 * Which payments are reported, per payment-method group (settings/0013),
 * and what the combination with documents leaves idle, warned of rather
 * than refused (eet/0021): the groups whose payments get no document by
 * themselves, disabled with the way to their document policy. Reporting
 * while documents are off is the status block's (eet/0030).
 */
function EetPolicy() {
  const { t } = useTranslation()
  const eet = useEetSettings()
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const [settings] = useEvoluQuery(settingsQuery).data
  const documentPolicies = useCurrentMethodPolicies("document")
  const eetPolicies = useCurrentMethodPolicies("eet")
  const warnings = eetWarningView(
    eetPolicyWarnings({
      eetEnabled: eet.isEnabled,
      documentsOn: documentsAreOn(legalEntity, settings),
      documentPolicies,
      eetPolicies,
    })
  )
  const documentNeverHint = (
    <XStack gap={8} items="flex-start">
      <Icon icon={TriangleAlert} size={16} color="warning" />
      <YStack flex={1} gap={4} items="flex-start">
        <Text fontSize={fontSize.xs} lineHeight={fontSize.xs}>
          {t("settings.eetPolicy.documentNever")}
        </Text>
        <Button
          variant="link"
          size="sm"
          label={t("settings.eetPolicy.changeInReceipts")}
          onPress={() => router.push("/settings/receipts")}
        />
      </YStack>
    </XStack>
  )

  return (
    <YStack gap={8}>
      <MethodPolicySection
        title={t("settings.eetPolicy.title")}
        footnote={[t("settings.eetPolicy.footnote")]}
        subject="eet"
        blocked={Object.fromEntries(
          [...warnings.documentNever].map((group) => [group, documentNeverHint])
        )}
      />
    </YStack>
  )
}
