import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { setFeatureEnabled } from "@payky/core/modules/app-settings/app-settings-actions"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import type { FeatureToggle } from "@payky/core/modules/app-settings/app-settings-types"
import { isFeatureEnabled } from "@payky/core/modules/app-settings/app-settings-utils"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { Screen } from "../../../components/screen.tsx"
import { SettingsTileList } from "../../../components/settings-tile.tsx"
import { SwitchRow } from "../../../components/switch-row.tsx"
import { useEvoluQuery } from "../../../hooks/use-evolu-query.ts"
import { useInlineChoice } from "../../../hooks/use-inline-choice.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"

const featureToggleFaces = {
  websiteEnabled: {
    titleKey: "settings.features.website",
    descriptionKey: "settings.features.websiteDescription",
  },
  openingHoursEnabled: {
    titleKey: "settings.features.openingHours",
    descriptionKey: "settings.features.openingHoursDescription",
  },
  offerEnabled: {
    titleKey: "settings.features.offers",
    descriptionKey: "settings.features.offersDescription",
  },
  receiptPrinterEnabled: {
    titleKey: "settings.features.receiptPrinter",
    descriptionKey: "settings.features.receiptPrinterDescription",
  },
  reservationEnabled: {
    titleKey: "settings.features.reservations",
    descriptionKey: "settings.features.reservationsDescription",
  },
  taxDocumentsEnabled: {
    titleKey: "settings.features.taxDocuments",
    descriptionKey: "settings.features.taxDocumentsDescription",
  },
} as const satisfies Record<
  FeatureToggle,
  {
    readonly titleKey: TranslationKey
    readonly descriptionKey: TranslationKey
  }
>

const featureToggles = Object.keys(
  featureToggleFaces
) as ReadonlyArray<FeatureToggle>

/**
 * Settings → About → For developers → the account's feature switches
 * (settings/0009), Finito only: a switch row per feature in one list, written the moment
 * it is touched, as the tips switch is. A demo account has no way here
 * (`AboutPage`), as it has none of these features.
 */
export function FeatureTogglesPage() {
  const { t } = useTranslation()
  const [settings] = useEvoluQuery(settingsQuery).data

  return (
    <Screen>
      <FadeHeader title={t("settings.features.title")} />
      <SettingsTileList>
        {featureToggles.map((feature) => (
          <FeatureToggleRow
            key={feature}
            feature={feature}
            enabled={isFeatureEnabled(settings, feature)}
          />
        ))}
      </SettingsTileList>
    </Screen>
  )
}

function FeatureToggleRow({
  feature,
  enabled,
}: {
  readonly feature: FeatureToggle
  readonly enabled: boolean
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const { titleKey, descriptionKey } = featureToggleFaces[feature]
  const choice = useInlineChoice(enabled, (next) =>
    runToast(async (run) => {
      await run.ok(setFeatureEnabled(feature, next))
    })
  )

  return (
    <SwitchRow
      label={t(titleKey)}
      description={t(descriptionKey)}
      checked={choice.value}
      disabled={choice.saving}
      onCheckedChange={(next) => void choice.choose(next)}
    />
  )
}
