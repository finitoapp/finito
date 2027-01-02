import { formatDate } from "@payky/app-shared/format-date"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import {
  type EetProductionUnavailableError,
  type EetTestCertificateBlocksProductionError,
  saveEetProductionFrom,
  selectEetEnvironment,
} from "@payky/core/modules/eet/eet-actions"
import { eetSettingsQuery } from "@payky/core/modules/eet/eet-queries"
import type { EetEnvironment } from "@payky/core/modules/eet/eet-types"
import {
  EET_DEFAULT_PRODUCTION_FROM,
  getEetProductionStartsAt,
  methodGroupsLeftOutOfEet,
} from "@payky/core/modules/eet/eet-utils"
import { methodPolicyChangesQuery } from "@payky/core/modules/method-policy/method-policy-queries"
import type { DateString } from "@payky/core/modules/shared/schema"
import { router } from "expo-router"
import ScrollText from "lucide-react-native/icons/scroll-text"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { Text, XStack, YStack } from "tamagui"
import { DateField } from "../../../components/date-time-field"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { Screen } from "../../../components/screen.tsx"
import { Section } from "../../../components/section.tsx"
import { SettingsTileList } from "../../../components/settings-tile.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import { Field } from "../../../components/ui/field.tsx"
import { Icon } from "../../../components/ui/icon.tsx"
import { Tabs, TabsList, TabsTrigger } from "../../../components/ui/tabs.tsx"
import { VerticalNav } from "../../../components/vertical-nav.tsx"
import { useConfirm } from "../../../hooks/use-confirm.ts"
import { usePreloadEvoluQueries } from "../../../hooks/use-evolu-query.ts"
import { useInlineChoice } from "../../../hooks/use-inline-choice.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize } from "../../../theme/tokens.ts"
import {
  MethodPolicySection,
  useCurrentMethodPolicies,
} from "../../shared/method-policy-section.tsx"
import { useEetSettings } from "../../shared/use-eet-settings.ts"
import { EetOfficialTestCertificates } from "./eet-official-test-certificates.tsx"
import { EetTestSale } from "./eet-test-sale.tsx"

/** Why the environment was not switched, for the other ways to go live too. */
export const environmentErrorKeys = {
  EetProductionUnavailableError:
    "settings.eet.environment.productionUnavailable",
  EetTestCertificateBlocksProductionError:
    "settings.eet.environment.testCertificateBlocksProduction",
} satisfies Record<
  (
    | EetProductionUnavailableError
    | EetTestCertificateBlocksProductionError
  )["type"],
  TranslationKey
>

/**
 * `/settings/eet/advanced`: what a merchant rarely needs once reporting
 * runs, a screen of its own behind a row of the EET page (eet/0034): which
 * payments are reported, where sales go, with the sandbox's tools under it,
 * the day reporting to production starts while it is still ahead (eet/0018),
 * and the log.
 */
export function EetAdvancedPage() {
  const { t } = useTranslation()
  usePreloadEvoluQueries([
    eetSettingsQuery,
    methodPolicyChangesQuery("eet"),
    methodPolicyChangesQuery("document"),
  ])
  const eet = useEetSettings()

  return (
    <Screen>
      <FadeHeader title={t("settings.eet.overview.advanced.title")} />
      <EetPolicy />
      <EnvironmentChoice
        environment={eet.environment}
        isProductionAvailable={eet.isProductionAvailable}
        isTestCertificate={eet.isTestCertificate}
      />
      {eet.isProductionPending ? (
        <ProductionFromSection productionFrom={eet.productionFrom} />
      ) : null}
      <VerticalNav
        title={t("settings.eet.log.section")}
        items={[
          // No count beside it, which would read the log here. Its screen
          // holds its sync switch (eet/0017).
          {
            kind: "link",
            href: "/settings/eet/log",
            label: t("settings.eet.log.title"),
            description: t("settings.eet.log.description"),
            icon: <Icon icon={ScrollText} color="muted-foreground" />,
          },
        ]}
      />
    </Screen>
  )
}

/**
 * Production or the sandbox as a segmented control on the page, what the
 * chosen one means under it, and in the sandbox its tools: an official test
 * certificate and a test sale. Switching to the sandbox asks first
 * (eet/0004); a refusal says why.
 */
function EnvironmentChoice({
  environment,
  isProductionAvailable,
  isTestCertificate,
}: {
  readonly environment: EetEnvironment
  readonly isProductionAvailable: boolean
  readonly isTestCertificate: boolean
}) {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const runToast = useRunToast()
  // A choice saves silently; a refusal still says why.
  const choice = useInlineChoice(environment, async (next) => {
    if (next === "playground") {
      const confirmed = await confirm({
        title: t("settings.eet.environment.sandboxConfirm.title"),
        description: t("settings.eet.environment.sandboxConfirm.description"),
        confirmLabel: t("settings.eet.environment.sandboxConfirm.confirm"),
        cancelLabel: t("settings.eet.environment.sandboxConfirm.cancel"),
      })
      if (!confirmed) return false
    }
    return runToast(async (run) => {
      const result = await run(selectEetEnvironment(next))
      return result.ok ? undefined : environmentErrorKeys[result.error.type]
    })
  })

  const description =
    choice.value === "playground"
      ? t("settings.eet.environment.playground.description")
      : !isProductionAvailable
        ? t("settings.eet.environment.productionUnavailable")
        : isTestCertificate
          ? t("settings.eet.environment.testCertificateBlocksProduction")
          : t("settings.eet.environment.production.description")

  return (
    <YStack gap={12}>
      <Section
        title={t("settings.eet.environment.heading")}
        footnote={description}
      >
        <Tabs<EetEnvironment>
          value={choice.value}
          onValueChange={(next) => {
            void choice.choose(next)
          }}
        >
          <TabsList>
            <TabsTrigger value="production" disabled={choice.saving}>
              {t("settings.eet.environment.production.title")}
            </TabsTrigger>
            <TabsTrigger value="playground" disabled={choice.saving}>
              {t("settings.eet.environment.playground.title")}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </Section>
      {environment === "playground" ? (
        <SettingsTileList>
          <EetOfficialTestCertificates />
          <EetTestSale />
        </SettingsTileList>
      ) : null}
    </YStack>
  )
}

/**
 * The day reporting to production starts (eet/0018). Empty, it is the day
 * EET 2.0 opens; an earlier day is for EET opening sooner.
 */
function ProductionFromSection({
  productionFrom,
}: {
  readonly productionFrom: DateString | null
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const runToast = useRunToast()
  const choice = useInlineChoice(productionFrom, (next) =>
    runToast(async (run) => {
      await run.ok(saveEetProductionFrom(next))
    })
  )

  return (
    <Section
      title={t("settings.eet.productionFrom.title")}
      footnote={t("settings.eet.productionFrom.description", {
        date: formatDate(
          new Date(getEetProductionStartsAt(EET_DEFAULT_PRODUCTION_FROM)),
          locale
        ),
      })}
    >
      <Card>
        <CardContent>
          <Field>
            <DateField
              value={choice.value ?? EET_DEFAULT_PRODUCTION_FROM}
              label={t("settings.eet.productionFrom.label")}
              {...(choice.value === null
                ? {}
                : { clearLabel: t("settings.eet.productionFrom.reset") })}
              onChange={(next) => {
                void choice.choose(next)
              }}
            />
          </Field>
        </CardContent>
      </Card>
    </Section>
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
  const leftOut = methodGroupsLeftOutOfEet({
    documentPolicies: useCurrentMethodPolicies("document"),
    eetPolicies: useCurrentMethodPolicies("eet"),
  })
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
      footnote={t("settings.eetPolicy.footnote")}
      subject="eet"
      blocked={Object.fromEntries(
        leftOut
          .filter(({ reason }) => reason === "noDocument")
          .map(({ group }) => [group, documentNeverHint])
      )}
    />
  )
}
