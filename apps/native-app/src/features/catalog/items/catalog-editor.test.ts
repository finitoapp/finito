import { sqliteTrue } from "@evolu/common"
import { NO_OPTION } from "@payky/app-shared/inline-edit-codecs"
import { CatalogCategoryId } from "@payky/core/modules/catalog-category/catalog-category-types"
import {
  FiatCurrencySchema,
  NonEmptyString255Schema,
} from "@payky/core/modules/shared/schema"
import type { TaxRateId } from "@payky/core/modules/tax-rate/tax-rate-types"
import { describe, expect, test } from "vitest"
import {
  catalogEditorSections,
  newItemSubmit,
  sameNameItem,
  withoutScan,
} from "./catalog-editor.ts"

const name = (value: string) => NonEmptyString255Schema.parse(value)
const coffee = CatalogCategoryId.parse("coffeeAAAAAAAAAAAAAAAA")
const bakery = CatalogCategoryId.parse("bakeryAAAAAAAAAAAAAAAA")
const item = (
  itemName: string,
  categoryId: CatalogCategoryId | null,
  fields: { internalName?: string; sku?: string; scanCode?: string } = {}
) => ({
  name: itemName,
  internalName: fields.internalName ?? null,
  sku: fields.sku ?? null,
  scanCode: fields.scanCode ?? null,
  categoryId,
})
const categories = [
  { id: coffee, name: name("Káva") },
  { id: bakery, name: name("Pečivo") },
]
const sectionNames = (
  sections: ReturnType<typeof catalogEditorSections<ReturnType<typeof item>>>
) =>
  sections.map((section) => [
    section.category?.name ?? null,
    section.data.map((row) => row.name),
  ])

describe("the catalog editor's sections (catalog/0010)", () => {
  test("lists every category in its order, an empty one included, and the uncategorized last", () => {
    expect(
      sectionNames(
        catalogEditorSections({
          items: [
            item("Latte", coffee),
            item("Sleva", null),
            item("Orphan", CatalogCategoryId.parse("goneAAAAAAAAAAAAAAAAAA")),
            item("Espresso", coffee),
          ],
          categories,
          search: "",
        })
      )
    ).toEqual([
      ["Káva", ["Latte", "Espresso"]],
      ["Pečivo", []],
      [null, ["Sleva", "Orphan"]],
    ])
  })

  test("leaves the uncategorized out while it is empty and there are categories to type into", () => {
    expect(
      sectionNames(
        catalogEditorSections({
          items: [item("Latte", coffee)],
          categories,
          search: "",
        })
      )
    ).toEqual([
      ["Káva", ["Latte"]],
      ["Pečivo", []],
    ])
    expect(
      sectionNames(
        catalogEditorSections({ items: [], categories: [], search: "" })
      )
    ).toEqual([[null, []]])
  })

  test("searches the name, internal name, SKU and scan code, case and diacritics aside, showing only sections that match", () => {
    const items = [
      item("Latte", coffee, { internalName: "Mléčná káva" }),
      item("Rohlík", bakery, { sku: "ROH-1", scanCode: "8594001234567" }),
      item("Čaj", null),
    ]
    const search = (term: string) =>
      sectionNames(catalogEditorSections({ items, categories, search: term }))
    expect(search(" MLECNA ")).toEqual([["Káva", ["Latte"]]])
    expect(search("roh-1")).toEqual([["Pečivo", ["Rohlík"]]])
    expect(search("859400")).toEqual([["Pečivo", ["Rohlík"]]])
    expect(search("caj")).toEqual([[null, ["Čaj"]]])
    expect(search("nothing")).toEqual([])
  })
})

describe("a create row's duplicate warning (catalog/0010)", () => {
  test("finds the section's item of the name typed, case, diacritics and spaces aside", () => {
    const items = [item("Latté", coffee), item("Espresso", coffee)]
    expect(sameNameItem(items, "  latte ")?.name).toBe("Latté")
    expect(sameNameItem(items, "Lungo")).toBeUndefined()
    expect(sameNameItem(items, "  ")).toBeUndefined()
  })
})

describe("a create row's submit (catalog/0010)", () => {
  const context = {
    currency: FiatCurrencySchema.parse("CZK"),
    legalEntity: { vatPayer: sqliteTrue } as const,
    asksForVatRates: false,
  }
  const reduced = "reduced" as TaxRateId

  test("saves a named, priced row with its VAT rate", () => {
    expect(
      newItemSubmit(
        { name: " Latte ", price: "75", taxRateId: reduced },
        context
      )
    ).toEqual({
      kind: "save",
      values: { name: "Latte", unitAmount: 7500, taxRateId: reduced },
    })
  })

  test("sends the cursor to the name while nothing is named", () => {
    expect(
      newItemSubmit({ name: " ", price: "75", taxRateId: reduced }, context)
    ).toEqual({ kind: "name" })
  })

  test("refuses a price that does not read, or a sign, which only the full form's discount sets", () => {
    for (const price of ["", "abc", "10-"])
      expect(
        newItemSubmit({ name: "Latte", price, taxRateId: reduced }, context)
      ).toEqual({
        kind: "invalid",
        errors: { price: "catalog.items.form.price.invalid" },
      })
    // A minus points to the full form's discount.
    for (const price of ["-10", " −10"])
      expect(
        newItemSubmit({ name: "Sleva", price, taxRateId: reduced }, context)
      ).toEqual({
        kind: "invalid",
        errors: { price: "catalog.editor.newItem.discount" },
      })
  })

  test("refuses a zero price without a VAT rate from a VAT payer", () => {
    expect(
      newItemSubmit({ name: "Voda", price: "0", taxRateId: NO_OPTION }, context)
    ).toEqual({
      kind: "invalid",
      errors: { price: "catalog.items.form.price.zeroWithoutTaxRate" },
    })
    expect(
      newItemSubmit({ name: "Voda", price: "0", taxRateId: reduced }, context)
        .kind
    ).toBe("save")
  })

  test("refuses a priced row without a VAT rate on an account that asks for rates", () => {
    const asking = { ...context, asksForVatRates: true }

    expect(
      newItemSubmit(
        { name: "Latte", price: "75", taxRateId: NO_OPTION },
        asking
      )
    ).toEqual({
      kind: "invalid",
      errors: { price: "catalog.items.form.price.withoutTaxRate" },
    })
    expect(
      newItemSubmit(
        { name: "Latte", price: "75", taxRateId: NO_OPTION },
        context
      ).kind
    ).toBe("save")
  })
})

describe("a hardware scan in the editor (catalog/0010)", () => {
  test("takes the code it typed back out of a field", () => {
    expect(withoutScan("458594001234567", "8594001234567")).toBe("45")
    expect(withoutScan("8594001234567", "8594001234567")).toBe("")
    // A field the scan did not type into keeps what it holds.
    expect(withoutScan("Latte", "8594001234567")).toBe("Latte")
  })
})
