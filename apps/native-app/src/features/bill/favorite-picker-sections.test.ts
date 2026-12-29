import { CatalogCategoryId } from "@payky/core/modules/catalog-category/catalog-category-types"
import { expect, test } from "vitest"
import { favoritePickerSections } from "./favorite-picker-sections.ts"

const coffee = CatalogCategoryId.parse("coffeeAAAAAAAAAAAAAAAA")
const bakery = CatalogCategoryId.parse("bakeryAAAAAAAAAAAAAAAA")
const deleted = CatalogCategoryId.parse("goneAAAAAAAAAAAAAAAAAA")
const item = (name: string, categoryId: CatalogCategoryId | null) => ({
  name,
  internalName: null,
  sku: `SKU-${name}`,
  scanCode: null,
  categoryId,
})
const sections = (search: string) =>
  favoritePickerSections({
    items: [
      item("Sleva", null),
      item("Rohlík", bakery),
      item("Latte", coffee),
      item("Sirup", deleted),
      item("Espresso", coffee),
    ],
    categories: [
      { id: coffee, name: "Káva" },
      { id: bakery, name: "Pečivo" },
    ],
    search,
  }).map((section) => [section.name, section.data.map((row) => row.name)])

test("the picker's items stand by category, the ones without a live category last", () => {
  expect(sections("")).toEqual([
    ["Káva", ["Latte", "Espresso"]],
    ["Pečivo", ["Rohlík"]],
    [null, ["Sleva", "Sirup"]],
  ])
})

test("a search ignores case and diacritics and leaves out the groups without a match", () => {
  expect(sections(" ROHLIK ")).toEqual([["Pečivo", ["Rohlík"]]])
  expect(sections("sku-latte")).toEqual([["Káva", ["Latte"]]])
  expect(sections("čaj")).toEqual([])
})
