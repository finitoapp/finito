import { sqliteTrue } from "@evolu/common"
import {
  createUnitQuantityCodec,
  type ItemSaleInput,
} from "@payky/app-shared/catalog-item-form-schema"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { optionalIdCodec } from "@payky/app-shared/inline-edit-codecs"
import { unitOptions } from "@payky/app-shared/unit-labels"
import type { CatalogItemRow } from "@payky/core/modules/catalog-item/catalog-item"
import type { NonEmptyString255 } from "@payky/core/modules/shared/schema"
import { useId, useMemo } from "react"
import { z } from "zod"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field.tsx"
import { Input } from "@/components/ui/input.tsx"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.tsx"
import { Switch } from "@/components/ui/switch.tsx"
import { InlineEditField } from "@/features/shared/forms/inline-edit-field.tsx"
import { InlineEditSelect } from "@/features/shared/forms/inline-edit-select.tsx"
import { InlineEditSwitch } from "@/features/shared/forms/inline-edit-switch.tsx"
import { useTranslation } from "@/hooks/use-translation.ts"

const unitCodec = optionalIdCodec<NonEmptyString255>()

const saleSwitches = [
  {
    field: "customPrice",
    label: "catalog.items.form.customPrice.label",
    description: "catalog.items.form.customPrice.description",
  },
  {
    field: "customUnitQuantity",
    label: "catalog.items.form.customUnitQuantity.label",
    description: "catalog.items.form.customUnitQuantity.description",
  },
  {
    field: "customName",
    label: "catalog.items.form.customName.label",
    description: "catalog.items.form.customName.description",
  },
] as const

export function NewItemSaleFields({
  sale,
  quantityError,
  disabled,
  onChange,
}: {
  readonly sale: ItemSaleInput
  readonly quantityError: TranslationKey | undefined
  readonly disabled: boolean
  readonly onChange: (sale: ItemSaleInput) => void
}) {
  const { t } = useTranslation()
  const id = useId()
  const options = unitOptions(sale.unit, t)

  return (
    <>
      <Field>
        <FieldLabel htmlFor={`${id}-unit`}>
          {t("catalog.items.form.unit.label")}
        </FieldLabel>
        <Select<string>
          items={Object.fromEntries(
            options.map((option) => [option.value, option.label])
          )}
          value={z.encode(unitCodec, sale.unit)}
          onValueChange={(next) => {
            if (next === null) return
            onChange({ ...sale, unit: z.decode(unitCodec, next) })
          }}
        >
          <SelectTrigger id={`${id}-unit`} disabled={disabled}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        <FieldDescription>
          {t("catalog.items.form.unit.description")}
        </FieldDescription>
      </Field>

      <Field data-invalid={quantityError !== undefined}>
        <FieldLabel htmlFor={`${id}-quantity`}>
          {t("catalog.items.form.unitQuantity.label")}
        </FieldLabel>
        <Input
          id={`${id}-quantity`}
          value={sale.unitQuantity}
          disabled={disabled}
          aria-invalid={quantityError !== undefined}
          autoComplete="off"
          inputMode="decimal"
          onChange={(event) =>
            onChange({ ...sale, unitQuantity: event.currentTarget.value })
          }
        />
        <FieldDescription>
          {t("catalog.items.form.unitQuantity.description")}
        </FieldDescription>
        <FieldError>{quantityError ? t(quantityError) : null}</FieldError>
      </Field>

      {saleSwitches.map(({ field, label, description }) => (
        <Field key={field} orientation="horizontal">
          <Switch
            id={`${id}-${field}`}
            checked={sale[field]}
            disabled={disabled}
            onCheckedChange={(checked) =>
              onChange({ ...sale, [field]: checked })
            }
          />
          <FieldContent>
            <FieldLabel htmlFor={`${id}-${field}`}>{t(label)}</FieldLabel>
            <FieldDescription>{t(description)}</FieldDescription>
          </FieldContent>
        </Field>
      ))}
    </>
  )
}

export function EditItemSaleFields({
  item,
  onSave,
}: {
  readonly item: CatalogItemRow
  readonly onSave: (
    values: Partial<
      Pick<
        CatalogItemRow,
        | "unit"
        | "unitQuantity"
        | "customPrice"
        | "customUnitQuantity"
        | "customName"
      >
    >
  ) => Promise<TranslationKey | undefined>
}) {
  const { t } = useTranslation()
  const quantityCodec = useMemo(
    () => createUnitQuantityCodec(item.unit),
    [item.unit]
  )

  return (
    <>
      <InlineEditSelect
        label={t("catalog.items.form.unit.label")}
        description={t("catalog.items.form.unit.description")}
        defaultValue={item.unit}
        codec={unitCodec}
        options={unitOptions(item.unit, t)}
        onSave={(unit) => onSave({ unit, unitQuantity: item.unitQuantity })}
      />

      <InlineEditField
        label={t("catalog.items.form.unitQuantity.label")}
        description={t("catalog.items.form.unitQuantity.description")}
        inputMode="decimal"
        defaultValue={item.unitQuantity}
        codec={quantityCodec}
        errorKey="catalog.items.form.unitQuantity.invalid"
        onSave={(unitQuantity) => onSave({ unit: item.unit, unitQuantity })}
      />

      {saleSwitches.map(({ field, label, description }) => (
        <InlineEditSwitch
          key={field}
          label={t(label)}
          description={t(description)}
          defaultValue={item[field] === sqliteTrue}
          onSave={(checked) => onSave({ [field]: checked ? sqliteTrue : null })}
        />
      ))}
    </>
  )
}
