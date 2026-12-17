import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { saveEetTipOwner } from "@payky/core/modules/eet/eet-actions"
import type { EetTipOwner } from "@payky/core/modules/eet/eet-types"
import Info from "lucide-react-native/icons/info"
import { useState } from "react"
import { Section } from "../../../components/section.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { Tabs, TabsList, TabsTrigger } from "../../../components/ui/tabs.tsx"
import { useInlineChoice } from "../../../hooks/use-inline-choice.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"

const ownerDescriptionKeys = {
  business: "settings.eet.tip.business.description",
  employees: "settings.eet.tip.employees.description",
} satisfies Record<EetTipOwner, TranslationKey>

/**
 * Whose the tips are (eet/0005), which decides what a sale reports: a
 * segmented control on the EET page, saved the moment it is picked. The (i)
 * beside the heading shows what the choice means under it.
 */
export function EetTipOwnerChoice({
  tipOwner,
}: {
  readonly tipOwner: EetTipOwner
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const [explained, setExplained] = useState(false)
  const choice = useInlineChoice(tipOwner, (next) =>
    runToast(async (run) => {
      await run.ok(saveEetTipOwner(next))
    })
  )

  return (
    <Section
      title={t("settings.eet.tip.label")}
      action={
        <Button
          variant="ghost"
          size="icon-xs"
          iconStart={Info}
          aria-label={t("settings.eet.tip.explain")}
          onPress={() => setExplained((shown) => !shown)}
        />
      }
      footnote={
        explained
          ? [
              t(ownerDescriptionKeys[choice.value]),
              t("settings.eet.tip.description"),
              t("settings.eet.tip.note"),
            ]
          : undefined
      }
    >
      <Tabs<EetTipOwner>
        value={choice.value}
        onValueChange={(next) => {
          void choice.choose(next)
        }}
      >
        <TabsList>
          <TabsTrigger value="business" disabled={choice.saving}>
            {t("settings.eet.tip.business.short")}
          </TabsTrigger>
          <TabsTrigger value="employees" disabled={choice.saving}>
            {t("settings.eet.tip.employees.short")}
          </TabsTrigger>
        </TabsList>
      </Tabs>
    </Section>
  )
}
