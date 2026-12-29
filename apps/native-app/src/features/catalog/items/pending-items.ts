import type { CategoryChoice } from "@payky/app-shared/catalog-category-choice"
import type { NO_OPTION } from "@payky/app-shared/inline-edit-codecs"
import {
  libraryCategoryChoice,
  relatedItemCategoryId,
} from "@payky/app-shared/library-product-prefill"
import type { DeviceLanguage } from "@payky/core/evolu/device-client"
import {
  type LibraryProduct,
  libraryLanguage,
  type ProductLibrary,
} from "@payky/core/integrations/product-library/product-library-client"
import {
  findLibraryProduct,
  libraryCategoryName,
  libraryVatRateFor,
  relatedSuggestions,
} from "@payky/core/integrations/product-library/product-library-utils"
import type { CatalogCategoryId } from "@payky/core/modules/catalog-category/catalog-category-types"
import type { CountryCode } from "@payky/core/modules/legal-entity/legal-entity-types"
import {
  type NonEmptyString255,
  NonEmptyString255Schema,
} from "@payky/core/modules/shared/schema"
import type { TaxRateRow } from "@payky/core/modules/tax-rate/tax-rate"
import type { TaxRateId } from "@payky/core/modules/tax-rate/tax-rate-types"
import {
  newSectionKey,
  type SectionKey,
} from "../../shared/catalog-item-sections.ts"

/**
 * A library product queued in the catalog editor, waiting for its price
 * (catalog/0011). It is written only once the merchant prices it; until
 * then it lives in the editor's state alone.
 */
export interface PendingItem {
  /** Its library product, which the item links once saved (catalog/0006). */
  readonly libraryProductId: NonEmptyString255
  /** The product's name in the device's language. */
  readonly name: NonEmptyString255
  /** Where it goes (`pendingDestination`). */
  readonly category: CategoryChoice
  /** The price as typed; none is prefilled (catalog/0012). */
  readonly price: string
  readonly taxRateId: TaxRateId | typeof NO_OPTION
}

export type PendingItems = ReadonlyArray<PendingItem>

interface Category {
  readonly id: CatalogCategoryId
  readonly name: string
}

/**
 * `product` as a row waiting in `category` for its price: named in the
 * device's language, linked to the library, at the account's rate of the
 * library's VAT for its country, else its default rate, and never priced
 * (catalog/0012).
 */
export const pendingItemOf = ({
  product,
  category,
  language,
  country,
  taxRates,
  defaultTaxRateId,
}: {
  readonly product: LibraryProduct
  readonly category: CategoryChoice
  readonly language: DeviceLanguage
  readonly country: CountryCode | null
  readonly taxRates: ReadonlyArray<
    Pick<TaxRateRow, "id" | "rate" | "deactivatedAt">
  >
  readonly defaultTaxRateId: TaxRateId | typeof NO_OPTION
}): PendingItem => ({
  // The contract caps both at 255 characters, so they always parse.
  libraryProductId: NonEmptyString255Schema.parse(product.id),
  name: NonEmptyString255Schema.parse(product.names[libraryLanguage(language)]),
  category,
  price: "",
  taxRateId:
    libraryVatRateFor({ product, country, taxRates }) ?? defaultTaxRateId,
})

/**
 * Queues a product at the end, unless it is queued already or the catalog
 * has it (by `libraryProductId`): a second click on it does nothing.
 */
export const queuePendingItem = (
  queue: PendingItems,
  item: PendingItem,
  inCatalog: ReadonlySet<string>
): PendingItems =>
  inCatalog.has(item.libraryProductId) ||
  queue.some((queued) => queued.libraryProductId === item.libraryProductId)
    ? queue
    : [...queue, item]

/** Drops the products of `ids`: one row's ×, or those a starter pack just added. */
export const dropPendingItems = (
  queue: PendingItems,
  ids: ReadonlySet<string>
): PendingItems => queue.filter((item) => !ids.has(item.libraryProductId))

/** A queued row's typed price or chosen VAT rate. */
export const updatePendingItem = (
  queue: PendingItems,
  libraryProductId: string,
  patch: Partial<Pick<PendingItem, "price" | "taxRateId">>
): PendingItems =>
  queue.map((item) =>
    item.libraryProductId === libraryProductId ? { ...item, ...patch } : item
  )

/**
 * The queued row the cursor goes to once `from` is saved: the next one in
 * the order shown still missing a price, wrapping round to those above it;
 * `undefined` when every other row has one.
 */
export const nextMissingPrice = (
  shown: PendingItems,
  from: string
): PendingItem | undefined => {
  const index = shown.findIndex((item) => item.libraryProductId === from)
  return [...shown.slice(index + 1), ...shown.slice(0, Math.max(index, 0))]
    .filter((item) => item.libraryProductId !== from)
    .find((item) => item.price.trim() === "")
}

/**
 * A create row holding the cursor (catalog/0011): its section, and whether
 * anything is typed in its name or price.
 */
export interface FocusedRow {
  readonly section: CategoryChoice
  readonly typed: boolean
}

/**
 * The section a create row decides a library pick for: the one holding the
 * cursor, while something is typed in it; a cursor merely resting in an
 * empty row, where a save leaves it, decides nothing.
 */
export const typingSection = (
  row: FocusedRow | null
): CategoryChoice | undefined => (row?.typed === true ? row.section : undefined)

/**
 * Where a product picked in the library panel goes (catalog/0011): the
 * section whose create row has the cursor and something typed in it
 * (`typingSection`); else the merchant's category spelling its library
 * category's name, case and surrounding spaces, then diacritics aside, an
 * exact spelling preferred (catalog/0012); else a new category of that
 * name, made only when its first row is saved; without a library category,
 * no category.
 */
export const pendingDestination = ({
  focusedRow,
  categories,
  libraryCategoryName,
}: {
  readonly focusedRow: FocusedRow | null
  readonly categories: ReadonlyArray<Category>
  readonly libraryCategoryName: string | undefined
}): CategoryChoice =>
  typingSection(focusedRow) ??
  (libraryCategoryName === undefined
    ? undefined
    : libraryCategoryChoice(categories, libraryCategoryName)) ?? {
    kind: "none",
  }

/**
 * A queued row's category as the catalog now stands: a new one becomes the
 * category spelling it once there is one, the row saved before it having
 * made it, or the merchant having typed it, so the two land together.
 */
export const settledPendingCategory = (
  choice: CategoryChoice,
  categories: ReadonlyArray<Category>
): CategoryChoice =>
  choice.kind === "new"
    ? (libraryCategoryChoice(categories, choice.name) ?? choice)
    : choice

/**
 * The section a queued row shows in: its category's; a new category's own,
 * marked as new until the category exists; the uncategorized for none, or
 * for a category deleted since.
 */
export const pendingSectionKey = (
  item: PendingItem,
  categories: ReadonlyArray<Category>
): SectionKey => {
  const choice = settledPendingCategory(item.category, categories)
  switch (choice.kind) {
    case "none":
      return "uncategorized"
    case "existing":
      return categories.some((category) => category.id === choice.id)
        ? choice.id
        : "uncategorized"
    case "new":
      return newSectionKey(choice.name)
  }
}

/** The categories the queue waits to make, each once, in the order queued. */
export const pendingNewCategories = (
  queue: PendingItems,
  categories: ReadonlyArray<Category>
): ReadonlyArray<NonEmptyString255> => [
  ...new Set(
    queue.flatMap((item) => {
      const choice = settledPendingCategory(item.category, categories)
      return choice.kind === "new" ? [choice.name] : []
    })
  ),
]

/** How many related products the chips offer at most (catalog/0012). */
const RELATED_LIMIT = 5

/** A related product offered under a create row, and where its chip queues it. */
export interface RelatedChip {
  readonly product: LibraryProduct
  readonly category: CategoryChoice
}

/**
 * The item whose related products the editor offers once `saved` is written
 * (catalog/0012): a library item's own, in place of the chips before; an
 * item typed without the library leaves them as they are.
 */
export const relatedAfterSave = (
  current: string | null,
  saved: { readonly id: string; readonly libraryProductId: string | null }
): string | null => (saved.libraryProductId === null ? current : saved.id)

/**
 * The chips "Add also:" under the create row of the section of `saved`, the
 * library item the editor saved last (catalog/0012): up to five of its
 * related products in the library's order, leaving out those the catalog
 * has (by `libraryProductId`), those queued, and those the library retired
 * or does not know (`relatedSuggestions`). A chip queues its product in the
 * saved item's category when the library files both in one library
 * category (`relatedItemCategoryId`), else where a library pick goes
 * (`pendingDestination`), never where the cursor happens to be.
 *
 * `undefined` while `saved` is not in the catalog yet, its write still on
 * the way; no chips once nothing is left to offer, which ends the offer.
 */
export const relatedChips = ({
  library,
  saved,
  items,
  queue,
  categories,
  language,
}: {
  readonly library: ProductLibrary
  readonly saved: string
  readonly items: ReadonlyArray<{
    readonly id: string
    readonly libraryProductId: string | null
    readonly categoryId: CatalogCategoryId | null
  }>
  readonly queue: PendingItems
  readonly categories: ReadonlyArray<Category>
  readonly language: DeviceLanguage
}):
  | { readonly section: SectionKey; readonly chips: ReadonlyArray<RelatedChip> }
  | undefined => {
  const item = items.find((candidate) => candidate.id === saved)
  if (item === undefined) return undefined
  // An item of a category deleted since shows among the uncategorized.
  const categoryId = categories.some(
    (category) => category.id === item.categoryId
  )
    ? item.categoryId
    : null
  const product =
    item.libraryProductId === null
      ? undefined
      : findLibraryProduct(library, item.libraryProductId)
  const offered = new Set([
    ...items.flatMap((candidate) =>
      candidate.libraryProductId === null ? [] : [candidate.libraryProductId]
    ),
    ...queue.map((queued) => queued.libraryProductId),
  ])
  const chips =
    product === undefined
      ? []
      : relatedSuggestions(library, product, offered)
          .slice(0, RELATED_LIMIT)
          .map((related): RelatedChip => {
            const together = relatedItemCategoryId({
              created: product,
              createdCategoryId: categoryId,
              related,
            })
            return {
              product: related,
              category:
                together === undefined
                  ? pendingDestination({
                      focusedRow: null,
                      categories,
                      libraryCategoryName: libraryCategoryName(
                        library,
                        related,
                        language
                      ),
                    })
                  : { kind: "existing", id: together },
            }
          })
  return { section: categoryId ?? "uncategorized", chips }
}
