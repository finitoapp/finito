import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { useNow } from "@payky/app-shared/use-now"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import {
  disableEet,
  enableEet,
  saveEetEstablishmentId,
} from "@payky/core/modules/eet/eet-actions"
import {
  type EetConfigurationGap,
  type EetEstablishmentId,
  EetEstablishmentIdSchema,
} from "@payky/core/modules/eet/eet-types"
import {
  deriveEetCertificateExpiry,
  deriveEetSetupStep,
  eetPolicyWarnings,
  findEetConfigurationGaps,
} from "@payky/core/modules/eet/eet-utils"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import { documentsAreOn } from "@payky/core/modules/legal-entity/legal-entity-utils"
import type { MethodGroup } from "@payky/core/modules/method-policy/method-policy-types"
import { router, useLocalSearchParams } from "expo-router"
import CircleCheck from "lucide-react-native/icons/circle-check"
import FlaskConical from "lucide-react-native/icons/flask-conical"
import RefreshCw from "lucide-react-native/icons/refresh-cw"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { type ReactNode, useState } from "react"
import { Text, XStack, YStack } from "tamagui"
import { z } from "zod"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { InlineEditField } from "../../../components/inline-edit-field.tsx"
import { Screen } from "../../../components/screen.tsx"
import { Section } from "../../../components/section.tsx"
import { SwitchRow } from "../../../components/switch-row.tsx"
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "../../../components/ui/alert.tsx"
import { Badge } from "../../../components/ui/badge.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import { FieldGroup } from "../../../components/ui/field.tsx"
import { Icon } from "../../../components/ui/icon.tsx"
import { Separator } from "../../../components/ui/separator.tsx"
import { VerticalNav } from "../../../components/vertical-nav.tsx"
import { useEvoluQuery } from "../../../hooks/use-evolu-query.ts"
import { useInlineChoice } from "../../../hooks/use-inline-choice.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize, fontWeight } from "../../../theme/tokens.ts"
import {
  MethodPolicySection,
  useCurrentMethodPolicies,
} from "../../shared/method-policy-section.tsx"
import { eetWarningView } from "../../shared/method-policy-view.ts"
import { useEetSettings } from "../../shared/use-eet-settings.ts"
import { EetLogSection } from "./eet-log-section.tsx"
import {
  EetSetupWizard,
  type EetWizardStep,
  wizardStepOf,
} from "./eet-setup-wizard.tsx"
import { EetTipOwnerChoice } from "./eet-tip-owner-choice.tsx"
import { EetUnconfirmedSales } from "./eet-unconfirmed-sales.tsx"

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

/**
 * Settings → EET: the setup wizard until reporting is on, its overview from
 * then on. The wizard opens where the stored settings leave the merchant
 * (eet/0014); the overview opens it again to replace the certificate or to
 * go live from the sandbox, and `?step=certificate` (the expiry
 * notification's link) opens it at the certificate. Once this visit has
 * shown the overview, switching reporting off keeps it on screen.
 */
export function EetSettingsPage() {
  const eet = useEetSettings()
  const { step } = useLocalSearchParams<{ step?: string }>()
  const validTo = eet.settings?.validTo ?? null
  const now = useNow([validTo])
  const [opened, setOpened] = useState<EetWizardStep | null>(
    step === "certificate" ? "certificate" : null
  )
  const [justEnabled, setJustEnabled] = useState(false)
  const [overviewShown, setOverviewShown] = useState(false)
  const showOverview = eet.isEnabled || overviewShown
  if (eet.isEnabled && !overviewShown) setOverviewShown(true)

  const setupStep = deriveEetSetupStep({
    establishmentId: eet.settings?.establishmentId ?? null,
    certificate:
      validTo === null
        ? null
        : { validTo, isTestCertificate: eet.isTestCertificate },
    now,
  })

  if (!showOverview || opened !== null) {
    return (
      <EetSetupWizard
        key={opened ?? "setup"}
        initialStep={opened ?? wizardStepOf[setupStep]}
        onExit={opened === null ? undefined : () => setOpened(null)}
        onEnabled={() => {
          setOpened(null)
          setJustEnabled(true)
        }}
      />
    )
  }

  return (
    <EetOverview
      justEnabled={justEnabled}
      onReplaceCertificate={() => setOpened("certificate")}
      // A trial's establishment number is the sandbox's, so going live
      // from it starts at the portal; the merchant's own settings resume.
      onGoLive={() =>
        setOpened(eet.isTestCertificate ? "login" : wizardStepOf[setupStep])
      }
    />
  )
}

function EetOverview({
  justEnabled,
  onReplaceCertificate,
  onGoLive,
}: {
  readonly justEnabled: boolean
  readonly onReplaceCertificate: () => void
  readonly onGoLive: () => void
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const eet = useEetSettings()
  const validTo = eet.settings?.validTo ?? null
  const now = useNow([validTo])
  const expiry =
    validTo === null
      ? null
      : deriveEetCertificateExpiry({ validTo: new Date(validTo), now })
  const formattedValidTo =
    validTo === null
      ? null
      : new Intl.DateTimeFormat(locale).format(new Date(validTo))

  const warnings = useEetWarnings()

  return (
    <Screen>
      <FadeHeader title={t("settings.eet.title")} />
      {warnings.documentsOff ? (
        <Alert variant="warning" icon={TriangleAlert}>
          <AlertTitle>{t("settings.eetPolicy.documentsOff.title")}</AlertTitle>
          <AlertDescription>
            {t("settings.eetPolicy.documentsOff.description")}
          </AlertDescription>
          <AlertAction>
            <Button
              size="sm"
              label={t("settings.receipts.off.switchOn")}
              onPress={() => router.push("/settings/receipts")}
            />
          </AlertAction>
        </Alert>
      ) : null}
      {justEnabled && formattedValidTo !== null ? (
        <Alert variant="success" icon={CircleCheck}>
          <AlertTitle>{t("settings.eet.overview.done.title")}</AlertTitle>
          <AlertDescription>
            {t("settings.eet.overview.done.description", {
              date: formattedValidTo,
            })}
          </AlertDescription>
        </Alert>
      ) : null}
      {eet.isSandboxActive ? (
        <Alert variant="info" icon={FlaskConical}>
          <AlertTitle>{t("settings.eet.overview.sandbox.title")}</AlertTitle>
          <AlertDescription>
            {t("settings.eet.overview.sandbox.description")}
          </AlertDescription>
          {/* After a trial the wizard is still ahead, whatever this build
              reports to; with the merchant's own certificate in a build
              without production there is nothing left to set up. */}
          {eet.isProductionAvailable || eet.isTestCertificate ? (
            <AlertAction>
              <Button
                size="sm"
                label={t("settings.eet.overview.sandbox.goLive")}
                onPress={onGoLive}
              />
            </AlertAction>
          ) : null}
        </Alert>
      ) : null}
      {expiry === null || expiry === "valid" || eet.isTestCertificate ? null : (
        <Alert
          variant={expiry === "expired" ? "destructive" : "warning"}
          icon={TriangleAlert}
        >
          <AlertTitle>
            {t(
              expiry === "expired"
                ? "settings.eet.certificate.expired.title"
                : "settings.eet.certificate.expiresSoon.title"
            )}
          </AlertTitle>
          <AlertDescription>
            {t(
              expiry === "expired"
                ? "settings.eet.certificate.expired.description"
                : "settings.eet.certificate.expiresSoon.description"
            )}
          </AlertDescription>
          <AlertAction>
            <Button
              size="sm"
              label={t("settings.eet.overview.replaceCertificate")}
              onPress={onReplaceCertificate}
            />
          </AlertAction>
        </Alert>
      )}
      <ReportingCard
        formattedValidTo={formattedValidTo}
        onReplaceCertificate={onReplaceCertificate}
      />
      <EetPolicy documentNever={warnings.documentNever} />
      <Section
        title={t("settings.eet.tip.title")}
        footnote={t("settings.eet.tip.description")}
      >
        <Card>
          <CardContent>
            <EetTipOwnerChoice tipOwner={eet.tipOwner} />
          </CardContent>
        </Card>
      </Section>
      <EetUnconfirmedSales />
      <EetLogSection />
      <AdvancedRow />
    </Screen>
  )
}

/** Reporting on or off, and what it reports with. */
function ReportingCard({
  formattedValidTo,
  onReplaceCertificate,
}: {
  readonly formattedValidTo: string | null
  readonly onReplaceCertificate: () => void
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const eet = useEetSettings()
  const establishmentId: EetEstablishmentId | null =
    eet.settings?.establishmentId ?? null
  const now = useNow([eet.settings?.validTo ?? null])
  const gaps = findEetConfigurationGaps({
    validTo: eet.settings?.validTo ?? null,
    establishmentId,
    now,
  })
  const cannotEnable = !eet.isEnabled && gaps.length > 0
  const enabled = useInlineChoice(eet.isEnabled, (checked) =>
    runToast(async (run) => {
      if (!checked) {
        await run.ok(disableEet())
        return undefined
      }
      const result = await run(enableEet())
      return result.ok ? undefined : "settings.eet.enabled.incomplete"
    })
  )

  return (
    <Section
      title={t("settings.eet.reporting.title")}
      footnote={t("settings.eet.reporting.description")}
    >
      <Card>
        <CardContent>
          <FieldGroup>
            <SwitchRow
              label={t("settings.eet.enabled.label")}
              description={
                cannotEnable
                  ? t("settings.eet.enabled.missing", {
                      missing: gaps
                        .map((gap) => t(configurationGapKeys[gap]))
                        .join(", "),
                    })
                  : t("settings.eet.enabled.description")
              }
              checked={enabled.value}
              disabled={cannotEnable || enabled.saving}
              onCheckedChange={(checked) => {
                void enabled.choose(checked)
              }}
            />
            <Separator />
            <YStack gap={12}>
              <OverviewRow
                label={t("settings.eet.setup.result.eic")}
                value={eet.settings?.eic ?? null}
                testID="eet-certificate-eic"
              >
                {eet.isTestCertificate ? (
                  <Badge
                    variant="secondary"
                    label={t("settings.eet.certificate.testBadge")}
                    bg="info-10"
                    labelColor="info"
                  />
                ) : null}
              </OverviewRow>
              <OverviewRow
                label={t("settings.eet.overview.certificateValidTo")}
                value={formattedValidTo}
              />
            </YStack>
            <InlineEditField
              label={t("settings.eet.establishment.label")}
              description={t("settings.eet.establishment.description")}
              keyboardType="number-pad"
              defaultValue={establishmentId}
              codec={establishmentIdCodec}
              errorKey="settings.eet.establishment.invalid"
              onSave={(next) =>
                runToast(async (run) => {
                  if (next === null) return undefined
                  await run.ok(saveEetEstablishmentId(next))
                })
              }
            />
            <Button
              variant="outline"
              iconStart={RefreshCw}
              label={t("settings.eet.overview.replaceCertificate")}
              onPress={onReplaceCertificate}
            />
          </FieldGroup>
        </CardContent>
      </Card>
    </Section>
  )
}

/**
 * What the combination with documents leaves idle, warned of rather than
 * refused (eet/0021): reporting while documents are off, and the groups
 * whose payments get no document by themselves.
 */
function useEetWarnings() {
  const eet = useEetSettings()
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const [settings] = useEvoluQuery(settingsQuery).data
  const documentPolicies = useCurrentMethodPolicies("document")
  const eetPolicies = useCurrentMethodPolicies("eet")
  return eetWarningView(
    eetPolicyWarnings({
      eetEnabled: eet.isEnabled,
      documentsOn: documentsAreOn(legalEntity, settings),
      documentPolicies,
      eetPolicies,
    })
  )
}

/**
 * Which payments are reported, per payment-method group (settings/0012); a
 * group whose payments get no document by themselves is disabled, with the
 * way to its document policy.
 */
function EetPolicy({
  documentNever,
}: {
  readonly documentNever: ReadonlySet<MethodGroup>
}) {
  const { t } = useTranslation()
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
    <MethodPolicySection
      title={t("settings.eetPolicy.title")}
      footnote={[t("settings.eetPolicy.footnote")]}
      subject="eet"
      blocked={Object.fromEntries(
        [...documentNever].map((group) => [group, documentNeverHint])
      )}
    />
  )
}

function OverviewRow({
  label,
  value,
  testID,
  children,
}: {
  readonly label: string
  readonly value: string | null
  readonly testID?: string
  readonly children?: ReactNode
}) {
  return (
    <XStack items="center" gap={12}>
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        flex={1}
        color="muted-foreground"
      >
        {label}
      </Text>
      {children}
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        fontWeight={fontWeight.semibold}
        testID={testID}
      >
        {value ?? "–"}
      </Text>
    </XStack>
  )
}

/**
 * The way to what a merchant rarely needs once reporting runs: the
 * environment, the test messages and, in the sandbox, the official test
 * certificates (`EetAdvancedPage`).
 */
function AdvancedRow() {
  const { t } = useTranslation()
  const title = t("settings.eet.overview.advanced.title")
  const description = t("settings.eet.overview.advanced.description")

  return (
    <VerticalNav
      items={[
        {
          kind: "link",
          href: "/settings/eet/advanced",
          accessibilityLabel: `${title}, ${description}`,
          label: (
            <YStack gap={4}>
              <Text
                fontSize={fontSize.sm}
                lineHeight={fontSize.sm}
                fontWeight={fontWeight.medium}
              >
                {title}
              </Text>
              <Text
                fontSize={fontSize.xs}
                lineHeight={fontSize.xs}
                color="muted-foreground"
              >
                {description}
              </Text>
            </YStack>
          ),
        },
      ]}
    />
  )
}
