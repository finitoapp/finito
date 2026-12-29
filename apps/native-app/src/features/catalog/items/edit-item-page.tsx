import {
  type BusinessActivityChoice,
  businessActivityChoiceOf,
  resolveBusinessActivityChoice,
} from "@payky/app-shared/business-activity-choice"
import {
  type CategoryChoice,
  categoryChoiceOf,
  resolveCategoryChoice,
} from "@payky/app-shared/catalog-category-choice"
import {
  createOptionalPriceCodec,
  priceErrorKey,
  updateCatalogItemErrorKeys,
} from "@payky/app-shared/catalog-item-form-schema"
import { fiatCurrencyOptions } from "@payky/app-shared/fiat-currency-options"
import {
  optionalIdCodec,
  optionalTextCodec,
  requiredTextCodec,
} from "@payky/app-shared/inline-edit-codecs"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { businessActivitiesQuery } from "@payky/core/modules/business-activity/business-activity-queries"
import { catalogCategoriesQuery } from "@payky/core/modules/catalog-category/catalog-category-queries"
import type { CatalogCategoryId } from "@payky/core/modules/catalog-category/catalog-category-types"
import type { CatalogItemRow } from "@payky/core/modules/catalog-item/catalog-item"
import {
  deleteCatalogItem,
  updateCatalogItem,
} from "@payky/core/modules/catalog-item/catalog-item-actions"
import {
  catalogItemByIdQuery,
  catalogItemsQuery,
} from "@payky/core/modules/catalog-item/catalog-item-queries"
import { CatalogItemId } from "@payky/core/modules/catalog-item/catalog-item-types"
import {
  findCatalogItemsByScanCode,
  getStaffDisplayName,
  isDiscountPrice,
} from "@payky/core/modules/catalog-item/catalog-item-utils"
import { setItemFavorite } from "@payky/core/modules/catalog-item/favorite-item-actions"
import { isKeypadTileEligible } from "@payky/core/modules/catalog-item/keypad-tile-utils"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import { taxRatesQuery } from "@payky/core/modules/tax-rate/tax-rate-queries"
import type { TaxRateId } from "@payky/core/modules/tax-rate/tax-rate-types"
import { router, useLocalSearchParams } from "expo-router"
import Trash from "lucide-react-native/icons/trash"
import { useMemo, useState } from "react"
import { View, XStack } from "tamagui"
import { z } from "zod"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { InlineEditField } from "../../../components/inline-edit-field.tsx"
import { ScanCodeScanner } from "../../../components/scan-code-scanner.tsx"
import { Screen, ScreenDialogFooter } from "../../../components/screen.tsx"
import { Button } from "../../../components/ui/button.tsx"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from "../../../components/ui/field.tsx"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../../components/ui/select.tsx"
import { Switch } from "../../../components/ui/switch.tsx"
import { useDetailDialog } from "../../../core/master-pane.ts"
import { useConfirmedRun } from "../../../hooks/use-confirmed-run.ts"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../../hooks/use-evolu-query.ts"
import { useHardwareScanner } from "../../../hooks/use-hardware-scanner.ts"
import { useInlineChoice } from "../../../hooks/use-inline-choice.ts"
import { useIsConfirmOpen } from "../../../hooks/use-is-confirm-open.ts"
import { useKeypadTileEligibility } from "../../../hooks/use-keypad-tiles.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"
import { formatAmountParts } from "../../../lib/format-money.ts"
import { BusinessActivityField } from "../../shared/business-activity-field.tsx"
import { CategoryCombobox } from "../../shared/category-combobox.tsx"
import { ItemLibraryPicture } from "../../shared/item-library-picture.tsx"
import { useCatalogItemOptions } from "../../shared/use-catalog-item-options.ts"
import { CatalogFormEmptyState } from "../catalog-form-empty-state.tsx"
import { CategoryEditDialog } from "./category-edit-dialog.tsx"
import {
  CURRENCY_SELECT_WIDTH,
  ItemFormRow,
  ItemFormSection,
} from "./item-form-layout.tsx"
import { EditItemSaleFields, KeypadTileNote } from "./item-sale-fields.tsx"
import { ScanCodeButton } from "./scan-code-button.tsx"

const taxRateCodec = optionalIdCodec<TaxRateId>()

/**
 * Edits one catalog item, as web's `EditCatalogItemPage`: every field saves
 * itself. Whether the item is a discount was settled when it was created
 * (catalog/0002): a discount's price field edits the amount and keeps the
 * sign, and it has no VAT rate to pick. An item from the product library
 * shows its picture, if the product has one, and names the product; "Unlink
 * from library" takes it off for good (`libraryProductId` to `null`), and
 * renaming the item keeps it.
 *
 * Laid out as the create form is (`ItemFormSection`): the name; the price
 * with its currency beside the VAT rate, then the category and, while
 * switched on, the business activity (catalog/0017), and whether it is a
 * favorite (catalog/0023), Finito's alone; the
 * description; what only the staff see; the codes. In the dialog over the
 * catalog editor its footer holds Delete and Done, which closes it; on a
 * phone Delete ends the screen.
 */
export function EditCatalogItemPage() {
  const { catalogItemId } = useLocalSearchParams<{ catalogItemId: string }>()
  const parsedId = CatalogItemId.safeParse(catalogItemId)

  if (!parsedId.success) {
    return (
      <CatalogFormEmptyState
        titleKey="catalog.items.form.title.edit"
        messageKey="catalog.items.form.invalidId"
      />
    )
  }
  return <EditCatalogItemLoader id={parsedId.data} />
}

function EditCatalogItemLoader({ id }: { readonly id: CatalogItemId }) {
  const [item] = useEvoluQuery(catalogItemByIdQuery(id)).data
  if (item === undefined) {
    return (
      <CatalogFormEmptyState
        titleKey="catalog.items.form.title.edit"
        messageKey="catalog.items.form.notFound"
      />
    )
  }
  return <EditCatalogItemForm item={item} />
}

/**
 * What the form reads besides the item, its options' categories
 * (catalog/0004), business activities and the switch showing them
 * (catalog/0017), VAT rates and whether the account asks for them (the
 * keypad tile's note, payment/0041) included, started together.
 */
const editItemFormQueries = [
  catalogItemsQuery,
  catalogCategoriesQuery,
  settingsQuery,
  legalEntityQuery,
  businessActivitiesQuery,
  taxRatesQuery,
]

function EditCatalogItemForm({ item }: { readonly item: CatalogItemRow }) {
  usePreloadEvoluQueries(editItemFormQueries)
  const { t } = useTranslation()
  const locale = useLocale()
  const dialog = useDetailDialog()
  const runToast = useRunToast()
  const confirmedRun = useConfirmedRun()
  const [scannerOpen, setScannerOpen] = useState(false)
  const { data: catalogItems } = useEvoluQuery(catalogItemsQuery)
  const { taxRateOptions } = useCatalogItemOptions(item.taxRateId)
  const { data: categories } = useEvoluQuery(catalogCategoriesQuery)
  // The category opened to rename or delete (catalog/0004).
  const [editedCategory, setEditedCategory] = useState<{
    readonly id: CatalogCategoryId
    readonly name: string
  } | null>(null)

  const discount = isDiscountPrice(item.unitAmount)
  // How many minor units the price means depends on the currency next to it.
  const priceCodec = useMemo(
    () => createOptionalPriceCodec({ currency: item.currency, discount }),
    [item.currency, discount]
  )

  // A refused price or VAT rate (`validateCatalogItemPricing`, catalog/0001)
  // comes back as its own message, which `useRunToast` toasts; a throw gets
  // the generic one. Either way the inline field keeps its draft.
  const saveItem = (
    values: Omit<Parameters<typeof updateCatalogItem>[0], "id">
  ) =>
    runToast(async (run) => {
      const result = await run(updateCatalogItem({ id: item.id, ...values }))
      if (!result.ok) return updateCatalogItemErrorKeys[result.error.type]
    })

  const currency = useInlineChoice(item.currency, (next) =>
    saveItem({ currency: next })
  )
  // Saved as soon as it is chosen; a typed name becomes its category first
  // (catalog/0004).
  const category = useInlineChoice<CategoryChoice>(
    categoryChoiceOf(item.categoryId),
    (next) =>
      runToast(async (run) => {
        const categoryId = await run.ok(resolveCategoryChoice(next))
        const result = await run(updateCatalogItem({ id: item.id, categoryId }))
        if (!result.ok) return updateCatalogItemErrorKeys[result.error.type]
      })
  )
  // Saved as soon as it is chosen, the default as `null`; a typed name
  // becomes its business activity first (catalog/0017).
  const businessActivity = useInlineChoice<BusinessActivityChoice>(
    businessActivityChoiceOf(item.businessActivityId),
    (next) =>
      runToast(async (run) => {
        const businessActivityId = await run.ok(
          resolveBusinessActivityChoice(next)
        )
        const result = await run(
          updateCatalogItem({ id: item.id, businessActivityId })
        )
        if (!result.ok) return updateCatalogItemErrorKeys[result.error.type]
      })
  )
  const taxRate = useInlineChoice(item.taxRateId, (next) =>
    saveItem({ taxRateId: next })
  )
  // A switch of its own rather than `updateCatalogItem`: a new favorite takes
  // the place after the last one (catalog/0023).
  const favorite = useInlineChoice(item.favoriteSortOrder !== null, (next) =>
    runToast(async (run) => {
      await run.ok(setItemFavorite({ id: item.id, favorite: next }))
    })
  )
  const keypadTileEligibility = useKeypadTileEligibility()

  // Uniqueness can't be enforced (devices can assign the same code before
  // syncing), so this is a heads-up next to the field, not a validation error.
  const confirmOpen = useIsConfirmOpen()
  // A scanned code is already confirmed, so it saves at once.
  const saveScanCode = (code: string) => {
    const parsed = z.safeDecode(optionalTextCodec, code)
    if (parsed.success) void saveItem({ scanCode: parsed.data })
  }
  // A scan saves the code like the camera does.
  useHardwareScanner({ enabled: !confirmOpen, onScan: saveScanCode })
  const scanCodeCollisions = useMemo(
    () =>
      findCatalogItemsByScanCode(catalogItems, item.scanCode ?? "").filter(
        (match) => match.id !== item.id
      ),
    [catalogItems, item.scanCode, item.id]
  )

  const priceLabel = t(
    discount
      ? "catalog.items.form.discount.label"
      : "catalog.items.form.price.label"
  )
  const deleteButton = (
    <Button
      label={t("catalog.items.delete")}
      iconStart={Trash}
      // A text button closing the screen (design/0005); a filled one in the
      // dialog's footer beside Done.
      variant={dialog === null ? "ghost" : "destructive"}
      labelColor={dialog === null ? "destructive" : undefined}
      onPress={() => {
        void (async () => {
          const name = getStaffDisplayName(item)
          const deleted = await confirmedRun(
            {
              title: t("catalog.items.delete.confirm.title", { name }),
              description: t("catalog.items.delete.confirm.description", {
                name,
              }),
              confirmLabel: t("catalog.items.delete.confirm.confirm"),
              cancelLabel: t("catalog.items.delete.confirm.cancel"),
              variant: "destructive",
            },
            deleteCatalogItem(item.id)
          )
          if (deleted) router.back()
        })()
      }}
    />
  )

  return (
    <Screen>
      <FadeHeader title={t("catalog.items.form.title.edit")} />
      <ItemFormSection>
        <ItemLibraryPicture
          libraryProductId={item.libraryProductId}
          onUnlink={() => void saveItem({ libraryProductId: null })}
        />
        <InlineEditField
          label={t("catalog.items.form.name.label")}
          placeholder={t("catalog.items.form.name.placeholder")}
          defaultValue={item.name}
          codec={requiredTextCodec}
          errorKey="catalog.items.form.name.invalid"
          onSave={(name) => saveItem({ name })}
        />
      </ItemFormSection>
      <ItemFormSection>
        <ItemFormRow>
          <Field>
            <FieldLabel>{priceLabel}</FieldLabel>
            <XStack items="flex-start" gap={8}>
              <View flex={1} minW={0}>
                <InlineEditField
                  hideLabel
                  label={priceLabel}
                  description={
                    discount
                      ? t("catalog.items.form.discount.existing")
                      : undefined
                  }
                  keyboardType="decimal-pad"
                  defaultValue={item.unitAmount}
                  // At rest as the locale writes it ("49,50"), its currency
                  // in the select beside it.
                  display={
                    item.unitAmount === null
                      ? t("catalog.items.priceAtSale")
                      : formatAmountParts(
                          Number(z.encode(priceCodec, item.unitAmount)),
                          item.currency,
                          locale
                        ).number
                  }
                  codec={priceCodec}
                  errorKey={priceErrorKey(discount)}
                  onSave={(unitAmount) => saveItem({ unitAmount })}
                />
              </View>
              <View w={CURRENCY_SELECT_WIDTH}>
                <Select
                  value={currency.value}
                  onValueChange={(value) => void currency.choose(value)}
                  items={Object.fromEntries(
                    fiatCurrencyOptions.map((option) => [
                      option.value,
                      option.value,
                    ])
                  )}
                >
                  <SelectTrigger
                    fullWidth
                    aria-label={t("catalog.items.form.currency.label")}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent title={t("catalog.items.form.currency.label")}>
                    <SelectGroup>
                      {fiatCurrencyOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.value}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </View>
            </XStack>
          </Field>
          {discount ? null : (
            <Field>
              <FieldLabel>{t("catalog.items.form.taxRate.label")}</FieldLabel>
              <Select
                value={z.encode(taxRateCodec, taxRate.value)}
                onValueChange={(value) =>
                  void taxRate.choose(
                    z.safeDecode(taxRateCodec, value).data ?? null
                  )
                }
                items={Object.fromEntries(
                  taxRateOptions.map((option) => [option.value, option.title])
                )}
              >
                <SelectTrigger
                  fullWidth
                  aria-label={t("catalog.items.form.taxRate.label")}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent title={t("catalog.items.form.taxRate.label")}>
                  <SelectGroup>
                    {taxRateOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.title}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <FieldDescription>
                {t("catalog.items.form.taxRate.description")}
              </FieldDescription>
            </Field>
          )}
        </ItemFormRow>
        <EditItemSaleFields item={item} onSave={saveItem} />
        {/* A keypad tile (payment/0041): tiles are edited from the keypad's
            settings, this only says what the item's sale does to it. */}
        {item.keypadSortOrder === null ? null : (
          <KeypadTileNote
            eligible={isKeypadTileEligible(item, keypadTileEligibility)}
          />
        )}
        <Field>
          <FieldLabel>{t("catalog.items.form.category.label")}</FieldLabel>
          <CategoryCombobox
            categories={categories}
            value={category.value}
            onValueChange={(next) => void category.choose(next)}
            onEdit={setEditedCategory}
            disabled={category.saving}
          />
        </Field>
        <BusinessActivityField
          value={businessActivity.value}
          onValueChange={(next) => void businessActivity.choose(next)}
          disabled={businessActivity.saving}
        />
        <Field orientation="horizontal">
          <Switch
            aria-label={t("catalog.items.form.favorite.label")}
            checked={favorite.value}
            disabled={favorite.saving}
            onCheckedChange={(next) => void favorite.choose(next)}
          />
          <FieldContent>
            <FieldLabel>{t("catalog.items.form.favorite.label")}</FieldLabel>
            <FieldDescription>
              {t("catalog.items.form.favorite.description")}
            </FieldDescription>
          </FieldContent>
        </Field>
      </ItemFormSection>
      <ItemFormSection>
        <InlineEditField
          label={t("catalog.items.form.description.label")}
          placeholder={t("catalog.items.form.description.placeholder")}
          defaultValue={item.description}
          codec={optionalTextCodec}
          errorKey="catalog.items.form.description.invalid"
          onSave={(description) => saveItem({ description })}
        />
      </ItemFormSection>
      <ItemFormSection title={t("catalog.items.form.section.staff")}>
        <InlineEditField
          label={t("catalog.items.form.internalName.label")}
          placeholder={t("catalog.items.form.internalName.placeholder")}
          defaultValue={item.internalName}
          codec={optionalTextCodec}
          errorKey="catalog.items.form.internalName.invalid"
          onSave={(internalName) => saveItem({ internalName })}
        />
        <InlineEditField
          label={t("catalog.items.form.internalDescription.label")}
          placeholder={t("catalog.items.form.internalDescription.placeholder")}
          defaultValue={item.internalDescription}
          codec={optionalTextCodec}
          errorKey="catalog.items.form.internalDescription.invalid"
          onSave={(internalDescription) => saveItem({ internalDescription })}
        />
      </ItemFormSection>
      <ItemFormSection title={t("catalog.items.form.section.records")}>
        <ItemFormRow>
          <InlineEditField
            label={t("catalog.items.form.scanCode.label")}
            description={
              scanCodeCollisions.length > 0
                ? t("catalog.items.form.scanCode.duplicate", {
                    name: scanCodeCollisions
                      .map((match) => getStaffDisplayName(match))
                      .join(", "),
                  })
                : undefined
            }
            placeholder={t("catalog.items.form.scanCode.placeholder")}
            defaultValue={item.scanCode}
            codec={optionalTextCodec}
            errorKey="catalog.items.form.scanCode.invalid"
            trailing={
              <ScanCodeButton onPress={() => setScannerOpen((open) => !open)} />
            }
            onSave={(scanCode) => saveItem({ scanCode })}
          />
          <InlineEditField
            label={t("catalog.items.form.sku.label")}
            placeholder={t("catalog.items.form.sku.placeholder")}
            defaultValue={item.sku}
            codec={optionalTextCodec}
            errorKey="catalog.items.form.sku.invalid"
            onSave={(sku) => saveItem({ sku })}
          />
        </ItemFormRow>
        {scannerOpen ? (
          <ScanCodeScanner
            onScan={(rawValue) => {
              setScannerOpen(false)
              saveScanCode(rawValue)
            }}
          />
        ) : null}
      </ItemFormSection>
      {/* In the dialog over the editor its actions are its footer's, Done
          closing it, every field having saved itself. */}
      {dialog === null ? (
        deleteButton
      ) : (
        <ScreenDialogFooter>
          {deleteButton}
          <View flex={1} />
          <Button label={t("catalog.items.form.done")} onPress={dialog.close} />
        </ScreenDialogFooter>
      )}
      <CategoryEditDialog
        category={editedCategory}
        onClose={() => setEditedCategory(null)}
      />
    </Screen>
  )
}
