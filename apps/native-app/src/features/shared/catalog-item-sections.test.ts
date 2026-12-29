import { CatalogCategoryId } from "@payky/core/modules/catalog-category/catalog-category-types"
import { NonEmptyString255Schema } from "@payky/core/modules/shared/schema"
import { describe, expect, test } from "vitest"
import { catalogItemSections } from "./catalog-item-sections.ts"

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
  sections: ReturnType<typeof catalogItemSections<ReturnType<typeof item>>>
) =>
  sections.map((section) => [
    section.category?.name ?? null,
    section.data.map((row) => row.name),
  ])

describe("the catalog editor's sections (catalog/0010)", () => {
  test("lists every category in its order, an empty one included, and the uncategorized last", () => {
    expect(
      sectionNames(
        catalogItemSections({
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
        catalogItemSections({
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
        catalogItemSections({ items: [], categories: [], search: "" })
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
      sectionNames(catalogItemSections({ items, categories, search: term }))
    expect(search(" MLECNA ")).toEqual([["Káva", ["Latte"]]])
    expect(search("roh-1")).toEqual([["Pečivo", ["Rohlík"]]])
    expect(search("859400")).toEqual([["Pečivo", ["Rohlík"]]])
    expect(search("caj")).toEqual([[null, ["Čaj"]]])
    expect(search("nothing")).toEqual([])
  })
})
