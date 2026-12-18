import type { CatalogItemFormErrors } from "@payky/app-shared/catalog-item-form-schema"
import { parseCatalogItemForm } from "@payky/app-shared/catalog-item-form-schema"
import type { NO_OPTION } from "@payky/app-shared/inline-edit-codecs"
import type { CatalogCategoryId } from "@payky/core/modules/catalog-category/catalog-category-types"
import type { LegalEntityRow } from "@payky/core/modules/legal-entity/legal-entity"
import type {
  FiatCurrency,
  Integer,
  NonEmptyString255,
} from "@payky/core/modules/shared/schema"
import type { TaxRateId } from "@payky/core/modules/tax-rate/tax-rate-types"
import { foldDiacritics } from "@payky/core/utils/sql-text-search"

/**
 * A section's key: its category's id, the items without one, or a category
 * queued library products wait to make (catalog/0011).
 */
export type SectionKey = CatalogCategoryId | "uncategorized" | `new:${string}`

/** The key of the section of a category not made yet (catalog/0011). */
export const newSectionKey = (name: string): SectionKey => `new:${name}`

/** What the editor reads of a catalog item to place it and find it. */
interface EditorItem {
  readonly name: string
  readonly internalName: string | null
  readonly sku: string | null
  readonly scanCode: string | null
  readonly categoryId: CatalogCategoryId | null
}

interface EditorCategory {
  readonly id: CatalogCategoryId
  readonly name: NonEmptyString255
}

/** One category of the editor and its items, as `SectionList` takes it. */
export interface CatalogEditorSection<Item> {
  readonly key: SectionKey
  /**
   * `null` for the items without a category, shown last, and for a category
   * not made yet (`newName`).
   */
  readonly category: EditorCategory | null
  /** A category queued library products wait to make, holding only them. */
  readonly newName?: NonEmptyString255
  readonly data: ReadonlyArray<Item>
}

/** Whether a search folded by `foldDiacritics` finds the item, as the list's SQL search did. */
const matchesSearch = (item: EditorItem, term: string): boolean =>
  [item.name, item.internalName, item.sku, item.scanCode].some(
    (field) => field !== null && foldDiacritics(field).includes(term)
  )

/**
 * The catalog editor's sections (catalog/0010): every category in its
 * order, empty ones included, for an item is typed into its category's
 * section, each with its items in theirs, discounts included; then the
 * items without a category (or of a deleted one), shown while it has any or
 * while there are no categories to type into. A search keeps the items whose
 * name, internal name, SKU or scan code holds it, case and diacritics aside,
 * and only the sections left with any.
 *
 * Library products queued for a price (catalog/0011) show in their sections:
 * a category they wait to make (`newCategories`) gets a section of its own
 * after the others, and the uncategorized shows while one of them goes
 * there (`pendingUncategorized`).
 */
export const catalogEditorSections = <Item extends EditorItem>({
  items,
  categories,
  search,
  newCategories = [],
  pendingUncategorized = false,
}: {
  readonly items: ReadonlyArray<Item>
  readonly categories: ReadonlyArray<EditorCategory>
  readonly search: string
  readonly newCategories?: ReadonlyArray<NonEmptyString255>
  readonly pendingUncategorized?: boolean
}): ReadonlyArray<CatalogEditorSection<Item>> => {
  const term = foldDiacritics(search.trim())
  const shown =
    term === "" ? items : items.filter((item) => matchesSearch(item, term))
  const known = new Set(categories.map((category) => category.id))
  const sections = categories.map(
    (category): CatalogEditorSection<Item> => ({
      key: category.id,
      category,
      data: shown.filter((item) => item.categoryId === category.id),
    })
  )
  const uncategorized = shown.filter(
    (item) => item.categoryId === null || !known.has(item.categoryId)
  )
  const pending = newCategories.map(
    (newName): CatalogEditorSection<Item> => ({
      key: newSectionKey(newName),
      category: null,
      newName,
      data: [],
    })
  )
  const all: ReadonlyArray<CatalogEditorSection<Item>> = [
    ...sections,
    ...pending,
    ...(uncategorized.length > 0 ||
    categories.length === 0 ||
    pendingUncategorized
      ? [
          {
            key: "uncategorized" as const,
            category: null,
            data: uncategorized,
          },
        ]
      : []),
  ]
  return term === "" ? all : all.filter((section) => section.data.length > 0)
}

/**
 * `text` without the code a hardware scan just typed at its end: a scan
 * acts, so a focused field it typed into gets back what it held.
 */
export const withoutScan = (text: string, code: string): string =>
  text.endsWith(code) ? text.slice(0, -code.length) : text

/**
 * The item of a section already spelling the name typed in its create row,
 * case, diacritics and surrounding spaces aside: a warning, never a refusal,
 * for two cafés may sell two "Latte" (catalog/0010).
 */
export const sameNameItem = <Item extends { readonly name: string }>(
  items: ReadonlyArray<Item>,
  typed: string
): Item | undefined => {
  const term = foldDiacritics(typed.trim())
  return term === ""
    ? undefined
    : items.find((item) => foldDiacritics(item.name.trim()) === term)
}

/** What a create row does when the merchant submits it from its price or VAT rate. */
export type NewItemSubmit =
  /** Nothing named yet: the cursor goes to the name. */
  | { readonly kind: "name" }
  | { readonly kind: "invalid"; readonly errors: CatalogItemFormErrors }
  | {
      readonly kind: "save"
      readonly values: {
        readonly name: NonEmptyString255
        readonly unitAmount: Integer | null
        readonly taxRateId: TaxRateId | null
      }
    }

/** A price typed with a minus, a hyphen or the minus sign alike. */
const signed = (price: string): boolean => /^\s*[-\u2212]/u.test(price)

/**
 * A create row's submit (catalog/0010): its name, its price typed without a
 * sign in the account's currency (a discount comes only from the full form,
 * catalog/0002) and its VAT rate, judged as the full form judges them
 * (`parseCatalogItemForm`), a zero price needing a VAT rate from a VAT payer
 * (catalog/0001). A price typed with a minus is refused with the way to a
 * discount, the header menu's full form, rather than as one that does not
 * read.
 */
export const newItemSubmit = (
  row: {
    readonly name: string
    readonly price: string
    readonly taxRateId: TaxRateId | typeof NO_OPTION
  },
  context: {
    readonly currency: FiatCurrency
    readonly legalEntity: Pick<LegalEntityRow, "vatPayer"> | undefined
    readonly asksForVatRates: boolean
  }
): NewItemSubmit => {
  if (row.name.trim() === "") return { kind: "name" }
  const parsed = parseCatalogItemForm(
    {
      name: row.name,
      price: row.price,
      description: "",
      internalName: "",
      internalDescription: "",
      sku: "",
      scanCode: "",
    },
    { ...context, taxRateId: row.taxRateId, discount: false }
  )
  return parsed.ok
    ? {
        kind: "save",
        values: {
          name: parsed.value.name,
          unitAmount: parsed.value.price,
          taxRateId: parsed.value.taxRateId,
        },
      }
    : {
        kind: "invalid",
        errors: signed(row.price)
          ? { ...parsed.error, price: "catalog.editor.newItem.discount" }
          : parsed.error,
      }
}
