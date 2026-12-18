import {
  type BusinessActivityChoice,
  businessActivityChoiceKey,
  businessActivityChoiceLabel,
  businessActivityOptions,
  defaultBusinessActivityName,
} from "@payky/app-shared/business-activity-choice"
import { businessActivitiesQuery } from "@payky/core/modules/business-activity/business-activity-queries"
import type { BusinessActivityId } from "@payky/core/modules/business-activity/business-activity-types"
import { defaultBusinessActivityId } from "@payky/core/modules/business-activity/business-activity-utils"
import Pencil from "lucide-react-native/icons/pencil"
import { useState } from "react"
import { Text } from "tamagui"
import { Button } from "../../../components/ui/button.tsx"
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  ComboboxValue,
} from "../../../components/ui/combobox.tsx"
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "../../../components/ui/field.tsx"
import { useEvoluQuery } from "../../../hooks/use-evolu-query.ts"
import { useFeatureEnabled } from "../../../hooks/use-feature-enabled.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize } from "../../../theme/tokens.ts"
import { BusinessActivityEditDialog } from "./business-activity-edit-dialog.tsx"

interface FieldProps {
  readonly value: BusinessActivityChoice
  readonly onValueChange: (value: BusinessActivityChoice) => void
  readonly disabled?: boolean
}

/**
 * An item's business activity (catalog/0017), Finito only and only while
 * the account switches the feature on (settings/0009): a combobox built as
 * `CategoryCombobox` is, the default first and marked as such, then the
 * others, and a row adding a typed name, which the caller turns into a
 * business activity when it saves (`resolveBusinessActivityChoice`). A
 * pencil on each row opens `BusinessActivityEditDialog`, there being no
 * screen of business activities.
 */
export function BusinessActivityField(props: FieldProps) {
  return useFeatureEnabled("businessActivitiesEnabled") ? (
    <BusinessActivityCombobox {...props} />
  ) : null
}

function BusinessActivityCombobox({
  value,
  onValueChange,
  disabled = false,
}: FieldProps) {
  const { t } = useTranslation()
  const { data: activities } = useEvoluQuery(businessActivitiesQuery)
  const label = t("catalog.items.form.businessActivity.label")
  const defaultName = defaultBusinessActivityName(
    activities,
    t("catalog.items.form.businessActivity.defaultName")
  )
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  // The business activity opened to rename or delete.
  const [edited, setEdited] = useState<{
    readonly id: BusinessActivityId
    readonly name: string
  } | null>(null)
  const options = businessActivityOptions({
    activities,
    query,
    selected: value,
    defaultName,
    addLabel: (name) => t("catalog.items.form.businessActivity.add", { name }),
  })
  const selectedKey = businessActivityChoiceKey(value)

  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <Combobox
        value={selectedKey}
        items={{
          [selectedKey]: businessActivityChoiceLabel({
            choice: value,
            activities,
            defaultName,
          }),
        }}
        inputValue={query}
        onInputValueChange={setQuery}
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          // Each opening starts from the whole list.
          setQuery("")
        }}
        onValueChange={(key) => {
          const option = options.find((candidate) => candidate.key === key)
          if (option !== undefined && key !== selectedKey)
            onValueChange(option.choice)
        }}
        disabled={disabled}
      >
        <ComboboxTrigger aria-label={label}>
          <ComboboxValue />
        </ComboboxTrigger>
        <ComboboxContent title={label}>
          <ComboboxInput
            placeholder={t("catalog.items.form.businessActivity.search")}
          />
          <ComboboxList>
            {options.map((option) => {
              const { choice } = option
              const id =
                choice.kind === "default"
                  ? defaultBusinessActivityId
                  : choice.kind === "existing"
                    ? choice.id
                    : undefined
              return (
                <ComboboxItem
                  key={option.key}
                  value={option.key}
                  trailing={
                    id === undefined ? undefined : (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        iconStart={Pencil}
                        aria-label={t(
                          "catalog.items.form.businessActivity.edit.aria",
                          { name: option.label }
                        )}
                        onPress={() => {
                          setOpen(false)
                          setEdited({ id, name: option.label })
                        }}
                      />
                    )
                  }
                >
                  {option.isDefault ? (
                    <Text fontSize={fontSize.sm} lineHeight={fontSize.sm}>
                      {option.label}
                      <Text color="muted-foreground">
                        {` · ${t("catalog.items.form.businessActivity.default")}`}
                      </Text>
                    </Text>
                  ) : (
                    option.label
                  )}
                </ComboboxItem>
              )
            })}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <FieldDescription>
        {t("catalog.items.form.businessActivity.help")}
      </FieldDescription>
      <BusinessActivityEditDialog
        activity={edited}
        defaultName={defaultName}
        onClose={() => setEdited(null)}
      />
    </Field>
  )
}
