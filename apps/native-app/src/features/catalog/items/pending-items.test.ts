import { NO_OPTION } from "@payky/app-shared/inline-edit-codecs"
import { findLibraryProduct } from "@payky/core/integrations/product-library/product-library-utils"
import { CatalogCategoryId } from "@payky/core/modules/catalog-category/catalog-category-types"
import { NonEmptyString255Schema } from "@payky/core/modules/shared/schema"
import {
  TaxRateId,
  TaxRatePercentage,
} from "@payky/core/modules/tax-rate/tax-rate-types"
import { testProductLibrary } from "@payky/core/testing/product-library"
import { describe, expect, test } from "vitest"
import { catalogItemSections } from "../../shared/catalog-item-sections.ts"
import {
  dropPendingItems,
  nextMissingPrice,
  type PendingItem,
  pendingDestination,
  pendingItemOf,
  pendingNewCategories,
  pendingSectionKey,
  queuePendingItem,
  relatedAfterSave,
  relatedChips,
  settledPendingCategory,
  typingSection,
  updatePendingItem,
} from "./pending-items.ts"

const name = (value: string) => NonEmptyString255Schema.parse(value)
const coffee = CatalogCategoryId.parse("coffeeAAAAAAAAAAAAAAAA")
const kava = CatalogCategoryId.parse("kavaAAAAAAAAAAAAAAAAAA")
const categories = [{ id: coffee, name: name("Káva") }]
const pending = (
  id: string,
  fields: Partial<Omit<PendingItem, "libraryProductId">> = {}
): PendingItem => ({
  libraryProductId: name(id),
  name: name(id),
  category: { kind: "none" },
  price: "",
  taxRateId: NO_OPTION,
  ...fields,
})
const ids = (queue: ReadonlyArray<PendingItem>) =>
  queue.map((item) => item.libraryProductId)

describe("library products queued for a price (catalog/0011)", () => {
  test("queues a product once, and never one the catalog has", () => {
    const queue = queuePendingItem([], pending("lungo"), new Set())
    expect(ids(queue)).toEqual(["lungo"])
    expect(queuePendingItem(queue, pending("lungo"), new Set())).toBe(queue)
    expect(
      queuePendingItem(queue, pending("espresso"), new Set(["espresso"]))
    ).toBe(queue)
    expect(
      ids(queuePendingItem(queue, pending("tonic"), new Set(["espresso"])))
    ).toEqual(["lungo", "tonic"])
  })

  test("drops one row, those a starter pack added, or all", () => {
    const queue = [pending("lungo"), pending("tonic"), pending("kofola")]
    expect(ids(dropPendingItems(queue, new Set(["tonic"])))).toEqual([
      "lungo",
      "kofola",
    ])
    expect(dropPendingItems(queue, new Set(ids(queue)))).toEqual([])
  })

  test("keeps a row's typed price and chosen VAT rate", () => {
    const queue = updatePendingItem(
      [pending("lungo"), pending("tonic")],
      "tonic",
      { price: "45" }
    )
    expect(queue.map((item) => item.price)).toEqual(["", "45"])
  })

  test("goes on to the next row still missing a price, wrapping round", () => {
    const shown = [
      pending("lungo", { price: "45" }),
      pending("tonic"),
      pending("kofola", { price: "39" }),
      pending("limonada"),
    ]
    expect(nextMissingPrice(shown, "tonic")?.libraryProductId).toBe("limonada")
    expect(nextMissingPrice(shown, "limonada")?.libraryProductId).toBe("tonic")
    expect(nextMissingPrice(shown, "kofola")?.libraryProductId).toBe("limonada")
    expect(
      nextMissingPrice(
        [pending("lungo"), pending("tonic", { price: "1" })],
        "lungo"
      )
    ).toBeUndefined()
  })

  test("sends a product to the section whose create row has the cursor and something typed", () => {
    expect(
      pendingDestination({
        focusedRow: { section: { kind: "existing", id: kava }, typed: true },
        categories,
        libraryCategoryName: "Nealko",
      })
    ).toEqual({ kind: "existing", id: kava })
    expect(
      pendingDestination({
        focusedRow: { section: { kind: "none" }, typed: true },
        categories,
        libraryCategoryName: "Káva",
      })
    ).toEqual({ kind: "none" })
  })

  test("leaves a product to its library category while the row with the cursor is empty", () => {
    const row = { section: { kind: "none" }, typed: false } as const
    expect(typingSection(row)).toBeUndefined()
    expect(typingSection(null)).toBeUndefined()
    expect(typingSection({ ...row, typed: true })).toEqual({ kind: "none" })
    expect(
      pendingDestination({
        focusedRow: row,
        categories,
        libraryCategoryName: "Káva",
      })
    ).toEqual({ kind: "existing", id: coffee })
  })

  test("else to the merchant's category of the library category's name, diacritics aside, else a new one", () => {
    for (const spelling of ["Káva", " káva ", "Kava"])
      expect(
        pendingDestination({
          focusedRow: null,
          categories: [{ id: coffee, name: spelling }],
          libraryCategoryName: "Káva",
        })
      ).toEqual({ kind: "existing", id: coffee })
    // An exact spelling wins over one without diacritics.
    expect(
      pendingDestination({
        focusedRow: null,
        categories: [
          { id: kava, name: "Kava" },
          { id: coffee, name: "Káva" },
        ],
        libraryCategoryName: "Káva",
      })
    ).toEqual({ kind: "existing", id: coffee })
    expect(
      pendingDestination({
        focusedRow: null,
        categories,
        libraryCategoryName: "Nealko",
      })
    ).toEqual({ kind: "new", name: "Nealko" })
    expect(
      pendingDestination({
        focusedRow: null,
        categories,
        libraryCategoryName: undefined,
      })
    ).toEqual({ kind: "none" })
  })

  test("shows a row for a category not made yet in a section of its own, until one spells it", () => {
    const nealko = pending("tonic", {
      category: { kind: "new", name: name("Nealko") },
    })
    const queue = [
      nealko,
      pending("kofola", { category: { kind: "new", name: name("Nealko") } }),
      pending("lungo", { category: { kind: "existing", id: coffee } }),
      pending("orphan", {
        category: {
          kind: "existing",
          id: CatalogCategoryId.parse("goneAAAAAAAAAAAAAAAAAA"),
        },
      }),
    ]
    expect(pendingNewCategories(queue, categories)).toEqual(["Nealko"])
    expect(queue.map((item) => pendingSectionKey(item, categories))).toEqual([
      "new:Nealko",
      "new:Nealko",
      coffee,
      "uncategorized",
    ])
    expect(
      catalogItemSections({
        items: [],
        categories,
        search: "",
        newCategories: pendingNewCategories(queue, categories),
        pendingUncategorized: true,
      }).map(({ key, newName }) => [key, newName])
    ).toEqual([
      [coffee, undefined],
      ["new:Nealko", "Nealko"],
      ["uncategorized", undefined],
    ])
    // The first row saved made the category: the rest land in it.
    const made = [...categories, { id: kava, name: "nealko" }]
    expect(pendingNewCategories(queue, made)).toEqual([])
    expect(pendingSectionKey(nealko, made)).toBe(kava)
    expect(settledPendingCategory(nealko.category, made)).toEqual({
      kind: "existing",
      id: kava,
    })
  })
})

describe("a library item's related products in the editor (catalog/0012)", () => {
  const library = testProductLibrary
  const product = (id: string) => {
    const found = findLibraryProduct(library, id)
    if (found === undefined) throw new Error(id)
    return found
  }
  const item = (
    id: string,
    libraryProductId: string | null,
    categoryId: CatalogCategoryId | null = coffee
  ) => ({ id, libraryProductId, categoryId })
  const chipIds = (offer: ReturnType<typeof relatedChips>) =>
    offer?.chips.map((chip) => chip.product.id)

  test("offers up to five related products in the library's order, leaving out retired and unknown ones", () => {
    const offer = relatedChips({
      library,
      saved: "item-1",
      items: [item("item-1", "espresso")],
      queue: [],
      categories,
      language: "en",
    })
    // Espresso lists cappuccino, irish-coffee (retired), flat-white,
    // ristretto (unknown), americano and cafe-latte.
    expect(chipIds(offer)).toEqual([
      "cappuccino",
      "flat-white",
      "americano",
      "cafe-latte",
    ])
    expect(offer?.section).toBe(coffee)
  })

  test("leaves out the products the catalog has and those queued, and offers nothing once none is left", () => {
    expect(
      chipIds(
        relatedChips({
          library,
          saved: "item-1",
          items: [item("item-1", "espresso"), item("item-2", "americano")],
          queue: [pending("cappuccino")],
          categories,
          language: "en",
        })
      )
    ).toEqual(["flat-white", "cafe-latte"])
    expect(
      chipIds(
        relatedChips({
          library,
          saved: "item-1",
          items: [item("item-1", "espresso"), item("item-2", "americano")],
          queue: [
            pending("cappuccino"),
            pending("flat-white"),
            pending("cafe-latte"),
          ],
          categories,
          language: "en",
        })
      )
    ).toEqual([])
    // An item not from a library product this library knows offers none.
    expect(
      chipIds(
        relatedChips({
          library,
          saved: "item-1",
          items: [item("item-1", "ristretto")],
          queue: [],
          categories,
          language: "en",
        })
      )
    ).toEqual([])
  })

  test("waits for the saved item to reach the catalog", () => {
    expect(
      relatedChips({
        library,
        saved: "item-1",
        items: [],
        queue: [],
        categories,
        language: "en",
      })
    ).toBeUndefined()
  })

  test("queues a chip in the saved item's category when the library files both together, else where a library pick goes", () => {
    const offer = relatedChips({
      library,
      saved: "item-1",
      // The merchant files the library's coffees under "Drinks".
      items: [item("item-1", "cappuccino", kava)],
      queue: [],
      categories: [...categories, { id: kava, name: "Drinks" }],
      language: "en",
    })
    expect(
      offer?.chips.map((chip) => [chip.product.id, chip.category])
    ).toEqual([
      ["cafe-latte", { kind: "existing", id: kava }],
      ["flat-white", { kind: "existing", id: kava }],
      ["espresso", { kind: "existing", id: kava }],
      ["croissant", { kind: "new", name: "Breakfast and pastry" }],
    ])
    // An uncategorized item lets the library decide: its "Coffee" is new
    // here, the merchant's category being "Káva".
    const uncategorized = relatedChips({
      library,
      saved: "item-1",
      items: [item("item-1", "espresso", null)],
      queue: [],
      categories,
      language: "cs",
    })
    expect(uncategorized?.section).toBe("uncategorized")
    expect(uncategorized?.chips[0]?.category).toEqual({
      kind: "existing",
      id: coffee,
    })
  })

  test("follows the library item saved last, and keeps the chips for an item typed without the library", () => {
    expect(
      relatedAfterSave(null, { id: "item-1", libraryProductId: "espresso" })
    ).toBe("item-1")
    expect(
      relatedAfterSave("item-1", {
        id: "item-2",
        libraryProductId: "cappuccino",
      })
    ).toBe("item-2")
    expect(
      relatedAfterSave("item-1", { id: "item-3", libraryProductId: null })
    ).toBe("item-1")
  })

  test("queues a chip named in the device's language, at the library's VAT for the country, never priced", () => {
    const reduced = TaxRateId.parse("reducedAAAAAAAAAAAAAAA")
    const standard = TaxRateId.parse("standardAAAAAAAAAAAAAA")
    const taxRates = [
      { id: reduced, rate: TaxRatePercentage(1200), deactivatedAt: null },
    ]
    expect(
      pendingItemOf({
        product: product("irish-coffee"),
        category: { kind: "existing", id: coffee },
        language: "cs",
        country: "CZ",
        taxRates,
        defaultTaxRateId: standard,
      })
    ).toEqual({
      libraryProductId: "irish-coffee",
      name: "Irská káva",
      category: { kind: "existing", id: coffee },
      price: "",
      // The account has no 21 % rate: its default.
      taxRateId: standard,
    })
    expect(
      pendingItemOf({
        product: product("espresso"),
        category: { kind: "none" },
        language: "en",
        country: "CZ",
        taxRates,
        defaultTaxRateId: standard,
      }).taxRateId
    ).toBe(reduced)
  })
})
