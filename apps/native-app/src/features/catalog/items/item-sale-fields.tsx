import { sqliteTrue } from "@evolu/common"
import {
  createUnitQuantityCodec,
  type ItemSaleInput,
} from "@payky/app-shared/catalog-item-form-schema"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { optionalIdCodec } from "@payky/app-shared/inline-edit-codecs"
import { quantityText } from "@payky/app-shared/quantity-entry"
import { unitOptions } from "@payky/app-shared/unit-labels"
import type { CatalogItemRow } from "@payky/core/modules/catalog-item/catalog-item"
import type { NonEmptyString255 } from "@payky/core/modules/shared/schema"
import { useMemo } from "react"
import { Text } from "tamagui"
import { z } from "zod"
import { InlineEditField } from "../../../components/inline-edit-field.tsx"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "../../../components/ui/field.tsx"
import { Input } from "../../../components/ui/input.tsx"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../../components/ui/select.tsx"
import { Switch } from "../../../components/ui/switch.tsx"
import { useInlineChoice } from "../../../hooks/use-inline-choice.ts"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize } from "../../../theme/tokens.ts"
import { ItemFormRow } from "./item-form-layout.tsx"

const unitCodec = optionalIdCodec<NonEmptyString255>()

type SaleSwitch = "customPrice" | "customUnitQuantity" | "customName"

const switchCopy = {
  customPrice: {
    label: "catalog.items.form.customPrice.label",
    description: "catalog.items.form.customPrice.description",
  },
  customUnitQuantity: {
    label: "catalog.items.form.customUnitQuantity.label",
    description: "catalog.items.form.customUnitQuantity.description",
  },
  customName: {
    label: "catalog.items.form.customName.label",
    description: "catalog.items.form.customName.description",
  },
} satisfies Record<
  SaleSwitch,
  { readonly label: TranslationKey; readonly description: TranslationKey }
>

function UnitField({
  unit,
  onChange,
}: {
  readonly unit: NonEmptyString255 | null
  readonly onChange: (unit: NonEmptyString255 | null) => void
}) {
  const { t } = useTranslation()
  const options = unitOptions(unit, t)
  const label = t("catalog.items.form.unit.label")

  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <Select
        value={z.encode(unitCodec, unit)}
        onValueChange={(next) => onChange(z.decode(unitCodec, next))}
        items={Object.fromEntries(
          options.map((option) => [option.value, option.label])
        )}
      >
        <SelectTrigger fullWidth aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent title={label}>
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
  )
}

function SaleSwitchField({
  field,
  checked,
  disabled,
  onCheckedChange,
}: {
  readonly field: SaleSwitch
  readonly checked: boolean
  readonly disabled: boolean
  readonly onCheckedChange: (checked: boolean) => void
}) {
  const { t } = useTranslation()
  const { label, description } = switchCopy[field]

  return (
    <Field orientation="horizontal">
      <Switch
        aria-label={t(label)}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
      />
      <FieldContent>
        <FieldLabel>{t(label)}</FieldLabel>
        <FieldDescription>{t(description)}</FieldDescription>
      </FieldContent>
    </Field>
  )
}

/**
 * On a keypad tile's form (payment/0041), Finito only: that the item is a
 * tile, or, once its sale no longer fits one (a fixed price, Custom
 * quantity or name, a unit, another currency), that it leaves the keypad. It
 * stays marked, so undoing the change puts it back in its place.
 */
export function KeypadTileNote({ eligible }: { readonly eligible: boolean }) {
  const { t } = useTranslation()
  return (
    <Text
      fontSize={fontSize.xs}
      lineHeight={fontSize.xs}
      color={eligible ? "muted-foreground" : "destructive"}
    >
      {t(
        eligible
          ? "catalog.items.form.keypadTile.note"
          : "catalog.items.form.keypadTile.leaves"
      )}
    </Text>
  )
}

export function NewItemSaleFields({
  sale,
  quantityError,
  disabled,
  onChange,
}: {
  readonly sale: ItemSaleInput
  readonly quantityError: string | undefined
  readonly disabled: boolean
  readonly onChange: (sale: ItemSaleInput) => void
}) {
  const { t } = useTranslation()

  return (
    <>
      <ItemFormRow>
        <UnitField
          unit={sale.unit}
          onChange={(unit) => onChange({ ...sale, unit })}
        />
        <Field>
          <FieldLabel>{t("catalog.items.form.unitQuantity.label")}</FieldLabel>
          <Input
            keyboardType="decimal-pad"
            invalid={quantityError !== undefined}
            disabled={disabled}
            value={sale.unitQuantity}
            onChangeText={(unitQuantity) => onChange({ ...sale, unitQuantity })}
          />
          <FieldDescription>
            {t("catalog.items.form.unitQuantity.description")}
          </FieldDescription>
          <FieldError>{quantityError}</FieldError>
        </Field>
      </ItemFormRow>
      <SaleSwitchField
        field="customPrice"
        checked={sale.customPrice}
        disabled={disabled}
        onCheckedChange={(customPrice) => onChange({ ...sale, customPrice })}
      />
      <SaleSwitchField
        field="customUnitQuantity"
        checked={sale.customUnitQuantity}
        disabled={disabled}
        onCheckedChange={(customUnitQuantity) =>
          onChange({ ...sale, customUnitQuantity })
        }
      />
      <SaleSwitchField
        field="customName"
        checked={sale.customName}
        disabled={disabled}
        onCheckedChange={(customName) => onChange({ ...sale, customName })}
      />
    </>
  )
}

type ItemSaleColumns = Pick<
  CatalogItemRow,
  "unit" | "unitQuantity" | SaleSwitch
>

export function EditItemSaleFields({
  item,
  onSave,
}: {
  readonly item: CatalogItemRow
  readonly onSave: (values: Partial<ItemSaleColumns>) => Promise<boolean>
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const quantityCodec = useMemo(
    () => createUnitQuantityCodec(item.unit),
    [item.unit]
  )
  const unit = useInlineChoice(item.unit, (next) =>
    onSave({ unit: next, unitQuantity: item.unitQuantity })
  )

  return (
    <>
      <ItemFormRow>
        <UnitField
          unit={unit.value}
          onChange={(next) => void unit.choose(next)}
        />
        <InlineEditField
          label={t("catalog.items.form.unitQuantity.label")}
          description={t("catalog.items.form.unitQuantity.description")}
          keyboardType="decimal-pad"
          defaultValue={item.unitQuantity}
          display={
            item.unitQuantity === null
              ? undefined
              : quantityText(item.unitQuantity, locale)
          }
          codec={quantityCodec}
          errorKey="catalog.items.form.unitQuantity.invalid"
          onSave={(unitQuantity) => onSave({ unit: item.unit, unitQuantity })}
        />
      </ItemFormRow>
      <EditSaleSwitch item={item} field="customPrice" onSave={onSave} />
      <EditSaleSwitch item={item} field="customUnitQuantity" onSave={onSave} />
      <EditSaleSwitch item={item} field="customName" onSave={onSave} />
    </>
  )
}

function EditSaleSwitch({
  item,
  field,
  onSave,
}: {
  readonly item: CatalogItemRow
  readonly field: SaleSwitch
  readonly onSave: (values: Partial<ItemSaleColumns>) => Promise<boolean>
}) {
  const choice = useInlineChoice(item[field] === sqliteTrue, (checked) =>
    onSave({ [field]: checked ? sqliteTrue : null })
  )
  return (
    <SaleSwitchField
      field={field}
      checked={choice.value}
      disabled={choice.saving}
      onCheckedChange={(checked) => void choice.choose(checked)}
    />
  )
}
