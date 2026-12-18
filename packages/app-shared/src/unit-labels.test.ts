import { expect, test } from "vitest"
import { paykyBrand } from "./brand.ts"
import { createTranslate } from "./i18n/translate.ts"
import {
  lineQuantity,
  linesQuantity,
  nameWithQuantity,
  quantitiesWithUnits,
  quantityWithUnit,
  unitOptions,
} from "./unit-labels.ts"

const t = createTranslate("cs", paykyBrand)

test("a quantity reads with its unit in the app's language", () => {
  const weighed = { quantity: 2.35, unit: "TNE" }
  expect(quantityWithUnit(weighed, t, "cs")).toBe("2,35 t")
  expect(quantityWithUnit({ quantity: 10, unit: null }, t, "cs")).toBe("10 ks")
  expect(
    quantityWithUnit(
      { quantity: 1.5, unit: "HUR" },
      createTranslate("en", paykyBrand),
      "en"
    )
  ).toBe("1.5 h")
  expect(
    quantitiesWithUnits([{ quantity: 10, unit: null }, weighed], t, "cs")
  ).toBe("10 ks · 2,35 t")
})

test("the unit select starts on pieces and keeps a unit it does not know", () => {
  const labels = (unit: string | null) =>
    unitOptions(unit, t).map(({ label }) => label)
  expect(labels(null)).toEqual([
    "ks",
    "g",
    "kg",
    "t",
    "ml",
    "l",
    "m",
    "m²",
    "m³",
    "hod",
  ])
  expect(labels("KGM")).toEqual(labels(null))
  expect(labels("KWH")).toEqual([...labels(null), "KWH"])
})

test("a line names its unit, pieces keep the bare count", () => {
  const gravelLine = { name: "Kamenivo 4/8", quantity: 2.35, unit: "TNE" }
  const coffees = { name: "Káva", quantity: 3, unit: null }

  expect(lineQuantity(gravelLine, t, "cs")).toBe("2,35 t")
  expect(lineQuantity(coffees, t, "cs")).toBe("3")
  expect(nameWithQuantity(gravelLine, t, "cs")).toBe("2,35 t Kamenivo 4/8")
  expect(nameWithQuantity(coffees, t, "cs")).toBe("3 × Káva")
})

test("the lines of one item add up per unit, without floating-point noise", () => {
  const line = (quantity: number, unit: string | null) => ({ quantity, unit })

  expect(linesQuantity([], t, "cs")).toBe("")
  expect(
    linesQuantity([line(0.1, "TNE"), line(0.2, "TNE"), line(2, null)], t, "cs")
  ).toBe("0,3 t · 2")
})
