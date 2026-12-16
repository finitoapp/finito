import { createIdFromString, err, ok } from "@evolu/common"
import {
  type TaxRateId,
  TaxRatePercentage,
} from "@payky/core/modules/tax-rate/tax-rate-types"
import { expect, test } from "vitest"
import {
  changeGeneralItem,
  findGeneralItem,
  moveByOne,
} from "./general-items-edit.ts"

const reduced = createIdFromString<"TaxRate">("reduced") as TaxRateId
const standard = createIdFromString<"TaxRate">("standard") as TaxRateId

const rates = [
  {
    taxRateId: reduced,
    rate: TaxRatePercentage(1200),
    names: ["Jídlo", "Nealkoholické nápoje"],
    isDefault: true,
  },
  {
    taxRateId: standard,
    rate: TaxRatePercentage(2100),
    names: ["Pivo"],
    isDefault: false,
  },
]

test("adding writes the rate's names with the new one last", () => {
  expect(
    changeGeneralItem(rates, { to: { taxRateId: standard, name: " Víno " } })
  ).toEqual(ok([{ id: standard, names: "Pivo, Víno" }]))
})

test("renaming keeps the place, and writing a rate on its defaults writes them", () => {
  expect(
    changeGeneralItem(rates, {
      from: { taxRateId: reduced, index: 0 },
      to: { taxRateId: reduced, name: "Jídlo s sebou" },
    })
  ).toEqual(ok([{ id: reduced, names: "Jídlo s sebou, Nealkoholické nápoje" }]))
})

test("moving to another rate writes both", () => {
  expect(
    changeGeneralItem(rates, {
      from: { taxRateId: reduced, index: 1 },
      to: { taxRateId: standard, name: "Nealkoholické nápoje" },
    })
  ).toEqual(
    ok([
      { id: reduced, names: "Jídlo" },
      { id: standard, names: "Pivo, Nealkoholické nápoje" },
    ])
  )
})

test("deleting writes the rate without it, down to none", () => {
  expect(
    changeGeneralItem(rates, { from: { taxRateId: standard, index: 0 } })
  ).toEqual(ok([{ id: standard, names: "" }]))
})

test("an edit that changes nothing writes nothing, so defaults stay", () => {
  expect(
    changeGeneralItem(rates, {
      from: { taxRateId: reduced, index: 0 },
      to: { taxRateId: reduced, name: "Jídlo " },
    })
  ).toEqual(ok([]))
})

test("a name the rate could not keep is refused", () => {
  expect(
    changeGeneralItem(rates, { to: { taxRateId: standard, name: "pivo" } })
  ).toEqual(err({ type: "duplicate" }))
  expect(
    changeGeneralItem(rates, {
      to: { taxRateId: standard, name: "Víno, pivo" },
    })
  ).toEqual(err({ type: "comma" }))
})

test("moveByOne swaps with a neighbour and stops at the ends", () => {
  expect(moveByOne(["a", "b", "c"], 1, -1)).toEqual(["b", "a", "c"])
  expect(moveByOne(["a", "b", "c"], 1, 1)).toEqual(["a", "c", "b"])
  expect(moveByOne(["a", "b"], 0, -1)).toBeUndefined()
  expect(moveByOne(["a", "b"], 1, 1)).toBeUndefined()
})

test("an edited general item is found again by its name, wherever it moved", () => {
  const reordered = [
    { ...rates[0], names: ["Nealkoholické nápoje", "Jídlo"] },
    rates[1],
  ] as typeof rates
  expect(findGeneralItem(reordered, reduced, "Jídlo")).toEqual({
    taxRateId: reduced,
    index: 1,
  })
  expect(findGeneralItem(reordered, reduced, "Pivo")).toBeUndefined()
})
