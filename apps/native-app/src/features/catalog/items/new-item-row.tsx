import {
  type CatalogItemFormErrors,
  catalogItemPricingErrorKeys,
} from "@payky/app-shared/catalog-item-form-schema"
import { NO_OPTION } from "@payky/app-shared/inline-edit-codecs"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { getFiatCurrency } from "@payky/core/modules/app-settings/app-settings-utils"
import type { CatalogCategoryId } from "@payky/core/modules/catalog-category/catalog-category-types"
import { createCatalogItemAtEnd } from "@payky/core/modules/catalog-item/catalog-item-actions"
import type { CatalogItemId } from "@payky/core/modules/catalog-item/catalog-item-types"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import { NonEmptyString255Schema } from "@payky/core/modules/shared/schema"
import { useEffect, useEffectEvent, useRef, useState } from "react"
import { View, XStack, YStack } from "tamagui"
import {
  LibraryPictureSlot,
  libraryPictureUrlReader,
  ROW_PICTURE_SIZE,
} from "../../../components/library-picture.tsx"
import { FieldDescription, FieldError } from "../../../components/ui/field.tsx"
import { Input } from "../../../components/ui/input.tsx"
import { useAsksForVatRates } from "../../../hooks/use-asks-for-vat-rates.ts"
import { useEvoluQuery } from "../../../hooks/use-evolu-query.ts"
import { useProductLibrary } from "../../../hooks/use-product-library.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { control } from "../../../theme/tokens.ts"
import { LibraryNameField } from "../../shared/library-name-field.tsx"
import { useCatalogItemOptions } from "../../shared/use-catalog-item-options.ts"
import { useLibraryItemFields } from "../../shared/use-library-product-prefill.ts"
import type { WriteQueue } from "../../shared/use-write-queue.ts"
import { newItemSubmit, sameNameItem, withoutScan } from "./catalog-editor.ts"
import {
  CurrencyUnit,
  PRICE_COLUMN,
  tableRowInset,
  VAT_COLUMN,
  VatSelect,
} from "./catalog-item-row.tsx"

type Focusable = { readonly focus: () => void } | null

/** How many library products a create row suggests (the forms show six). */
const SUGGESTION_LIMIT = 3

/**
 * A section's create row, typed at the end of its items (catalog/0010): a
 * name, a price in the account's currency, typed without a sign (a discount
 * comes from the full form, catalog/0002), and a VAT rate, the account's
 * default until one is chosen. On a phone the name has a line of its own
 * with the price and VAT under it; in a wide window's `table` the three
 * stand in its columns.
 *
 * While the name is typed the product library suggests three products under
 * it (`LibraryNameField`), those the catalog has (`inCatalog`) listed but not
 * to be picked; a pick fills the name, the library link and its VAT rate,
 * never the price (catalog/0012), and goes on to the price. Enter on the
 * name goes to the price, Enter on the price or the VAT rate saves the row
 * once it reads as the full form would (`newItemSubmit`), Escape empties it.
 * A save empties the row at once and puts the cursor back in the name, so
 * the next item is typed while this one is written, through the editor's
 * `enqueue` after every append before it; `onSaved` names it once it is,
 * with its library product, whose related products the editor then offers
 * under the row (catalog/0012).
 * A VAT rate chosen by hand stays for the next item (`clearedPrefillFields`).
 * A name the section already has is warned about, not refused.
 *
 * `focusRequested` puts the cursor in the name once, for a category just
 * made, and `onFocused` takes the request back. `onCursorChange` says
 * whether the name or price holds the cursor, and whether anything is typed
 * in them, which sends library products to this section while it is
 * (catalog/0011); `null` once neither does, the row unmounted or redrawn
 * between the table and the phone's lines included (a scroll or a resize),
 * so a field gone without a blur never keeps the picks. A hardware scan only acts: the code it typed into the name or
 * price is taken out again (`scan`), and the Enter closing it (`scanEnter`)
 * submits nothing.
 *
 * On a phone the price and VAT rate sit under the name, above the library's
 * suggestions, so the price stays in view above the keyboard.
 */
export function NewItemRow({
  categoryId,
  categoryName,
  items,
  table,
  pictures,
  inCatalog,
  enqueue,
  focusRequested,
  onFocused,
  onSaved,
  onCursorChange,
  scan,
  scanEnter,
}: {
  /** `null` for the items without a category. */
  readonly categoryId: CatalogCategoryId | null
  /** Already translated, for the fields' names. */
  readonly categoryName: string
  /** The section's items, for the duplicate warning. */
  readonly items: ReadonlyArray<{ readonly name: string }>
  readonly table: boolean
  /** Whether the table leads its rows with a picture's slot. */
  readonly pictures: boolean
  readonly inCatalog: ReadonlySet<string>
  readonly enqueue: WriteQueue
  readonly focusRequested: boolean
  readonly onFocused: () => void
  readonly onSaved: (saved: {
    readonly id: CatalogItemId
    readonly libraryProductId: string | null
  }) => void
  readonly onCursorChange: (row: { readonly typed: boolean } | null) => void
  /** The last hardware scan, a new object per scan. */
  readonly scan: { readonly code: string } | null
  readonly scanEnter: () => boolean
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const [settings] = useEvoluQuery(settingsQuery).data
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const currency = getFiatCurrency(settings)
  const asksForVatRates = useAsksForVatRates()
  const { defaultTaxRate } = useCatalogItemOptions()
  const fields = useLibraryItemFields({
    defaultTaxRateId: defaultTaxRate?.id ?? NO_OPTION,
  })
  const pictureUrl = libraryPictureUrlReader(useProductLibrary())
  const [price, setPrice] = useState("")
  const [errors, setErrors] = useState<CatalogItemFormErrors>({})
  const nameInput = useRef<Focusable>(null)
  const priceInput = useRef<Focusable>(null)
  const duplicate = sameNameItem(items, fields.name)
  const [nameFocused, setNameFocused] = useState(false)
  const [priceFocused, setPriceFocused] = useState(false)
  // A switch between the table and the phone's lines draws the fields
  // afresh, and a field taken out with the cursor in it says no blur.
  const [drawnAsTable, setDrawnAsTable] = useState(table)
  if (drawnAsTable !== table) {
    setDrawnAsTable(table)
    setNameFocused(false)
    setPriceFocused(false)
  }
  const cursor = nameFocused || priceFocused
  const typed = fields.name.trim() !== "" || price.trim() !== ""
  const reportCursor = useEffectEvent(
    (row: { readonly typed: boolean } | null) => onCursorChange(row)
  )
  useEffect(() => {
    reportCursor(cursor ? { typed } : null)
  }, [cursor, typed])
  useEffect(() => () => reportCursor(null), [])

  useEffect(() => {
    if (!focusRequested) return
    nameInput.current?.focus()
    onFocused()
  }, [focusRequested, onFocused])

  const { setName } = fields
  useEffect(() => {
    if (scan === null) return
    setName((current) => withoutScan(current, scan.code))
    setPrice((current) => withoutScan(current, scan.code))
  }, [scan, setName])

  const clear = () => {
    fields.clear()
    setPrice("")
    setErrors({})
  }

  const submitName = () => {
    if (scanEnter()) return
    const trimmed = fields.name.trim()
    if (trimmed === "") return
    if (!NonEmptyString255Schema.safeParse(trimmed).success) {
      setErrors({ name: "catalog.items.form.name.invalid" })
      return
    }
    priceInput.current?.focus()
  }

  const save = () => {
    if (scanEnter()) return
    const submit = newItemSubmit(
      { name: fields.name, price, taxRateId: fields.taxRateId },
      { currency, legalEntity, asksForVatRates }
    )
    if (submit.kind === "name") {
      nameInput.current?.focus()
      return
    }
    if (submit.kind === "invalid") {
      setErrors(submit.errors)
      const wrong = submit.errors.name === undefined ? priceInput : nameInput
      wrong.current?.focus()
      return
    }
    const { libraryProductId } = fields
    clear()
    nameInput.current?.focus()
    void enqueue(() =>
      runToast(async (run) => {
        const result = await run(
          createCatalogItemAtEnd({
            deviceId: null,
            categoryId,
            name: submit.values.name,
            description: null,
            internalName: null,
            internalDescription: null,
            sku: null,
            currency,
            unitAmount: submit.values.unitAmount,
            scanCode: null,
            taxRateId: submit.values.taxRateId,
            libraryProductId,
          })
        )
        // The core's own pricing rules, should the account have become a
        // VAT payer since the row judged it.
        if (!result.ok) return catalogItemPricingErrorKeys[result.error.type]
        onSaved({ id: result.value, libraryProductId })
        return undefined
      })
    )
  }

  const priceField = (
    <View>
      <Input
        ref={(element) => {
          priceInput.current = element
        }}
        value={price}
        placeholder={t("catalog.items.form.price.label")}
        aria-label={t("catalog.editor.newItem.price", {
          category: categoryName,
        })}
        keyboardType="decimal-pad"
        invalid={errors.price !== undefined}
        returnKeyType="done"
        // The keyboard stays up for the next item's name.
        submitBehavior="submit"
        pr={48}
        onChangeText={(text) => {
          setPrice(text)
          setErrors((current) => ({ ...current, price: undefined }))
        }}
        onKeyPress={(event) => {
          if (event.nativeEvent.key === "Escape") clear()
        }}
        onFocus={() => setPriceFocused(true)}
        onBlur={() => setPriceFocused(false)}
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
      label={t("catalog.editor.newItem.vat", { category: categoryName })}
      value={fields.taxRateId}
      compact={table}
      onValueChange={fields.chooseTaxRate}
      onSubmitEditing={save}
    />
  )
  // A phone's second line, under the name.
  const priceLine = (
    <XStack gap={8}>
      <View flex={1} minW={0}>
        {priceField}
      </View>
      <View w={VAT_COLUMN}>{vatField}</View>
    </XStack>
  )
  const nameField = (
    <LibraryNameField
      value={fields.name}
      placeholder={t("catalog.editor.newItem.name.placeholder")}
      aria-label={t("catalog.editor.newItem.name", { category: categoryName })}
      invalid={errors.name !== undefined}
      disabled={false}
      inCatalog={inCatalog}
      limit={SUGGESTION_LIMIT}
      hint={t("catalog.editor.newItem.hint")}
      inputRef={(element) => {
        nameInput.current = element
      }}
      onChangeText={(next) => {
        fields.setName(next)
        setErrors((current) => ({ ...current, name: undefined }))
      }}
      onChoose={(product) => {
        if (!fields.pick(product)) return
        setErrors((current) => ({ ...current, name: undefined }))
        priceInput.current?.focus()
      }}
      onSubmitEditing={submitName}
      onEscape={clear}
      onFocusChange={setNameFocused}
      {...(table ? {} : { beforeSuggestions: priceLine })}
    />
  )
  const messages = (
    <>
      {duplicate === undefined ? null : (
        <FieldDescription>
          {t("catalog.editor.newItem.duplicate", { name: duplicate.name })}
        </FieldDescription>
      )}
      <FieldError>
        {errors.name === undefined ? undefined : t(errors.name)}
      </FieldError>
      <FieldError>
        {errors.price === undefined ? undefined : t(errors.price)}
      </FieldError>
    </>
  )

  return table ? (
    <YStack gap={4} {...tableRowInset} py={8}>
      <XStack items="flex-start" gap={8}>
        {pictures ? (
          <View h={control.md} justify="center">
            <LibraryPictureSlot
              url={pictureUrl(fields.libraryProductId, ROW_PICTURE_SIZE)}
            />
          </View>
        ) : null}
        <YStack flex={1} minW={0}>
          {nameField}
        </YStack>
        <View w={PRICE_COLUMN}>{priceField}</View>
        <View w={VAT_COLUMN}>{vatField}</View>
        <View w={control.sm} />
      </XStack>
      {messages}
    </YStack>
  ) : (
    <YStack gap={8} px={16} py={8}>
      <YStack gap={8}>{nameField}</YStack>
      {messages}
    </YStack>
  )
}
