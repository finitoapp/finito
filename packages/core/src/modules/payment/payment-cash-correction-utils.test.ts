import { createIdFromString } from "@evolu/common"
import { describe, expect, test } from "vitest"
import type { AccountTransactionId } from "../account-transaction/account-transaction-types.ts"
import type { ReconciliationClaimId } from "../reconciliation-claim/reconciliation-claim-types.ts"
import { NonNegativeInteger, TimestampMs } from "../shared/schema.ts"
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
}

const payment: Input["payment"] = {
  amount: NonNegativeInteger(12_000),
  tipAmount: NonNegativeInteger(1_000),
  currency: "CZK",
  canceledAt: null,
}

/** A card confirmed by hand after a terminal attempt that never answered. */
const correctable: Input = {
  payment,
  reconciliations: [claim],
  card: { approvedAt: null, authCode: null, refundId: null },
  refundCount: 0,
}

describe("cashCorrectionOf", () => {
  test("names the claim and the transaction of a card confirmed by hand", () => {
    const correction = {
      claimId: claim.id,
      accountTransactionId: claim.accountTransactionId,
    }
    expect(cashCorrectionOf(correctable)).toEqual(correction)
    expect(cashCorrectionOf({ ...correctable, card: undefined })).toEqual(
      correction
    )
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
      name: "paid by transfer",
      change: { reconciliations: [{ ...claim, transactionKind: "iban" }] },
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
      name: "approved by the terminal, before payment/0010 told it apart",
      change: { card: { approvedAt: null, authCode: "1", refundId: null } },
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
