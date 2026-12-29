import { sqliteTrue } from "@evolu/common"
import type { CatalogItemRow } from "@payky/core/modules/catalog-item/catalog-item"
import { describe, expect, test } from "vitest"
import {
  prefilledAnswer,
  quantityQuestion,
  readAnswer,
  saleQuestion,
} from "./sale-question.ts"

const item = (columns: Partial<Record<keyof CatalogItemRow, unknown>>) =>
  ({
    name: "Item",
    currency: "CZK",
    unitAmount: null,
    unit: null,
    unitQuantity: null,
    customPrice: null,
    customUnitQuantity: null,
    customName: null,
    ...columns,
  }) as CatalogItemRow

const asked = (catalogItem: CatalogItemRow) => {
  const question = saleQuestion(catalogItem)
  if (question === null) throw new Error("The till asks nothing")
  return question
}

const soil = item({
  unitAmount: 15_000,
  unit: "TNE",
  unitQuantity: 3,
  customPrice: sqliteTrue,
  customUnitQuantity: sqliteTrue,
})

const repair = item({
  name: "Oprava dle listu č.",
  unitAmount: 80_000,
  customName: sqliteTrue,
})

describe("what the till asks for", () => {
  test("nothing for an item with a price, a free one included", () => {
    expect(saleQuestion(item({ unitAmount: 640, unit: "KGM" }))).toBeNull()
    expect(saleQuestion(item({ unitAmount: 0 }))).toBeNull()
  })

  test("the price of an item without one, its switch on or off", () => {
    for (const customPrice of [null, sqliteTrue]) {
      expect(saleQuestion(item({ customPrice }))).toMatchObject({
        asksPrice: true,
        asksQuantity: false,
      })
    }
  })

  test("both in one question", () => {
    expect(saleQuestion(soil)).toMatchObject({
      asksPrice: true,
      asksQuantity: true,
    })
  })

  test("the name alone at a fixed price, and with the other two", () => {
    expect(saleQuestion(repair)).toMatchObject({
      asksName: true,
      asksPrice: false,
      asksQuantity: false,
    })
    expect(
      saleQuestion(item({ ...soil, customName: sqliteTrue }))
    ).toMatchObject({ asksName: true, asksPrice: true, asksQuantity: true })
  })

  test("a typed quantity of an item named at the sale asks its name too", () => {
    expect(quantityQuestion(repair)).toMatchObject({
      asksName: true,
      asksQuantity: true,
    })
  })

  test("a typed quantity of an item priced at the sale asks its price too", () => {
    expect(quantityQuestion(item({}))).toMatchObject({
      asksPrice: true,
      asksQuantity: true,
    })
  })
})

describe("the answer", () => {
  test("starts on what the item stores", () => {
    expect(prefilledAnswer(asked(soil), "cs")).toEqual({
      name: "Item ",
      price: "150",
      quantity: "3",
    })
    expect(
      prefilledAnswer(
        asked(item({ unitAmount: 1250, customPrice: sqliteTrue })),
        "cs"
      )
    ).toMatchObject({ price: "12,50", quantity: "" })
  })

  test("starts on 1 when the stored quantity does not fit the unit", () => {
    const merged = item({ unitAmount: 120, unitQuantity: 2.5 })
    expect(prefilledAnswer(quantityQuestion(merged), "cs").quantity).toBe("1")
  })

  test("sells at the typed price and quantity", () => {
    expect(
      readAnswer(asked(soil), { name: "", price: "180", quantity: "3,2" }).sale
    ).toEqual({ quantity: 3.2, typedUnitAmount: 18_000, total: 57_600 })
  })

  test("a number of pieces at the stored price types no price", () => {
    const screws = item({ unitAmount: 120, customUnitQuantity: sqliteTrue })
    expect(
      readAnswer(asked(screws), { name: "", price: "1,20", quantity: "250" })
        .sale
    ).toEqual({ quantity: 250, typedUnitAmount: undefined, total: 30_000 })
  })

  test("nothing can be sold while the price or the quantity is empty", () => {
    for (const text of [
      { name: "", price: "", quantity: "3" },
      { name: "", price: "150", quantity: "" },
    ]) {
      expect(readAnswer(asked(soil), text)).toEqual({
        priceError: null,
        quantityError: null,
        sale: null,
      })
    }
  })

  test("sells under the item's name with what was typed after it", () => {
    const question = asked(repair)
    const text = prefilledAnswer(question, "cs")
    expect(
      readAnswer(question, { ...text, name: `${text.name}2026-0123` }).sale
    ).toMatchObject({
      typedName: "Oprava dle listu č. 2026-0123",
      typedUnitAmount: undefined,
      total: 80_000,
    })
    expect(readAnswer(question, text).sale).toMatchObject({
      typedName: repair.name,
    })
  })

  test("nothing can be sold under an empty name", () => {
    const question = asked(repair)
    const text = prefilledAnswer(question, "cs")
    for (const name of ["", "  "]) {
      expect(readAnswer(question, { ...text, name }).sale).toBeNull()
    }
  })

  test("a total too large to hold cannot be sold", () => {
    const boards = item({ unitAmount: 52_000, customUnitQuantity: sqliteTrue })
    expect(
      readAnswer(asked(boards), {
        name: "",
        price: "",
        quantity: "8594001234567",
      }).sale
    ).toBeNull()
  })

  test("says what is wrong with the quantity", () => {
    expect(
      readAnswer(asked(soil), { name: "", price: "150", quantity: "1,2345" })
    ).toMatchObject({ quantityError: "quantity.error.decimals", sale: null })
  })

  test("an item takes a typed price of zero", () => {
    expect(
      readAnswer(asked(item({})), { name: "", price: "0", quantity: "" }).sale
    ).toMatchObject({ typedUnitAmount: 0, total: 0 })
  })

  test("a discount takes off the amount typed without a sign, above zero", () => {
    const discount = asked(
      item({ unitAmount: -5_000, customPrice: sqliteTrue })
    )
    expect(prefilledAnswer(discount, "cs").price).toBe("50")
    expect(
      readAnswer(discount, { name: "", price: "80", quantity: "" }).sale
    ).toMatchObject({ typedUnitAmount: -8_000, total: -8_000 })
    expect(
      readAnswer(discount, { name: "", price: "0", quantity: "" })
    ).toMatchObject({
      priceError: "catalog.items.form.price.discountInvalid",
      sale: null,
    })
  })
})
