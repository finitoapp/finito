import { createIdFromString } from "@evolu/common"
import { describe, expect, test } from "vitest"

import type { AccountId } from "../account/account-types.ts"
import type { AccountTransactionId } from "../account-transaction/account-transaction-types.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import { Integer, NonEmptyString255, TimestampMs } from "../shared/schema.ts"
import type { ReconciliationClaimId } from "./reconciliation-claim-types.ts"

import {
  confirmedTransferOf,
  deriveManualReconciliationClaimId,
} from "./reconciliation-claim-utils.ts"

describe("deriveManualReconciliationClaimId", () => {
  // An idempotency key already stored on devices: changing the string adds a
  // second claim for every movement confirmed before it.
  test("keeps the manual claim id stable", () => {
    expect(
      deriveManualReconciliationClaimId(
        "payment" as PaymentId,
        "transaction" as AccountTransactionId
      )
    ).toBe(createIdFromString("reconciliationClaim:manual:payment:transaction"))
  })
})

describe("confirmedTransferOf (payment/0047)", () => {
  const confirmed = {
    id: "claim" as ReconciliationClaimId,
    source: "manual",
    claimedAt: TimestampMs(0),
    deviceId: null,
    accountTransactionId: "transaction" as AccountTransactionId,
    accountId: "account" as AccountId,
    transactionKind: "iban",
    transactionAmount: Integer(20_000),
    transactionCurrency: "CZK",
    bankReference: null,
  } as const

  const listed = {
    ...confirmed,
    accountTransactionId: "listed" as AccountTransactionId,
  }

  test("is the transfer staff confirmed by hand", () => {
    expect(confirmedTransferOf([confirmed], listed)).toBe(confirmed)
  })

  test.each([
    ["another amount", { transactionAmount: Integer(20_100) }],
    ["another account", { accountId: "other" as AccountId }],
    ["another currency", { transactionCurrency: "EUR" as const }],
    ["cash", { transactionKind: "cashRegister" as const }],
    ["one the bank listed", { bankReference: NonEmptyString255("E-1") }],
    ["the transfer itself, claimed again", { ...listed }],
    ["one the app claimed", { source: "auto" as const }],
  ])("is not %s", (_, difference) => {
    expect(
      confirmedTransferOf([{ ...confirmed, ...difference }], listed)
    ).toBeUndefined()
  })
})
