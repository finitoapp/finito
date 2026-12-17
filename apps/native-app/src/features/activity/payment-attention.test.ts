import type { PaymentHistoryRowState } from "@payky/app-shared/activity-history"
import { describe, expect, test } from "vitest"
import {
  asksToAct,
  paidByMethod,
  paymentAttention,
} from "./payment-attention.ts"

const noIssues = {
  hasCancellationCollision: false,
  hasExcessSettlement: false,
  billUnderpaid: false,
  billOverpaid: false,
}

const state = (
  overrides: Partial<PaymentHistoryRowState> = {}
): PaymentHistoryRowState => ({
  status: "paid",
  hasCancellationCollision: false,
  issueFlags: noIssues,
  isVoid: false,
  ...overrides,
})

const now = new Date("2026-12-17T12:20:00.000Z")
const createdAt = "2026-12-17T12:12:00.000Z"

describe("a payment's row says only what needs attention (navigation/0021)", () => {
  test("says nothing of a paid payment with its money and its document", () => {
    expect(
      paymentAttention({
        state: state(),
        documentMark: undefined,
        refunded: false,
        createdAt,
        now,
      })
    ).toEqual([])
  })

  test("asks for the money, the document and the bill's coverage, and only states a refund", () => {
    const items = paymentAttention({
      state: state({
        status: "pending",
        issueFlags: { ...noIssues, billOverpaid: true },
      }),
      documentMark: "undecided",
      refunded: true,
      createdAt,
      now,
    })
    expect(items).toEqual([
      { type: "awaitingMoney", elapsedMs: 8 * 60_000, stale: false },
      { type: "missingDocument" },
      { type: "issue", issue: "billOverpaid" },
      { type: "refunded" },
    ])
    expect(items.map(asksToAct)).toEqual([true, true, true, false])
  })

  test("names how an ended payment ended and asks nothing of it", () => {
    const items = paymentAttention({
      state: state({ status: "expired", isVoid: true }),
      documentMark: undefined,
      refunded: false,
      createdAt,
      now,
    })
    expect(items).toEqual([{ type: "ended", status: "expired" }])
    expect(items.some(asksToAct)).toBe(false)
  })

  test("leaves money awaited past the filter's 40 days out of the tasks", () => {
    const items = paymentAttention({
      state: state({ status: "pending" }),
      documentMark: undefined,
      refunded: false,
      createdAt: "2026-11-07T12:20:00.000Z",
      now,
    })
    expect(items).toEqual([
      { type: "awaitingMoney", elapsedMs: 40 * 86_400_000, stale: true },
    ])
    expect(items.some(asksToAct)).toBe(false)
  })

  test("keeps a canceled payment whose money came anyway a task", () => {
    expect(
      paymentAttention({
        state: state({
          status: "canceled",
          hasCancellationCollision: true,
          issueFlags: { ...noIssues, hasCancellationCollision: true },
        }),
        documentMark: "two",
        refunded: false,
        createdAt,
        now,
      })
    ).toEqual([
      { type: "documentMark", mark: "two" },
      { type: "issue", issue: "hasCancellationCollision" },
    ])
  })
})

describe("a day's totals row splits its takings by method (navigation/0021)", () => {
  const claim = (
    accountTransactionId: string,
    transactionKind: string,
    amount: number
  ) => ({
    accountTransactionId,
    transactionKind,
    amount,
    currency: "CZK",
    paymentAmount: 0,
    paymentCurrency: "CZK",
    paymentAmountSats: null,
  })
  const payment = (
    amount: number,
    claims: ReadonlyArray<ReturnType<typeof claim>>,
    currency = "CZK"
  ) =>
    ({
      amount,
      currency,
      ownClaimedTransactions: claims,
    }) as never

  test("sums the paid payments by the methods that settled them", () => {
    expect(
      paidByMethod([
        payment(500, [claim("t1", "cashRegister", 500)]),
        // Part card, part cash: split as its transactions were.
        payment(300, [
          claim("t2", "cardSwitchio", 200),
          claim("t3", "cashRegister", 100),
        ]),
        // Confirmed paid with no transaction.
        payment(50, []),
      ])
    ).toEqual([
      { method: "cashRegister", currency: "CZK", amount: 600 },
      { method: "cardSwitchio", currency: "CZK", amount: 200 },
      { method: "unknown", currency: "CZK", amount: 50 },
    ])
  })

  test("keeps each currency apart, the newest payment's first", () => {
    expect(
      paidByMethod([
        payment(500, [claim("t1", "cashRegister", 500)]),
        payment(20, [claim("t2", "cashRegister", 20)], "EUR"),
        payment(100, [claim("t3", "cardSwitchio", 100)]),
      ])
    ).toEqual([
      { method: "cashRegister", currency: "CZK", amount: 500 },
      { method: "cardSwitchio", currency: "CZK", amount: 100 },
      { method: "cashRegister", currency: "EUR", amount: 20 },
    ])
  })

  test("is nothing for a day without payments", () => {
    expect(paidByMethod([])).toEqual([])
  })
})
