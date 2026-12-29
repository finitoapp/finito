import { testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"
import { createTestDateDep } from "../../testing/date-dep.ts"
import { createEvoluTest } from "../../testing/evolu.ts"
import { evoluTestDeps } from "../../testing/evolu-deps.ts"
import { loadCalculatedBillLineSummaries } from "../bill-line/bill-line-actions.ts"
import { deriveBillSummaryTotal } from "../bill-line/bill-line-utils.ts"
import {
  createCatalogItemAtEnd,
  updateCatalogItem,
} from "../catalog-item/catalog-item-actions.ts"
import { catalogItemByIdQuery } from "../catalog-item/catalog-item-queries.ts"
import type { CatalogItemId } from "../catalog-item/catalog-item-types.ts"
import {
  Integer,
  NonEmptyString255,
  PositiveInteger,
  PositiveNumber,
} from "../shared/schema.ts"
import {
  addCatalogItemToBill,
  appendRemoveBillLine,
  createBill,
  repeatBillLine,
  splitBill,
} from "./bill-actions.ts"

type NewItem = Omit<
  Parameters<typeof createCatalogItemAtEnd>[0],
  "name" | "currency"
>

const setUp = async () => {
  const testEvolu = await createEvoluTest()
  const { evolu } = testEvolu
  const run = testCreateRun({ ...evoluTestDeps(evolu), ...createTestDateDep() })
  const openBill = (displayNumber: number) =>
    run.ok(
      createBill({
        deviceId: null,
        displayNumber: PositiveInteger(displayNumber),
        label: null,
        tableId: null,
        currency: "CZK",
      })
    )
  const billId = await openBill(1)
  const otherBillId = await openBill(2)
  const lines = (id = billId) => run.ok(loadCalculatedBillLineSummaries(id))
  const onlyLine = async () => {
    const [line] = await lines()
    if (line === undefined) throw new Error("The bill has no line.")
    return line
  }
  return {
    evolu,
    item: (name: string, values: NewItem) =>
      run.orThrow(
        createCatalogItemAtEnd({
          name: NonEmptyString255(name),
          currency: "CZK",
          ...values,
        })
      ),
    change: (
      id: CatalogItemId,
      values: Omit<Parameters<typeof updateCatalogItem>[0], "id">
    ) => run.orThrow(updateCatalogItem({ id, ...values })),
    otherBillId,
    sell: (
      catalogItemId: CatalogItemId,
      quantity: number,
      price?: number,
      id = billId
    ) =>
      run(
        addCatalogItemToBill({
          billId: id,
          deviceId: null,
          catalogItemId,
          quantity: PositiveNumber(quantity),
          expectedDiscount: null,
          typedUnitAmount: price === undefined ? undefined : Integer(price),
        })
      ),
    sellAs: (catalogItemId: CatalogItemId, name: string) =>
      run.orThrow(
        addCatalogItemToBill({
          billId,
          deviceId: null,
          catalogItemId,
          quantity: PositiveNumber(1),
          expectedDiscount: null,
          typedName: NonEmptyString255(name),
        })
      ),
    lines,
    plus: async () =>
      run.orThrow(
        repeatBillLine({
          billId,
          deviceId: null,
          lineSummary: await onlyLine(),
        })
      ),
    minus: async (quantity?: number) =>
      run.orThrow(
        appendRemoveBillLine({
          billId,
          deviceId: null,
          lineSummary: await onlyLine(),
          quantity:
            quantity === undefined ? undefined : PositiveNumber(quantity),
        })
      ),
    moveToOtherBill: async (quantity: number) =>
      run.orThrow(
        splitBill({
          sourceBillId: billId,
          targetBillId: otherBillId,
          items: [
            { id: (await onlyLine()).id, quantity: PositiveNumber(quantity) },
          ],
        })
      ),
    [Symbol.asyncDispose]: async () => {
      await run[Symbol.asyncDispose]()
      await testEvolu[Symbol.asyncDispose]()
    },
  }
}

const tonne = NonEmptyString255("TNE")
const kilogram = NonEmptyString255("KGM")
const nailsPerKilogram = { unitAmount: Integer(900), unit: kilogram }

describe("a price typed at the sale", () => {
  test("is what the line is sold at, and the item keeps its own", async () => {
    await using till = await setUp()
    const soil = await till.item("Soil", {
      unitAmount: Integer(15_000),
      unit: tonne,
      customPrice: 1,
    })

    await till.sell(soil, 3.2, 18_000)

    await expect(till.lines()).resolves.toMatchObject([
      { quantity: 3.2, totalAmount: 57_600 },
    ])
    await expect(
      till.evolu.loadQuery(catalogItemByIdQuery(soil))
    ).resolves.toMatchObject([{ unitAmount: 15_000 }])
  }, 15_000)

  test("makes a line of its own for each price", async () => {
    await using till = await setUp()
    const delivery = await till.item("Delivery", {
      unitAmount: null,
      customPrice: 1,
    })

    await till.sell(delivery, 1, 85_000)
    await till.sell(delivery, 1, 90_000)

    await expect(till.lines()).resolves.toMatchObject([
      { quantity: 1, totalAmount: 85_000 },
      { quantity: 1, totalAmount: 90_000 },
    ])
  }, 15_000)

  test("is refused where the item does not ask, and missed where it has no price", async () => {
    await using till = await setUp()
    const gloves = await till.item("Gloves", { unitAmount: Integer(8_900) })
    const delivery = await till.item("Delivery", {
      unitAmount: null,
      customPrice: 1,
    })

    await expect(till.sell(gloves, 1, 5_000)).resolves.toEqual({
      ok: false,
      error: { type: "CatalogItemPriceQuestionStale", id: gloves },
    })
    await expect(till.sell(delivery, 1)).resolves.toEqual({
      ok: false,
      error: { type: "CatalogItemPriceQuestionStale", id: delivery },
    })
    await expect(till.lines()).resolves.toEqual([])
  }, 15_000)

  test("keeps the sign of the item", async () => {
    await using till = await setUp()
    const discount = await till.item("Discount", {
      unitAmount: Integer(-5_000),
      customPrice: 1,
    })
    const delivery = await till.item("Delivery", {
      unitAmount: null,
      customPrice: 1,
    })

    await expect(till.sell(discount, 1, 8_000)).resolves.toMatchObject({
      error: { type: "CatalogItemPriceSignStale" },
    })
    await expect(till.sell(delivery, 1, -8_000)).resolves.toMatchObject({
      error: { type: "CatalogItemPriceSignStale" },
    })
    await till.sell(discount, 1, -8_000)
    await expect(till.lines()).resolves.toMatchObject([
      { quantity: 1, totalAmount: -8_000 },
    ])
  }, 15_000)
})

describe("a name typed at the sale", () => {
  const repair = "Oprava vozidla dle zakázkového listu č."

  test("is what the line is sold as, and the item keeps its own", async () => {
    await using till = await setUp()
    const id = await till.item(repair, { unitAmount: Integer(250_000) })

    await till.sellAs(id, `${repair} 2026-0123`)
    await till.sell(id, 1)

    await expect(till.lines()).resolves.toMatchObject([
      { name: `${repair} 2026-0123`, totalAmount: 250_000 },
      { name: repair, totalAmount: 250_000 },
    ])
    await expect(
      till.evolu.loadQuery(catalogItemByIdQuery(id))
    ).resolves.toMatchObject([{ name: repair }])
  })

  test("makes a line of its own for each name, and one for the same", async () => {
    await using till = await setUp()
    const id = await till.item(repair, { unitAmount: Integer(250_000) })

    for (const number of ["123", "124", "123"]) {
      await till.sellAs(id, `${repair} ${number}`)
    }

    await expect(till.lines()).resolves.toMatchObject([
      { name: `${repair} 123`, quantity: 2 },
      { name: `${repair} 124`, quantity: 1 },
    ])
  })
})

describe("a line's total", () => {
  test("is rounded once over the whole quantity, however it got there", async () => {
    await using till = await setUp()
    const nails = await till.item("Nails", nailsPerKilogram)

    await till.sell(nails, 0.125)
    await expect(till.lines()).resolves.toMatchObject([
      { quantity: 0.125, totalAmount: 113 },
    ])
    await till.sell(nails, 0.125)
    await expect(till.lines()).resolves.toMatchObject([
      { quantity: 0.25, totalAmount: 225 },
    ])
    await till.minus(0.125)
    await expect(till.lines()).resolves.toMatchObject([
      { quantity: 0.125, totalAmount: 113 },
    ])
  }, 15_000)

  test("joins two weighings of one item", async () => {
    await using till = await setUp()
    const gravel = await till.item("Gravel", {
      unitAmount: Integer(52_000),
      unit: tonne,
    })

    await till.sell(gravel, 2.35)
    await till.sell(gravel, 1.8)

    await expect(till.lines()).resolves.toMatchObject([
      { quantity: 4.15, totalAmount: 215_800 },
    ])
  }, 15_000)

  test("is rounded for each item on its own", async () => {
    await using till = await setUp()
    await till.sell(await till.item("Nails", nailsPerKilogram), 0.125)
    await till.sell(await till.item("Screws", nailsPerKilogram), 0.125)

    const lines = await till.lines()
    expect(lines.map((line) => line.totalAmount)).toEqual([113, 113])
    expect(deriveBillSummaryTotal(lines)).toBe(226)
  }, 15_000)

  test("rounds a discount away from zero as it does goods", async () => {
    await using till = await setUp()
    const discount = await till.item("Discount", {
      unitAmount: Integer(-900),
      unit: kilogram,
    })

    await till.sell(discount, 0.125)
    await expect(till.lines()).resolves.toMatchObject([{ totalAmount: -113 }])
    await till.sell(discount, 0.125)
    await expect(till.lines()).resolves.toMatchObject([{ totalAmount: -225 }])
  }, 15_000)

  test("is rounded again on both bills of a split", async () => {
    await using till = await setUp()
    const nails = await till.item("Nails", nailsPerKilogram)
    await till.sell(nails, 0.25)
    await till.sell(nails, 0.125, undefined, till.otherBillId)

    await till.moveToOtherBill(0.125)

    await expect(till.lines()).resolves.toMatchObject([
      { quantity: 0.125, totalAmount: 113 },
    ])
    await expect(till.lines(till.otherBillId)).resolves.toMatchObject([
      { quantity: 0.25, totalAmount: 225 },
    ])
  }, 15_000)
})

describe("a quantity the unit cannot hold", () => {
  test("is refused at the sale, half a piece as a fourth decimal", async () => {
    await using till = await setUp()
    const brush = await till.item("Brush", { unitAmount: Integer(4_900) })
    const nails = await till.item("Nails", nailsPerKilogram)

    for (const sale of [till.sell(brush, 1.5), till.sell(nails, 0.0004)]) {
      await expect(sale).resolves.toMatchObject({
        ok: false,
        error: { type: "UnitQuantityInvalid" },
      })
    }
    await expect(till.lines()).resolves.toEqual([])
  }, 15_000)
})

describe("plus and minus on a line", () => {
  test("both move by 1 once the item sells in another unit", async () => {
    await using till = await setUp()
    const sand = await till.item("Sand", { unitAmount: Integer(39_000) })
    await till.sell(sand, 2)
    await till.change(sand, {
      unit: tonne,
      unitQuantity: PositiveNumber(2.35),
    })

    await till.plus()
    await expect(till.lines()).resolves.toMatchObject([{ quantity: 3 }])
    await till.minus()
    await expect(till.lines()).resolves.toMatchObject([{ quantity: 2 }])
  }, 15_000)

  test("plus repeats the price typed for it", async () => {
    await using till = await setUp()
    const delivery = await till.item("Delivery", {
      unitAmount: null,
      customPrice: 1,
    })
    await till.sell(delivery, 1, 85_000)

    await till.plus()

    await expect(till.lines()).resolves.toMatchObject([
      { quantity: 2, totalAmount: 170_000 },
    ])
  }, 15_000)

  test("plus repeats the name typed for it", async () => {
    await using till = await setUp()
    const cake = await till.item("Dort", { unitAmount: Integer(60_000) })
    await till.sellAs(cake, "Dort s nápisem Anna")

    await till.plus()

    await expect(till.lines()).resolves.toMatchObject([
      { name: "Dort s nápisem Anna", quantity: 2, totalAmount: 120_000 },
    ])
  })

  test("both move by the item's quantity, minus by the rest when less is left", async () => {
    await using till = await setUp()
    const cement = await till.item("Cement", {
      unitAmount: Integer(640),
      unit: kilogram,
      unitQuantity: PositiveNumber(25),
    })
    await till.sell(cement, 10)

    await till.plus()
    await expect(till.lines()).resolves.toMatchObject([
      { quantity: 35, totalAmount: 22_400 },
    ])
    await till.minus()
    await expect(till.lines()).resolves.toMatchObject([
      { quantity: 10, totalAmount: 6_400 },
    ])
    await till.minus()
    await expect(till.lines()).resolves.toEqual([])
  }, 15_000)
})
