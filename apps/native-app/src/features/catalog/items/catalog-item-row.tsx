import type { InferRow } from "@evolu/common"
import {
  createOptionalPriceCodec,
  priceErrorKey,
  updateCatalogItemErrorKeys,
} from "@payky/app-shared/catalog-item-form-schema"
import { catalogItemPrice } from "@payky/app-shared/catalog-item-price"
import {
  NO_OPTION,
  requiredTextCodec,
} from "@payky/app-shared/inline-edit-codecs"
import { updateCatalogItem } from "@payky/core/modules/catalog-item/catalog-item-actions"
import type { catalogItemsQuery } from "@payky/core/modules/catalog-item/catalog-item-queries"
import {
  getStaffDisplayName,
  isDiscountPrice,
} from "@payky/core/modules/catalog-item/catalog-item-utils"
import type { FiatCurrency } from "@payky/core/modules/shared/schema"
import type { TaxRateId } from "@payky/core/modules/tax-rate/tax-rate-types"
import Maximize2 from "lucide-react-native/icons/maximize-2"
import type { ReactNode } from "react"
import { useMemo } from "react"
import { Text, View, XStack, YStack } from "tamagui"
import { InlineEditField } from "../../../components/inline-edit-field.tsx"
import { ROW_PICTURE_SIZE } from "../../../components/library-picture.tsx"
import { Badge } from "../../../components/ui/badge.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { Icon } from "../../../components/ui/icon.tsx"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../../components/ui/select.tsx"
import { VerticalNavRow } from "../../../components/vertical-nav.tsx"
import { useInlineChoice } from "../../../hooks/use-inline-choice.ts"
import { useOpenDetail } from "../../../hooks/use-open-detail.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"
import { formatAmountParts, formatMoney } from "../../../lib/format-money.ts"
import { control, fontSize, fontWeight, shape } from "../../../theme/tokens.ts"
import { useCatalogItemOptions } from "../../shared/use-catalog-item-options.ts"

export type EditorItem = InferRow<typeof catalogItemsQuery>

/** The table's columns besides the name, which takes the rest (catalog/0010). */
export const PRICE_COLUMN = 140
export const VAT_COLUMN = 110
const OPEN_COLUMN = control.sm

/**
 * A table row's sides: drawn in from the card's edge, so a row tinted gold
 * (a queued one, one just saved) reads as a rounded row inside the card
 * rather than a band across it, its content where an untinted row's is.
 */
export const tableRowInset = { mx: 8, px: 8, rounded: shape.control } as const

const itemHref = (item: EditorItem) => `/settings/items/${item.id}` as const

/**
 * An amount's currency, after it in a price field, written as the rows write
 * it (`formatMoney`: "Kč", not "CZK", in Czech).
 */
export function CurrencyUnit({
  currency,
}: {
  readonly currency: FiatCurrency
}) {
  const locale = useLocale()
  return (
    <Text
      fontSize={fontSize.sm}
      lineHeight={fontSize.sm}
      color="muted-foreground"
    >
      {formatAmountParts(0, currency, locale).unit}
    </Text>
  )
}

/**
 * An item on a phone or a narrow window (catalog/0010): its picture, its
 * name over its VAT rate, its price, and the chevron to its form; "On the
 * keypad" marks a keypad tile (payment/0041), "Added" an item for a moment
 * after its create row saved it.
 */
export function CatalogItemPhoneRow({
  item,
  picture,
  vatLabel,
  added,
  onKeypad,
}: {
  readonly item: EditorItem
  /** `undefined` while the library is not loaded (catalog/0009). */
  readonly picture: ReactNode
  /** Already translated. */
  readonly vatLabel: string | undefined
  readonly added: boolean
  /** Sold as a keypad tile now: on the keypad and eligible (payment/0041). */
  readonly onKeypad: boolean
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  return (
    <VerticalNavRow
      item={{
        kind: "link",
        id: item.id,
        href: itemHref(item),
        icon: picture,
        ...(added ? { stripeColor: "primary" as const } : {}),
        label: (
          <XStack items="center" gap={8}>
            <YStack flex={1} minW={0} gap={4}>
              <Text
                fontSize={fontSize.sm}
                lineHeight={fontSize.sm}
                fontWeight={fontWeight.semibold}
                numberOfLines={1}
              >
                {getStaffDisplayName(item)}
              </Text>
              {vatLabel === undefined && !added && !onKeypad ? null : (
                <XStack items="center" gap={6}>
                  {vatLabel === undefined ? null : (
                    <Text
                      fontSize={fontSize.xs}
                      lineHeight={fontSize.xs}
                      color="muted-foreground"
                      numberOfLines={1}
                    >
                      {vatLabel}
                    </Text>
                  )}
                  {onKeypad ? (
                    <Badge
                      variant="secondary"
                      label={t("catalog.items.onKeypad")}
                    />
                  ) : null}
                  {added ? <Badge label={t("catalog.editor.added")} /> : null}
                </XStack>
              )}
            </YStack>
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color="muted-foreground"
              numberOfLines={1}
            >
              {catalogItemPrice(item, t, (money) => formatMoney(money, locale))}
            </Text>
          </XStack>
        ),
      }}
    />
  )
}

/**
 * The column header over a wide window's table, which stays as the rows
 * scroll under it: the picture's slot when the library is loaded, Name,
 * Price, VAT and the open button's slot.
 */
export function CatalogTableHeader({
  pictures,
}: {
  readonly pictures: boolean
}) {
  const { t } = useTranslation()
  // Indented as the cells' text is inside their fields.
  const label = (text: string, width?: number) => (
    <Text
      {...(width === undefined ? { flex: 1, minW: 0 } : { w: width })}
      pl={12}
      fontSize={fontSize.xs}
      lineHeight={fontSize.xs}
      fontWeight={fontWeight.semibold}
      color="muted-foreground"
      numberOfLines={1}
    >
      {text}
    </Text>
  )
  return (
    <XStack items="center" gap={8} px={16} py={10}>
      {pictures ? <View w={ROW_PICTURE_SIZE} /> : null}
      {label(t("catalog.editor.column.name"))}
      {label(t("catalog.editor.column.price"), PRICE_COLUMN)}
      {label(t("catalog.editor.column.vat"), VAT_COLUMN)}
      <View w={OPEN_COLUMN} />
    </XStack>
  )
}

/**
 * The VAT select of a table cell and of a create row: the rate's short
 * label in the field ("VAT 12 %"), in a table's VAT column the bare rate
 * (`compact`, "12 %"), the full ones in its list.
 */
export function VatSelect({
  value,
  currentTaxRateId,
  onValueChange,
  label,
  quiet = false,
  compact = false,
  disabled = false,
  onSubmitEditing,
}: {
  readonly value: TaxRateId | typeof NO_OPTION
  /** The rate an item holds, offered even when archived. */
  readonly currentTaxRateId?: TaxRateId | null
  readonly onValueChange: (value: TaxRateId | typeof NO_OPTION) => void
  /** Already translated. */
  readonly label: string
  readonly quiet?: boolean
  /** Under a VAT column's header, which already says what it is. */
  readonly compact?: boolean
  readonly disabled?: boolean
  readonly onSubmitEditing?: () => void
}) {
  const { taxRateOptions } = useCatalogItemOptions(currentTaxRateId)
  return (
    <Select
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      items={Object.fromEntries(
        taxRateOptions.map((option) => [
          option.value,
          compact ? option.rate : option.short,
        ])
      )}
    >
      <SelectTrigger
        fullWidth
        quiet={quiet}
        aria-label={label}
        {...(onSubmitEditing === undefined ? {} : { onSubmitEditing })}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent title={label}>
        <SelectGroup>
          {taxRateOptions.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.title}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

/**
 * An item on a wide window, a table row edited in place (catalog/0010): its
 * picture, then quiet cells for its name, price and VAT rate, plain text
 * until hovered or focused, each saved on its own through `updateCatalogItem`
 * with the item form's messages, and a button opening its whole form over
 * the table, the "expand record" of an inline-edited grid. The price
 * reads as the rows write it at rest ("55,50 Kč") and as typed once
 * focused. A discount keeps its sign (catalog/0002) and has no VAT rate, so
 * its cell reads "—". Just saved, it is tinted and marked "Added" right of
 * its name, its height unchanged.
 */
export function CatalogItemTableRow({
  item,
  picture,
  added,
  onKeypad,
}: {
  readonly item: EditorItem
  readonly picture: ReactNode
  readonly added: boolean
  /** Sold as a keypad tile now: on the keypad and eligible (payment/0041). */
  readonly onKeypad: boolean
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const runToast = useRunToast()
  const openDetail = useOpenDetail()
  const discount = isDiscountPrice(item.unitAmount)
  const priceCodec = useMemo(
    () => createOptionalPriceCodec({ currency: item.currency, discount }),
    [item.currency, discount]
  )
  const name = getStaffDisplayName(item)

  const save = (values: Omit<Parameters<typeof updateCatalogItem>[0], "id">) =>
    runToast(async (run) => {
      const result = await run(updateCatalogItem({ id: item.id, ...values }))
      if (!result.ok) return updateCatalogItemErrorKeys[result.error.type]
    })
  const taxRate = useInlineChoice(item.taxRateId, (next) =>
    save({ taxRateId: next })
  )

  return (
    <XStack
      items="flex-start"
      gap={8}
      {...tableRowInset}
      py={4}
      bg={added ? "accent-soft" : "transparent"}
    >
      {picture === undefined ? null : (
        <View h={control.md} justify="center">
          {picture}
        </View>
      )}
      <XStack flex={1} minW={0} gap={8}>
        <View flex={1} minW={0}>
          <InlineEditField
            look="quiet"
            label={t("catalog.editor.row.name", { name })}
            defaultValue={item.name}
            codec={requiredTextCodec}
            errorKey="catalog.items.form.name.invalid"
            onSave={(next) => save({ name: next })}
          />
        </View>
        {onKeypad ? (
          <View h={control.md} justify="center">
            <Badge variant="secondary" label={t("catalog.items.onKeypad")} />
          </View>
        ) : null}
        {added ? (
          <View h={control.md} justify="center">
            <Badge label={t("catalog.editor.added")} />
          </View>
        ) : null}
      </XStack>
      <View w={PRICE_COLUMN}>
        <InlineEditField
          look="quiet"
          label={t("catalog.editor.row.price", { name })}
          keyboardType="decimal-pad"
          defaultValue={item.unitAmount}
          display={catalogItemPrice(item, t, (money) =>
            formatMoney(money, locale)
          )}
          codec={priceCodec}
          errorKey={priceErrorKey(discount)}
          trailing={<CurrencyUnit currency={item.currency} />}
          onSave={(unitAmount) => save({ unitAmount })}
        />
      </View>
      <View w={VAT_COLUMN} minH={control.md} justify="center">
        {discount ? (
          <Text
            pl={12}
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color="muted-foreground"
          >
            {t("catalog.editor.row.noVat")}
          </Text>
        ) : (
          <VatSelect
            quiet
            compact
            label={t("catalog.editor.row.vatLabel", { name })}
            value={taxRate.value ?? NO_OPTION}
            currentTaxRateId={item.taxRateId}
            disabled={taxRate.saving}
            onValueChange={(value) =>
              void taxRate.choose(value === NO_OPTION ? null : value)
            }
          />
        )}
      </View>
      <View h={control.md} justify="center">
        <Button
          variant="ghost"
          size="icon-sm"
          group
          aria-label={t("catalog.editor.row.open", { name })}
          onPress={() => openDetail(itemHref(item))}
        >
          {/* Muted at rest, in full ink under the pointer, a press or focus. */}
          <View>
            <Icon icon={Maximize2} size={16} color="muted-foreground" />
            <View
              position="absolute"
              t={0}
              l={0}
              opacity="0 group-hover:1 group-press:1 group-focus:1"
            >
              <Icon icon={Maximize2} size={16} color="color" />
            </View>
          </View>
        </Button>
      </View>
    </XStack>
  )
}
