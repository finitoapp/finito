import { formatDate } from "@payky/app-shared/format-date"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { useNow } from "@payky/app-shared/use-now"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import {
  disableEet,
  enableEet,
  saveEetEstablishmentId,
  selectEetEnvironment,
} from "@payky/core/modules/eet/eet-actions"
import { latestEetVerificationQuery } from "@payky/core/modules/eet/eet-attempt-queries"
import {
  deriveEetOverviewStatus,
  deriveEetVerificationFailure,
  isCurrentEetVerification,
} from "@payky/core/modules/eet/eet-overview-utils"
import {
  eetSettingsQuery,
  unconfirmedEetReversalsQuery,
  unconfirmedEetSalesQuery,
} from "@payky/core/modules/eet/eet-queries"
import {
  type EetConfigurationGap,
  EetEstablishmentIdSchema,
} from "@payky/core/modules/eet/eet-types"
import {
  deriveEetCertificateExpiry,
  type EetLeftOutReason,
  findEetConfigurationGaps,
  looksLikeDisEstablishmentId,
  methodGroupsLeftOutOfEet,
} from "@payky/core/modules/eet/eet-utils"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import { documentsAreOn } from "@payky/core/modules/legal-entity/legal-entity-utils"
import { methodPolicyChangesQuery } from "@payky/core/modules/method-policy/method-policy-queries"
import { methodGroups } from "@payky/core/modules/method-policy/method-policy-types"
import { Redirect, router, useLocalSearchParams } from "expo-router"
import CircleQuestionMark from "lucide-react-native/icons/circle-question-mark"
import ListChecks from "lucide-react-native/icons/list-checks"
import Pencil from "lucide-react-native/icons/pencil"
import SlidersHorizontal from "lucide-react-native/icons/sliders-horizontal"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { useEffect, useRef, useState } from "react"
import { Text, View } from "tamagui"
import { z } from "zod"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { InlineEditField } from "../../../components/inline-edit-field.tsx"
import { Screen } from "../../../components/screen.tsx"
import { Section } from "../../../components/section.tsx"
import {
  SettingsTile,
  SettingsTileList,
} from "../../../components/settings-tile.tsx"
import { SwitchRow } from "../../../components/switch-row.tsx"
import { Alert, AlertDescription } from "../../../components/ui/alert.tsx"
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
import type { ThemeColor } from "../../../theme/themes.ts"
import { fontSize } from "../../../theme/tokens.ts"
import {
  methodGroupLabelKeys,
  methodPolicyDescriptionKeys,
  useCurrentMethodPolicies,
} from "../../shared/method-policy-section.tsx"
import { useEetSettings } from "../../shared/use-eet-settings.ts"
import { environmentErrorKeys } from "./eet-advanced-page.tsx"
import { EetConnectionRow, useEetTestMessage } from "./eet-connection-row.tsx"
import {
  certificateHref,
  type EetLeftOut,
  EetStatusBlock,
} from "./eet-status-block.tsx"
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

/** What leaves a group out, after the group's name: "Bitcoin: never". */
const leftOutReasonKeys = {
  never: "settings.methodPolicy.never",
  noDocument: "settings.eet.partial.noDocument",
  ask: "settings.methodPolicy.ask",
} satisfies Record<EetLeftOutReason, TranslationKey>

/** The same when it leaves out every group. */
const leftOutEverywhereKeys = {
  never: methodPolicyDescriptionKeys.eet.never,
  noDocument: "settings.eetPolicy.documentNever",
  ask: methodPolicyDescriptionKeys.eet.ask,
} satisfies Record<EetLeftOutReason, TranslationKey>

const configurationGapKeys = {
  certificate: "settings.eet.gap.certificate",
  certificateExpired: "settings.eet.gap.certificateExpired",
  establishment: "settings.eet.gap.establishment",
} satisfies Record<EetConfigurationGap, TranslationKey>

/**
 * Settings → EET: one page that is the setup and the overview at once,
 * drawn from what is stored (eet/0034). One card heads it: how EET is doing,
 * the switch, refusing while the number or the certificate is missing, the
 * connection test, and a word when not every payment is reported. Under it
 * what the portal MOJE daně gives: the certificate's row opening its screen
 * and the establishment number edited in its row; once both are stored,
 * whose the tips are, every sale for EET and Advanced.
 * `?step=certificate`, the expiry notification's old link, opens the
 * certificate's screen; `?check=unit`, which going live from the sandbox
 * returns with, opens the number for the merchant to check, once.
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
  const locale = useLocale()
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
  const [logged] = useEvoluQuery(latestEetVerificationQuery(logOwnerId)).data
  // Woken as a row newer than `now` lands, for the check of its time below.
  const now = useNow([validTo, logged?.startedAt ?? null])
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const [appSettings] = useEvoluQuery(settingsQuery).data
  const { data: sales } = useEvoluQuery(unconfirmedEetSalesQuery)
  const { data: reversals } = useEvoluQuery(unconfirmedEetReversalsQuery)
  const leftOutGroups = methodGroupsLeftOutOfEet({
    documentPolicies: useCurrentMethodPolicies("document"),
    eetPolicies: useCurrentMethodPolicies("eet"),
  })
  const test = useEetTestMessage("verification")
  const unitInput = useRef<Focusable>(null)
  // After going live the number is the trial's, maybe: focused to check it.
  useEffect(() => {
    if (checkUnit) unitInput.current?.focus()
  }, [checkUnit])

  const everythingLeftOut =
    leftOutGroups.filter(({ reason }) => reason !== "ask").length ===
    methodGroups.length

  const gaps = findEetConfigurationGaps({ validTo, establishmentId, now })
  const stored = {
    eic: settings?.eic ?? null,
    establishmentId,
    certificateId: settings?.certificateId ?? null,
    environment: eet.environment,
  }
  // A row from the future is from before the device's clock was put right.
  const answered =
    logged !== undefined &&
    logged.startedAt <= now.getTime() &&
    isCurrentEetVerification(logged, stored)
      ? logged
      : null
  // The test run on this visit, until the app's own message is answered.
  const tested =
    test.attempt !== null &&
    isCurrentEetVerification(test.attempt, stored) &&
    test.attempt.startedAt >= (answered?.startedAt ?? 0)
      ? test.attempt
      : null
  const verification = tested ?? answered
  const verificationFailure = deriveEetVerificationFailure({
    verification,
    productionFrom: eet.productionFrom,
  })
  const status = deriveEetOverviewStatus({
    enabledAt: settings?.enabledAt ?? null,
    environment: eet.environment,
    certificate: validTo === null ? null : { validTo },
    unconfirmed: [...sales, ...reversals],
    verificationFailure,
    testUnanswered: tested?.outcome === "retry",
    configured: gaps.length === 0,
    documentsOn: documentsAreOn(legalEntity, appSettings),
    everythingLeftOut,
    now,
  })
  const configured = establishmentId !== null && validTo !== null
  const missing = gapsText(gaps, t)
  const leftOut = describeLeftOut(leftOutGroups, t, locale)
  const goLive = () =>
    runToast(async (run) => {
      const result = await run(selectEetEnvironment("production"))
      if (!result.ok) return environmentErrorKeys[result.error.type]
      verify()
      return undefined
    })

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
      <SettingsTileList>
        <EetStatusBlock
          status={status}
          missing={missing}
          leftOut={leftOut}
          startsAt={eet.isBeforeProductionStart ? eet.productionStartsAt : null}
          verified={verification?.outcome === "verified"}
          onFixUnit={() => unitInput.current?.focus()}
          onVerifyAgain={test.run}
          onGoLive={
            eet.isTestCertificate
              ? () => router.push(certificateHref)
              : eet.isProductionAvailable
                ? // The merchant's own certificate in the sandbox they chose:
                  // going live is choosing production again.
                  () => void goLive()
                : null
          }
        />
        <ReportingSwitch
          gaps={gaps}
          missing={missing}
          onEnabled={verify}
          // The status above says the day reporting starts.
          showStart={
            status.type !== "reporting" && status.type !== "unanswered"
          }
        />
        {gaps.length === 0 ? (
          <EetConnectionRow
            verification={verification}
            failed={verificationFailure !== null}
            tested={tested !== null}
            pending={test.pending}
            onTest={test.run}
          />
        ) : null}
        {configured && leftOut !== null && status.type !== "nothingReported" ? (
          <VerticalNavRow
            px={12}
            item={{
              kind: "link",
              href: leftOut.href,
              label: t(
                everythingLeftOut
                  ? "settings.eet.partial.none"
                  : "settings.eet.partial.title"
              ),
              description: leftOut.text,
              icon: <Icon icon={TriangleAlert} color="warning" />,
            }}
          />
        ) : null}
      </SettingsTileList>
      <Section
        title={t("settings.eet.portal.title")}
        action={
          <Button
            variant="link"
            size="xs"
            px={0}
            minH={0}
            label={t("settings.eet.portal.where")}
            onPress={() => router.push("/settings/eet/help")}
          />
        }
      >
        {checkUnit ? (
          <Alert variant="warning" icon={TriangleAlert}>
            <AlertDescription>
              {t("settings.eet.status.checkUnit")}
            </AlertDescription>
          </Alert>
        ) : null}
        <SettingsTileList>
          <VerticalNavRow
            px={12}
            item={{
              kind: "link",
              href: certificateHref,
              label: t("settings.eet.certificateScreen.title"),
              value: <CertificateValue />,
            }}
          />
          <SettingsTile
            title={t("settings.eet.establishment.label")}
            onPress={() => unitInput.current?.focus()}
            trailing={
              <View w={156}>
                <InlineEditField
                  onEditFinished={() => {
                    if (checkUnit) router.setParams({ check: undefined })
                  }}
                  look="row"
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
        </SettingsTileList>
        {establishmentId !== null &&
        !looksLikeDisEstablishmentId(establishmentId) ? (
          <Alert variant="warning" icon={TriangleAlert}>
            <AlertDescription>
              {t("settings.eet.setup.unit.warning")}
            </AlertDescription>
          </Alert>
        ) : null}
      </Section>
      {/* No tip is reported, no sale waits and nothing advanced is needed
          before the number and a certificate. */}
      {configured ? (
        <>
          <EetTipOwnerChoice tipOwner={eet.tipOwner} />
          <VerticalNav
            items={[
              // Without a count: the status above says how many wait
              // (eet/0033).
              {
                kind: "link",
                id: "sales",
                href: "/settings/eet/sales",
                label: t("settings.eet.reports.title"),
                icon: <Icon icon={ListChecks} color="muted-foreground" />,
              },
              {
                kind: "link",
                id: "advanced",
                href: "/settings/eet/advanced",
                label: t("settings.eet.overview.advanced.title"),
                description: t("settings.eet.overview.advanced.description"),
                icon: (
                  <Icon icon={SlidersHorizontal} color="muted-foreground" />
                ),
              },
            ]}
          />
        </>
      ) : null}
    </Screen>
  )
}

type Translate = ReturnType<typeof useTranslation>["t"]

/** What the setup still lacks: "a certificate and the establishment number". */
const gapsText = (
  gaps: ReadonlyArray<EetConfigurationGap>,
  t: Translate
): string => {
  const [first, second] = gaps.map((gap) => t(configurationGapKeys[gap]))
  return second === undefined
    ? (first ?? "")
    : t("settings.eet.gap.pair", { first: first ?? "", second })
}

/**
 * Which payments EET does not get by themselves, `null` when it gets all:
 * what the one reason of every group does, or each group's own, "Bitcoin:
 * never". It leads to the policies of documents when they alone do it.
 */
const describeLeftOut = (
  leftOut: ReturnType<typeof methodGroupsLeftOutOfEet>,
  t: Translate,
  locale: string
): EetLeftOut | null => {
  const [first] = leftOut
  if (first === undefined) return null
  const isEverywhere =
    leftOut.length === methodGroups.length &&
    leftOut.every(({ reason }) => reason === first.reason)
  return {
    text: isEverywhere
      ? t(leftOutEverywhereKeys[first.reason])
      : leftOut
          .map(
            ({ group, reason }) =>
              `${t(methodGroupLabelKeys[group])}: ${t(leftOutReasonKeys[reason]).toLocaleLowerCase(locale)}`
          )
          .join(", "),
    href: leftOut.every(({ reason }) => reason === "noDocument")
      ? "/settings/receipts"
      : "/settings/eet/advanced",
  }
}

/** How long a refused switch shows itself on before it flips back. */
const REFUSED_SWITCH_MS = 400

/**
 * Reporting on or off. While the stored settings leave a gap the switch
 * still takes the press: it shows itself on for a moment, flips back and
 * a toast names what is missing (eet/0034). On at once otherwise, the
 * verification message sent after it without being waited for (eet/0028).
 * Before production opens it says from when sales go out (eet/0018).
 */
function ReportingSwitch({
  gaps,
  missing,
  onEnabled,
  showStart,
}: {
  readonly gaps: ReadonlyArray<EetConfigurationGap>
  /** Already translated: what the gaps lack. */
  readonly missing: string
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
          toast.error(t("settings.eet.enabled.missing", { missing }))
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
    return (
      <ValueText color="accent-text">
        {t("settings.eet.certificate.upload")}
      </ValueText>
    )
  }
  if (eet.isTestCertificate) {
    return (
      <ValueText color="info">{t("settings.eet.certificate.test")}</ValueText>
    )
  }
  const date = formatDate(new Date(validTo), locale)
  return deriveEetCertificateExpiry({ validTo: new Date(validTo), now }) ===
    "expired" ? (
    <ValueText color="destructive">
      {t("settings.eet.certificate.expiredOn", { date })}
    </ValueText>
  ) : (
    <ValueText>{t("settings.eet.certificate.validUntil", { date })}</ValueText>
  )
}

function ValueText({
  children,
  color = "muted-foreground",
}: {
  readonly children: string
  readonly color?: ThemeColor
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
