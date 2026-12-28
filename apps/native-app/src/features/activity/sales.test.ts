import type { BillId } from "@payky/core/modules/bill/bill-types"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { describe, expect, test } from "vitest"
import type { PaymentAttention } from "./payment-attention.ts"
import {
  billPaymentRows,
  billSaleAttention,
  paymentsOfDay,
  resolveSaleFilter,
  type SaleFilterIds,
  saleAsksToAct,
  saleListFilterOf,
  salesOfPage,
} from "./sales.ts"

const billId = (id: string) => id as BillId
const paymentId = (id: string) => id as PaymentId
const payment = (id: string, bill: string | null, minute: number) => ({
  id: paymentId(id),
  billId: bill === null ? null : billId(bill),
  createdAt: `2026-12-17T12:${String(minute).padStart(2, "0")}:00.000Z`,
})

describe("a sale is a bill with its payments, or a payment with no bill", () => {
  test("keeps the page's order and puts a bill's payments under it, oldest first", () => {
    const sales = salesOfPage({
      page: [
        { billId: billId("split"), paymentId: null },
        { billId: null, paymentId: paymentId("keypad") },
        { billId: billId("open"), paymentId: null },
      ],
      bills: [{ id: billId("open") }, { id: billId("split") }],
      payments: [
        payment("card", "split", 7),
        payment("keypad", null, 4),
        payment("cash", "split", 6),
      ],
    })
    expect(
      sales.map((sale) =>
        sale.type === "bill"
          ? [sale.bill.id, sale.payments.map((one) => one.id)]
          : sale.payment.id
      )
    ).toEqual([["split", ["cash", "card"]], "keypad", ["open", []]])
  })

  test("leaves out a sale whose rows are still loading", () => {
    expect(
      salesOfPage({
        page: [
          { billId: billId("new"), paymentId: null },
          { billId: null, paymentId: paymentId("keypad") },
        ],
        bills: [],
        payments: [payment("keypad", null, 4)],
      }).map((sale) => sale.type)
    ).toEqual(["payment"])
  })
})

describe("a sale's row says what its bill and its payments need", () => {
  const awaiting = (elapsedMs: number): PaymentAttention => ({
    type: "awaitingMoney",
    elapsedMs,
    stale: false,
  })

  test("says each thing once, the longest wait for money, and each refund apart", () => {
    const attention = billSaleAttention(
      ["underpaid"],
      [
        {
          id: paymentId("first"),
          attention: [
            awaiting(20 * 60_000),
            { type: "missingDocument" },
            { type: "refunded" },
          ],
        },
        {
          id: paymentId("second"),
          attention: [
            awaiting(5 * 60_000),
            { type: "missingDocument" },
            { type: "refunded" },
          ],
        },
      ]
    )
    expect(attention).toEqual([
      { source: "bill", item: "underpaid" },
      { source: "payment", paymentId: "first", item: awaiting(20 * 60_000) },
      {
        source: "payment",
        paymentId: "first",
        item: { type: "missingDocument" },
      },
      { source: "payment", paymentId: "first", item: { type: "refunded" } },
      { source: "payment", paymentId: "second", item: { type: "refunded" } },
    ])
  })

  test("leaves the bill's coverage to the bill and an attempt that took no money unsaid", () => {
    expect(
      billSaleAttention(
        ["overpaid"],
        [
          {
            id: paymentId("expired"),
            attention: [{ type: "ended", status: "expired" }],
          },
          {
            id: paymentId("paid"),
            attention: [
              { type: "issue", issue: "billOverpaid" },
              { type: "issue", issue: "hasExcessSettlement" },
            ],
          },
        ]
      )
    ).toEqual([
      { source: "bill", item: "overpaid" },
      {
        source: "payment",
        paymentId: "paid",
        item: { type: "issue", issue: "hasExcessSettlement" },
      },
    ])
  })

  test("leaves overpaid out when one payment's duplicate settlement explains it", () => {
    const settledTwice = {
      id: paymentId("twice"),
      attention: [
        { type: "issue", issue: "hasExcessSettlement" },
      ] satisfies ReadonlyArray<PaymentAttention>,
    }
    expect(billSaleAttention(["overpaid"], [settledTwice])).toEqual([
      {
        source: "payment",
        paymentId: "twice",
        item: { type: "issue", issue: "hasExcessSettlement" },
      },
    ])
    expect(
      billSaleAttention(
        ["overpaid"],
        [
          settledTwice,
          {
            id: paymentId("other"),
            attention: [{ type: "issue", issue: "billOverpaid" }],
          },
        ]
      ).map((item) => item.item)
    ).toEqual(["overpaid", { type: "issue", issue: "hasExcessSettlement" }])
  })

  test("asks to act for the amber items only", () => {
    expect(saleAsksToAct({ source: "bill", item: "open" })).toBe(false)
    expect(saleAsksToAct({ source: "bill", item: "underpaid" })).toBe(true)
    expect(
      saleAsksToAct({
        source: "payment",
        paymentId: paymentId("one"),
        item: { type: "refunded" },
      })
    ).toBe(false)
    expect(
      saleAsksToAct({
        source: "payment",
        paymentId: paymentId("one"),
        item: { type: "missingDocument" },
      })
    ).toBe(true)
  })
})

describe("the sales list's filters", () => {
  const ids: SaleFilterIds = {
    missingDocument: [paymentId("undocumented")],
    missingMoney: [],
    refunded: [paymentId("refunded")],
    open: [billId("open")],
    discarded: [billId("discarded")],
  }

  test("opens the notification's undecided documents as Missing document, and an unknown filter as all", () => {
    expect(resolveSaleFilter("undecided")).toBe("missingDocument")
    expect(resolveSaleFilter("discarded")).toBe("discarded")
    expect(resolveSaleFilter("missingMoney")).toBe("missingMoney")
    expect(resolveSaleFilter("unknown")).toBe("all")
    expect(resolveSaleFilter(undefined)).toBe("all")
  })

  test("seeks the payments' filters by their payments and open and discarded by their bills", () => {
    expect(saleListFilterOf("all", ids)).toBeNull()
    expect(saleListFilterOf("refunded", ids)).toEqual({
      payments: ["refunded"],
    })
    expect(saleListFilterOf("open", ids)).toEqual({ bills: ["open"] })
  })
})

describe("a bill's row splits by the payments that took money", () => {
  const paid = (id: string) => ({ id, state: { isVoid: false } })
  const failed = (id: string) => ({ id, state: { isVoid: true } })
  const ids = (rows: ReadonlyArray<{ readonly id: string }>) =>
    rows.map((row) => row.id)

  test("is not split by a failed attempt, which it leaves to the bill's detail", () => {
    // An expired QR, then the card: one payment, "Card" on the row.
    const rows = billPaymentRows([failed("qr"), paid("card")])
    expect(rows.split).toBe(false)
    expect(ids(rows.counted)).toEqual(["card"])
    expect(rows.subRows).toEqual([])
  })

  test("draws a split bill's failed attempts among its payments, and a bill's only attempt", () => {
    expect(
      ids(billPaymentRows([paid("cash"), failed("qr"), paid("card")]).subRows)
    ).toEqual(["cash", "qr", "card"])
    expect(
      billPaymentRows([paid("cash"), failed("qr"), paid("card")]).counted
    ).toHaveLength(2)
    const attempt = billPaymentRows([failed("qr")])
    expect(attempt.split).toBe(false)
    expect(attempt.counted).toEqual([])
    expect(ids(attempt.subRows)).toEqual(["qr"])
    // A payment still waiting for its money counts as one.
    expect(billPaymentRows([paid("cash"), paid("pending")]).split).toBe(true)
  })
})

describe("a day's totals count the payments made that day", () => {
  const day1 = new Date(2026, 11, 16, 23, 50)
  const day2 = new Date(2026, 11, 17, 0, 10)
  const made = (id: string, at: Date) => ({
    id: paymentId(id),
    createdAt: at.toISOString(),
  })
  // A tab opened at 23:50 and paid at 00:10, and a keypad sale on day 1.
  const tab = made("tab", day2)
  const keypad = made("keypad", day1)
  const loaded = new Map([tab, keypad].map((row) => [row.id, row]))
  const since = new Date(2026, 11, 16).getTime()

  test("counts a tab paid after midnight on the day it was paid, not the day it was opened", () => {
    const of = (day: Date) =>
      paymentsOfDay({
        day,
        since,
        made: [tab, keypad],
        loaded,
        dayEndHour: 0,
      })?.map((row) => row.id)
    expect(of(day1)).toEqual(["keypad"])
    expect(of(day2)).toEqual(["tab"])
  })

  test("counts a tab paid before the account's day ends on the day it was opened", () => {
    const of = (day: Date, from: number) =>
      paymentsOfDay({
        day,
        since: from,
        made: [tab, keypad],
        loaded,
        dayEndHour: 4,
      })?.map((row) => row.id)
    const day = new Date(2026, 11, 16)
    const start = new Date(2026, 11, 16, 4).getTime()
    expect(of(day, start)).toEqual(["tab", "keypad"])
    expect(of(new Date(2026, 11, 17), start)).toEqual([])
    expect(of(day, start + 1)).toBeUndefined()
  })

  test("says nothing of a day before the payments read or with a payment not loaded yet", () => {
    expect(
      paymentsOfDay({
        day: new Date(2026, 11, 15, 12),
        since,
        made: [tab, keypad],
        loaded,
        dayEndHour: 0,
      })
    ).toBeNull()
    expect(
      paymentsOfDay({
        day: day2,
        since,
        made: [tab, keypad, made("other", day2)],
        loaded,
        dayEndHour: 0,
      })
    ).toBeNull()
  })
})
