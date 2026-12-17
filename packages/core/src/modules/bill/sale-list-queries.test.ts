import { sqliteQueryStringToSqliteQuery } from "@evolu/common"
import { describe, expect, test } from "vitest"
import { createTestAppEvolu } from "../../evolu/client.ts"
import { setupRunWithEvoluDeps } from "../../runtime/node-evolu.ts"
import { awaitingMoneyWindowDays } from "../payment/payment-links-queries.ts"
import { paymentsOfSalesQuery } from "../payment/payment-queries.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import { TimestampMs } from "../shared/schema.ts"
import { billsAmongQuery, lastBillDisplayNumberQuery } from "./bill-queries.ts"
import type { BillId } from "./bill-types.ts"
import {
  discardedSaleBillIdsQuery,
  openSaleBillIdsQuery,
  saleListPageQuery,
  salePaymentsSinceQuery,
} from "./sale-list-queries.ts"

const paymentId = (id: string) => id as PaymentId
const billId = (id: string) => id as BillId
const minute = 60_000
const start = Date.UTC(2026, 11, 17, 8)
const at = (minutes: number) => new Date(start + minutes * minute).toISOString()
const now = TimestampMs(start + 60 * minute)

/**
 * An in-memory app database with a morning of sales, oldest first: an empty
 * bill (nothing on it, no name, no payment), a bill whose one item was taken
 * off again, a named bar tab with nothing on it yet, a keypad payment, a
 * bill paid by two payments, a discarded bill and an open one.
 */
const setupSales = async () => {
  const setup = await setupRunWithEvoluDeps("memory")
  const evolu = await setup.run.ok(createTestAppEvolu())
  await evolu.loadQuery(lastBillDisplayNumberQuery) // creates the schema
  const exec = (sql: string, parameters: ReadonlyArray<unknown>) =>
    setup.sqlite.exec({ sql: sql as never, parameters: parameters as never })
  const bill = (
    id: string,
    minutes: number,
    fields: { label?: string; canceledAt?: number; closedAt?: number } = {}
  ) =>
    exec(
      `insert into bill (id, createdAt, updatedAt, ownerId, displayNumber, currency, label, canceledAt, closedAt) values (?, ?, ?, 'owner', ?, 'CZK', ?, ?, ?)`,
      [
        id,
        at(minutes),
        at(minutes),
        minutes + 1,
        fields.label ?? null,
        fields.canceledAt ?? null,
        fields.closedAt ?? null,
      ]
    )
  const line = (billId: string, minutes: number, kind: "add" | "remove") =>
    exec(
      `insert into billLine (id, createdAt, updatedAt, ownerId, billId, itemId, type, kind, quantity, totalAmount) values (?, ?, ?, 'owner', ?, 'item', 'catalogItem', ?, 1, 100)`,
      [`${billId}-${kind}-${minutes}`, at(minutes), at(minutes), billId, kind]
    )
  const payment = (id: string, minutes: number, billId: string | null) =>
    exec(
      `insert into payment (id, createdAt, updatedAt, ownerId, billId, amount, currency, tipAmount) values (?, ?, ?, 'owner', ?, 100, 'CZK', 0)`,
      [id, at(minutes), at(minutes), billId]
    )

  bill("empty", 0)
  bill("emptied", 1)
  line("emptied", 1, "add")
  line("emptied", 2, "remove")
  bill("tab", 3, { label: "Pavel" })
  payment("keypad", 4, null)
  bill("split", 5, { closedAt: start })
  line("split", 5, "add")
  payment("split-cash", 6, "split")
  payment("split-card", 7, "split")
  bill("discarded", 8, { canceledAt: start })
  line("discarded", 8, "add")
  bill("open", 9)
  line("open", 9, "add")

  return {
    evolu,
    sqlite: setup.sqlite,
    [Symbol.asyncDispose]: async () => {
      await evolu[Symbol.asyncDispose]()
      await setup[Symbol.asyncDispose]()
    },
  }
}

const saleIds = (
  rows: ReadonlyArray<{ billId: string | null; paymentId: string | null }>
) => rows.map((row) => row.billId ?? row.paymentId)

describe("Finito's sales list", () => {
  test("pages bills and payments without a bill as one list, newest first, empty bills left out", async () => {
    await using sales = await setupSales()
    const { evolu } = sales

    expect(saleIds(await evolu.loadQuery(saleListPageQuery(10, null)))).toEqual(
      ["open", "discarded", "split", "keypad", "tab"]
    )
    expect(saleIds(await evolu.loadQuery(saleListPageQuery(3, null)))).toEqual([
      "open",
      "discarded",
      "split",
    ])
  })

  test("keeps the sales with one of a filter's payments, or only its bills", async () => {
    await using sales = await setupSales()
    const { evolu } = sales

    expect(
      saleIds(
        await evolu.loadQuery(
          saleListPageQuery(10, {
            payments: ["split-card", "keypad"].map(paymentId),
          })
        )
      )
    ).toEqual(["split", "keypad"])
    expect(
      saleIds(
        await evolu.loadQuery(
          saleListPageQuery(10, {
            bills: ["tab", "empty"].map(billId),
          })
        )
      )
    ).toEqual(["tab"])
  })

  test("finds the open bills and those discarded in the last 40 days that are not empty", async () => {
    await using sales = await setupSales()
    const { evolu } = sales
    // A bill with an item discarded a day before the window.
    const longAgo = start - (awaitingMoneyWindowDays + 1) * 86_400_000
    sales.sqlite.exec({
      sql: `insert into bill (id, createdAt, updatedAt, ownerId, displayNumber, currency, canceledAt) values ('longAgo', ?, ?, 'owner', 99, 'CZK', ?)` as never,
      parameters: [
        new Date(longAgo).toISOString(),
        new Date(longAgo).toISOString(),
        longAgo,
      ] as never,
    })
    sales.sqlite.exec({
      sql: `insert into billLine (id, createdAt, updatedAt, ownerId, billId, itemId, type, kind, quantity, totalAmount) values ('longAgo-line', ?, ?, 'owner', 'longAgo', 'item', 'catalogItem', 'add', 1, 100)` as never,
      parameters: [
        new Date(longAgo).toISOString(),
        new Date(longAgo).toISOString(),
      ] as never,
    })

    expect(
      (await evolu.loadQuery(openSaleBillIdsQuery)).map((row) => row.id).sort()
    ).toEqual(["open", "tab"])
    expect(
      (await evolu.loadQuery(discardedSaleBillIdsQuery(now))).map(
        (row) => row.id
      )
    ).toEqual(["discarded"])
  })

  test("reads a page's bills and every payment of them with the payments without a bill", async () => {
    await using sales = await setupSales()
    const { evolu } = sales

    expect(
      (
        await evolu.loadQuery(billsAmongQuery(["split", "open"].map(billId)))
      ).map((row) => row.id)
    ).toEqual(["open", "split"])
    expect(
      (
        await evolu.loadQuery(
          paymentsOfSalesQuery(["keypad"].map(paymentId), ["split"].map(billId))
        )
      )
        .map((row) => row.id)
        .sort()
    ).toEqual(["keypad", "split-card", "split-cash"])
  })

  test("walks each half's index newest first, so a page costs its length, not the history's", async () => {
    await using sales = await setupSales()
    const plan = (
      query: Parameters<typeof sqliteQueryStringToSqliteQuery>[0]
    ) => {
      const parsed = sqliteQueryStringToSqliteQuery(query)
      return sales.sqlite
        .exec({ ...parsed, sql: `explain query plan ${parsed.sql}` as never })
        .rows.map((row) => String(row.detail))
    }

    const page = plan(saleListPageQuery(21, null))
    expect(page).toContain("SCAN bill USING INDEX bill_createdAt")
    expect(page).toContain(
      "SEARCH payment USING INDEX payment_billId_createdAt (billId=?)"
    )
    expect(page.join("\n")).not.toContain("TEMP B-TREE")

    // A filter seeks its ids: no scan of either table.
    const filtered = plan(
      saleListPageQuery(21, {
        payments: ["keypad"].map(paymentId),
      })
    ).join("\n")
    expect(filtered).not.toMatch(/SCAN (bill|payment)\b/)
    expect(filtered).not.toContain("payment_createdAt")
    expect(plan(discardedSaleBillIdsQuery(now))).toContain(
      "SEARCH bill USING INDEX bill_canceledAt_closedAt (canceledAt>?)"
    )
    // The payments a day's totals count: a seek of the listed days.
    expect(plan(salePaymentsSinceQuery(TimestampMs(start)))).toEqual([
      "SEARCH payment USING INDEX payment_createdAt (createdAt>?)",
    ])
    expect(plan(openSaleBillIdsQuery)).toContain(
      "SEARCH bill USING INDEX bill_canceledAt_closedAt (canceledAt=? AND closedAt=?)"
    )
    const ofSales = plan(
      paymentsOfSalesQuery(["keypad"].map(paymentId), ["split"].map(billId))
    )
    expect(ofSales[0]).toBe(
      "SEARCH payment USING INDEX evolu_payment_id (id=?)"
    )
    expect(ofSales.join("\n")).not.toContain("payment_createdAt")
  })
})
