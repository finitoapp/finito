import { saveEetTipOwner } from "@payky/core/modules/eet/eet-actions"
import type { EetTipOwner } from "@payky/core/modules/eet/eet-types"
import Store from "lucide-react-native/icons/store"
import Users from "lucide-react-native/icons/users"
import { OptionToggleGroup } from "../../../components/option-toggle-group.tsx"
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "../../../components/ui/field.tsx"
import { useInlineChoice } from "../../../hooks/use-inline-choice.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"

/**
 * Whose the tips are (eet/0005), which decides what a sale reports: asked in
 * the setup's last step and kept in the overview. Saved the moment it is
 * picked.
 */
export function EetTipOwnerChoice({
  tipOwner,
}: {
  readonly tipOwner: EetTipOwner
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const choice = useInlineChoice(tipOwner, (next) =>
    runToast(async (run) => {
      await run.ok(saveEetTipOwner(next))
    })
  )

  return (
    <Field>
      <FieldLabel>{t("settings.eet.tip.label")}</FieldLabel>
      <OptionToggleGroup<EetTipOwner>
        value={choice.value}
        options={[
          {
            value: "business",
            icon: Store,
            title: t("settings.eet.tip.business.title"),
            description: t("settings.eet.tip.business.description"),
          },
          {
            value: "employees",
            icon: Users,
            title: t("settings.eet.tip.employees.title"),
            description: t("settings.eet.tip.employees.description"),
          },
        ]}
        onChange={(next) => {
          void choice.choose(next)
        }}
      />
      <FieldDescription>{t("settings.eet.tip.note")}</FieldDescription>
    </Field>
  )
}
