import { CatalogCategoryId } from "@payky/core/modules/catalog-category/catalog-category-types"
import { CatalogItemId } from "@payky/core/modules/catalog-item/catalog-item-types"
import {
  FiatCurrencySchema,
  IntegerSchema,
  NonEmptyString255Schema,
} from "@payky/core/modules/shared/schema"
import { describe, expect, test } from "vitest"
import {
  type CatalogCandidate,
  catalogSections,
  suggestCatalogItems,
} from "./catalog-sections.ts"

const name = (value: string) => NonEmptyString255Schema.parse(value)
const soups = CatalogCategoryId.parse("soupsAAAAAAAAAAAAAAAAA")
const mains = CatalogCategoryId.parse("mainsAAAAAAAAAAAAAAAAA")
const item = (
  id: string,
  categoryId: CatalogCategoryId | null,
  unitAmount = 100
): CatalogCandidate => ({
  id: CatalogItemId.parse(`${id}AAAAAAAAAAAAAAAAAAAAA`.slice(0, 22)),
  name: name(id),
  description: null,
  currency: FiatCurrencySchema.parse("CZK"),
  unitAmount: IntegerSchema.parse(unitAmount),
  unit: null,
  customPrice: null,
  libraryProductId: null,
  categoryId,
})

describe("catalogSections", () => {
  test("groups by category in its order, the uncategorized last, without discounts or empty groups", () => {
    const sections = catalogSections(
      [
        item("goulash", mains),
        item("broth", soups),
        item("bread", null),
        item("discount", soups, -50),
        item("orphan", CatalogCategoryId.parse("goneAAAAAAAAAAAAAAAAAA")),
      ],
      [
        { id: soups, name: name("Soups") },
        {
          id: CatalogCategoryId.parse("emptyAAAAAAAAAAAAAAAAA"),
          name: name("Empty"),
        },
        { id: mains, name: name("Mains") },
      ]
    )
    expect(
      sections.map((section) => [
        section.name,
        section.items.map((i) => i.name),
      ])
    ).toEqual([
      ["Soups", ["broth"]],
      ["Mains", ["goulash"]],
      [null, ["bread", "orphan"]],
    ])
  })
})

describe("items an offer leaves out", () => {
  const gloves = { ...item("gloves", mains), internalName: null }
  const mixed = [
    gloves,
    { ...gloves, name: name("gravel"), unit: name("TNE") },
    { ...gloves, name: name("soil"), customPrice: 1 as const },
    { ...gloves, name: name("delivery"), unitAmount: null },
  ]

  test("a whole category adds only pieces at a fixed price", () => {
    const [section] = catalogSections(mixed, [
      { id: mains, name: name("Building") },
    ])

    expect(section?.items.map((i) => i.name)).toEqual(["gloves"])
  })

  test("typing their name suggests none of them", () => {
    const suggested = mixed.flatMap((typed) =>
      suggestCatalogItems(mixed, typed.name)
    )

    expect(suggested.map((i) => i.name)).toEqual(["gloves"])
  })
})

describe("suggestCatalogItems", () => {
  test("matches the name or internal name without case or diacritics, the name's start first, discounts out", () => {
    const named = (value: string, internalName: string | null = null) => ({
      ...item(value.replace(/\W/g, ""), null),
      name: name(value),
      internalName,
    })
    const items = [
      named("Hovězí vývar"),
      named("Vývar s nudlemi"),
      named("Chléb", "vyvarovy chleb"),
      named("Zeleninový vývar"),
      named("Guláš"),
    ]
    const discount = {
      ...named("Vývar zdarma"),
      unitAmount: IntegerSchema.parse(-10),
    }
    expect(
      suggestCatalogItems([...items, discount], " VYVAR ").map((i) => i.name)
    ).toEqual(["Vývar s nudlemi", "Hovězí vývar", "Chléb", "Zeleninový vývar"])
    expect(suggestCatalogItems(items, "vyvar", 2)).toHaveLength(2)
    expect(suggestCatalogItems(items, "  ")).toEqual([])
  })
})
