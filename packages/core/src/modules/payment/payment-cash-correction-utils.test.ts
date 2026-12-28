import { createIdFromString } from "@evolu/common"
import { describe, expect, test } from "vitest"
import type { AccountTransactionId } from "../account-transaction/account-transaction-types.ts"
import type { ReconciliationClaimId } from "../reconciliation-claim/reconciliation-claim-types.ts"
import {
  NonEmptyString255,
  NonNegativeInteger,
  TimestampMs,
} from "../shared/schema.ts"
import { cashCorrectionOf } from "./payment-cash-correction-utils.ts"

type Input = Parameters<typeof cashCorrectionOf>[0]

const claim: Input["reconciliations"][number] = {
  id: createIdFromString<"ReconciliationClaim">(
    "claim"
  ) as ReconciliationClaimId,
  source: "manual",
  accountTransactionId: createIdFromString<"AccountTransaction">(
    "transaction"
  ) as AccountTransactionId,
  transactionKind: "cardSwitchio",
  transactionAmount: NonNegativeInteger(12_000),
  bankReference: null,
}

/** The same payment, confirmed by hand as paid by a bank transfer. */
const transferClaim = { ...claim, transactionKind: "iban" } as const

const payment: Input["payment"] = {
  amount: NonNegativeInteger(12_000),
  tipAmount: NonNegativeInteger(1_000),
  currency: "CZK",
  canceledAt: null,
}

const unapproved = {
  approvedAt: null,
  authCode: null,
  maskedPan: null,
  refundId: null,
}

/** A card confirmed by hand after a terminal attempt that never answered. */
const correctable: Input = {
  payment,
  reconciliations: [claim],
  card: unapproved,
  refundCount: 0,
}

describe("cashCorrectionOf", () => {
  test("names the claim and the transaction of a card confirmed by hand", () => {
    const correction = {
      claimId: claim.id,
      accountTransactionId: claim.accountTransactionId,
      fromKind: "cardSwitchio",
    }
    expect(cashCorrectionOf(correctable)).toEqual(correction)
    expect(cashCorrectionOf({ ...correctable, card: undefined })).toEqual(
      correction
    )
  })

  test("names a bank transfer confirmed by hand (payment/0046)", () => {
    expect(
      cashCorrectionOf({
        ...correctable,
        reconciliations: [transferClaim],
        card: undefined,
      })
    ).toEqual({
      claimId: claim.id,
      accountTransactionId: claim.accountTransactionId,
      fromKind: "iban",
    })
  })

  test.each<{ readonly name: string; readonly change: Partial<Input> }>([
    { name: "unpaid", change: { reconciliations: [] } },
    {
      name: "settled by more than one transaction",
      change: { reconciliations: [claim, claim] },
    },
    {
      name: "matched automatically",
      change: { reconciliations: [{ ...claim, source: "auto" }] },
    },
    {
      name: "paid by a transfer the bank listed",
      change: {
        reconciliations: [
          { ...transferClaim, bankReference: NonEmptyString255("E-1") },
        ],
      },
    },
    {
      name: "paid in bitcoin",
      change: { reconciliations: [{ ...claim, transactionKind: "spark" }] },
    },
    {
      name: "paid in part",
      change: {
        reconciliations: [
          { ...claim, transactionAmount: NonNegativeInteger(5_000) },
        ],
      },
    },
    {
      name: "canceled",
      change: { payment: { ...payment, canceledAt: TimestampMs(1) } },
    },
    { name: "refunded", change: { refundCount: 1 } },
    {
      name: "approved by the terminal",
      change: { card: { ...unapproved, approvedAt: 1 } },
    },
    {
      name: "approved by the terminal, known only by its authorization code",
      change: { card: { ...unapproved, authCode: "1" } },
    },
    {
      name: "approved by the terminal, known only by its card number",
      change: { card: { ...unapproved, maskedPan: "****1234" } },
    },
    {
      name: "approved by the terminal, known only by its refund id",
      change: { card: { ...unapproved, refundId: "1" } },
    },
    {
      name: "not in whole crowns, which cash would round",
      change: {
        payment: { ...payment, amount: NonNegativeInteger(12_050) },
        reconciliations: [
          { ...claim, transactionAmount: NonNegativeInteger(12_050) },
        ],
      },
    },
  ])("is not for a payment $name", ({ change }) => {
    expect(cashCorrectionOf({ ...correctable, ...change })).toBeNull()
  })
})
