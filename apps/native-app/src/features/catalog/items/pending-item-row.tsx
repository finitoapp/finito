import type { CatalogItemFormErrors } from "@payky/app-shared/catalog-item-form-schema"
import type { NO_OPTION } from "@payky/app-shared/inline-edit-codecs"
import type { FiatCurrency } from "@payky/core/modules/shared/schema"
import type { TaxRateId } from "@payky/core/modules/tax-rate/tax-rate-types"
import X from "lucide-react-native/icons/x"
import { type ReactNode, useEffect, useRef, useState } from "react"
import { Text, View, XStack, YStack } from "tamagui"
import { Badge } from "../../../components/ui/badge.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { FieldError } from "../../../components/ui/field.tsx"
import { Input } from "../../../components/ui/input.tsx"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { control, fontSize, fontWeight } from "../../../theme/tokens.ts"
import type { NewItemSubmit } from "./catalog-editor.ts"
import {
  CurrencyUnit,
  PRICE_COLUMN,
  tableRowInset,
  VAT_COLUMN,
  VatSelect,
} from "./catalog-item-row.tsx"
import type { PendingItem } from "./pending-items.ts"

type Focusable = { readonly focus: () => void } | null

/**
 * A library product queued in its section, above the create row, waiting
 * for its price (catalog/0011), a rounded row tinted gold inside the card:
 * its picture and name marked "Waiting for a price", a price field in the
 * account's currency, the VAT rate the
 * library gave it (or the account's default) and × to drop it. Enter on the
 * price or the VAT rate saves it once it reads as the create row's would
 * (`judge`, `newItemSubmit`); Escape on the price drops it. The price and
 * rate live in the editor's queue, so the editor can walk on to the next
 * price missing and strip a hardware scan typed into one; a refusal is
 * named under the row, which keeps what was typed.
 *
 * `onFocusChange` says when the price takes or loses the cursor; a row
 * unmounted with it says nothing, for it moved to another section, its new
 * category just made, and mounted there it takes the cursor back when
 * `focusOnMount` says the editor still means it to have it.
 */
export function PendingItemRow({
  item,
  table,
  picture,
  currency,
  hint,
  inputRef,
  focusOnMount,
  onFocusChange,
  judge,
  scanEnter,
  onChange,
  onDrop,
  onSave,
}: {
  readonly item: PendingItem
  readonly table: boolean
  /** `undefined` while the library is not loaded (catalog/0009). */
  readonly picture: ReactNode
  readonly currency: FiatCurrency
  /** Already translated: the keys, under the last queued row of a section. */
  readonly hint?: string
  readonly inputRef: (element: Focusable) => void
  readonly focusOnMount: () => boolean
  readonly onFocusChange: (focused: boolean) => void
  readonly judge: (row: {
    readonly name: string
    readonly price: string
    readonly taxRateId: TaxRateId | typeof NO_OPTION
  }) => NewItemSubmit
  /** Whether this Enter closed a hardware scan, which only acts. */
  readonly scanEnter: () => boolean
  readonly onChange: (
    patch: Partial<Pick<PendingItem, "price" | "taxRateId">>
  ) => void
  readonly onDrop: () => void
  readonly onSave: (
    values: Extract<NewItemSubmit, { kind: "save" }>["values"]
  ) => void
}) {
  const { t } = useTranslation()
  const [errors, setErrors] = useState<CatalogItemFormErrors>({})
  const priceInput = useRef<Focusable>(null)
  const mounted = useRef(true)
  // biome-ignore lint/correctness/useExhaustiveDependencies: on mount only
  useEffect(() => {
    mounted.current = true
    if (focusOnMount()) priceInput.current?.focus()
    return () => {
      mounted.current = false
    }
  }, [])

  const save = () => {
    if (scanEnter()) return
    const submit = judge(item)
    if (submit.kind === "save") onSave(submit.values)
    else if (submit.kind === "invalid") setErrors(submit.errors)
  }

  const name = (
    <XStack items="center" gap={8} flex={1} minW={0}>
      <Text
        shrink={1}
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        fontWeight={fontWeight.semibold}
        numberOfLines={1}
      >
        {item.name}
      </Text>
      <Badge
        variant="outline"
        // On the name's line, not the top of its box.
        self="center"
        labelColor="accent-text"
        label={t("catalog.library.pending")}
      />
    </XStack>
  )
  const priceField = (
    <View>
      <Input
        ref={(element) => {
          priceInput.current = element
          inputRef(element)
        }}
        value={item.price}
        placeholder={t("catalog.items.form.price.label")}
        aria-label={t("catalog.editor.row.price", { name: item.name })}
        keyboardType="decimal-pad"
        invalid={errors.price !== undefined}
        returnKeyType="done"
        // The keyboard stays up for the next price.
        submitBehavior="submit"
        pr={48}
        onChangeText={(price) => {
          onChange({ price })
          setErrors({})
        }}
        onKeyPress={(event) => {
          if (event.nativeEvent.key === "Escape") onDrop()
        }}
        onFocus={() => onFocusChange(true)}
        // A blur from being unmounted is no blur: the row is moving.
        onBlur={() =>
          setTimeout(() => {
            if (mounted.current) onFocusChange(false)
          })
        }
        onSubmitEditing={save}
      />
      <View
        position="absolute"
        t={0}
        b={0}
        r={12}
        justify="center"
        pointerEvents="none"
      >
        <CurrencyUnit currency={currency} />
      </View>
    </View>
  )
  const vatField = (
    <VatSelect
      label={t("catalog.editor.row.vatLabel", { name: item.name })}
      value={item.taxRateId}
      compact={table}
      onValueChange={(taxRateId) => {
        onChange({ taxRateId })
        setErrors({})
      }}
      onSubmitEditing={save}
    />
  )
  const drop = (
    <View h={control.md} justify="center">
      <Button
        variant="ghost"
        size="icon-sm"
        iconStart={X}
        aria-label={t("catalog.editor.pending.drop", { name: item.name })}
        onPress={onDrop}
      />
    </View>
  )
  const messages = (
    <>
      <FieldError>
        {errors.name === undefined ? undefined : t(errors.name)}
      </FieldError>
      <FieldError>
        {errors.price === undefined ? undefined : t(errors.price)}
      </FieldError>
      {hint === undefined ? null : (
        <Text
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          color="muted-foreground"
        >
          {hint}
        </Text>
      )}
    </>
  )

  // A rounded row tinted gold inside the card, never a band across it, so
  // several queued rows stay rows.
  return table ? (
    <YStack gap={4} {...tableRowInset} py={4} mt={4} bg="accent-soft">
      <XStack items="center" gap={8}>
        {picture === undefined ? null : (
          <View h={control.md} justify="center">
            {picture}
          </View>
        )}
        <View flex={1} minW={0} pl={12}>
          {name}
        </View>
        <View w={PRICE_COLUMN}>{priceField}</View>
        <View w={VAT_COLUMN}>{vatField}</View>
        {drop}
      </XStack>
      {messages}
    </YStack>
  ) : (
    <YStack gap={8} {...tableRowInset} py={8} mt={4} bg="accent-soft">
      <XStack items="center" gap={12}>
        {picture}
        {name}
        {drop}
      </XStack>
      <XStack gap={8}>
        <View flex={1} minW={0}>
          {priceField}
        </View>
        <View w={VAT_COLUMN}>{vatField}</View>
      </XStack>
      {messages}
    </YStack>
  )
}
