import { formatDate } from "@payky/app-shared/format-date"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import {
  type EetProductionUnavailableError,
  type EetTestCertificateBlocksProductionError,
  saveEetProductionFrom,
  selectEetEnvironment,
} from "@payky/core/modules/eet/eet-actions"
import type { EetEnvironment } from "@payky/core/modules/eet/eet-types"
import {
  EET_DEFAULT_PRODUCTION_FROM,
  getEetProductionStartsAt,
} from "@payky/core/modules/eet/eet-utils"
import type { DateString } from "@payky/core/modules/shared/schema"
import FlaskConical from "lucide-react-native/icons/flask-conical"
import Landmark from "lucide-react-native/icons/landmark"
import { DateField } from "../../../components/date-time-field"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { OptionToggleGroup } from "../../../components/option-toggle-group.tsx"
import { Screen } from "../../../components/screen.tsx"
import { Section } from "../../../components/section.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import { Field } from "../../../components/ui/field.tsx"
import { useConfirm } from "../../../hooks/use-confirm.ts"
import { useInlineChoice } from "../../../hooks/use-inline-choice.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"
import { useEetSettings } from "../../shared/use-eet-settings.ts"
import { EetOfficialTestCertificates } from "./eet-official-test-certificates.tsx"
import { EetTestSection } from "./eet-test-section.tsx"

const environmentErrorKeys = {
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
 * runs, a screen of its own behind a row of the EET overview: the
 * environment, the day reporting to production starts (eet/0018), the test
 * messages and, in the sandbox, the official test certificates.
 */
export function EetAdvancedPage() {
  const { t } = useTranslation()
  const eet = useEetSettings()

  return (
    <Screen>
      <FadeHeader title={t("settings.eet.overview.advanced.title")} />
      <Section
        title={t("settings.eet.environment.title")}
        footnote={t("settings.eet.environment.description")}
      >
        <Card>
          <CardContent>
            <EnvironmentChoice
              environment={eet.environment}
              isProductionAvailable={eet.isProductionAvailable}
              isTestCertificate={eet.isTestCertificate}
            />
          </CardContent>
        </Card>
      </Section>
      <ProductionFromSection productionFrom={eet.productionFrom} />
      {eet.environment === "playground" ? (
        <EetOfficialTestCertificates />
      ) : null}
      <EetTestSection environment={eet.environment} gaps={[]} />
    </Screen>
  )
}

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

  const productionDescription = !isProductionAvailable
    ? t("settings.eet.environment.productionUnavailable")
    : isTestCertificate
      ? t("settings.eet.environment.testCertificateBlocksProduction")
      : t("settings.eet.environment.production.description")

  return (
    <Field>
      <OptionToggleGroup<EetEnvironment>
        value={choice.value}
        options={[
          {
            value: "production",
            icon: Landmark,
            title: t("settings.eet.environment.production.title"),
            description: productionDescription,
          },
          {
            value: "playground",
            icon: FlaskConical,
            title: t("settings.eet.environment.playground.title"),
            description: t("settings.eet.environment.playground.description"),
          },
        ]}
        onChange={(next) => {
          void choice.choose(next)
        }}
      />
    </Field>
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
