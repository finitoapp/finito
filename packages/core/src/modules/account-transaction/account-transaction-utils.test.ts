import { createIdFromString } from "@evolu/common"
import { describe, expect, test } from "vitest"

import type { AccountId } from "../account/account-types.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import type { RefundId } from "../refund/refund-types.ts"
import { createTestInvoice } from "../shared/lightning-invoice-test-fixtures.ts"

import {
  deriveAccountTransactionFee,
  deriveCashRefundAccountTransactionId,
  deriveManualPaymentAccountTransactionId,
} from "./account-transaction-utils.ts"

const paymentId = "payment" as PaymentId
const accountId = "account" as AccountId

// These ids are idempotency keys already stored on devices: any change to the
// strings records a second movement for every payment confirmed before it.
describe("deriveManualPaymentAccountTransactionId", () => {
  test.each([
    ["cashRegister", "accountTransaction:cashRegister:payment:payment:account"],
    ["iban", "accountTransaction:iban:manual:payment:payment:account"],
    ["cardSwitchio", "accountTransaction:cardSwitchio:payment:payment:account"],
  ] as const)("keeps the %s id stable", (accountKind, source) => {
    expect(
      deriveManualPaymentAccountTransactionId({
        accountKind,
        paymentId,
        accountId,
      })
    ).toBe(createIdFromString(source))
  })
})

describe("deriveCashRefundAccountTransactionId", () => {
  test("keeps the cash refund id stable", () => {
    expect(deriveCashRefundAccountTransactionId("refund" as RefundId)).toBe(
      createIdFromString("accountTransaction:cashRegister:refund:refund")
    )
  })
})

describe("deriveAccountTransactionFee", () => {
  const none = {
    currency: "BTC",
    onchainFeeSats: null,
    withdrawalAmountSats: null,
    lnInvoice: null,
  } as const
  const invoiceFor1000Sats = createTestInvoice({ hrp: "lnbc10u" })

  test("an on-chain exit pays its recorded fee", () => {
    expect(
      deriveAccountTransactionFee({
        ...none,
        amount: -10_500,
        onchainFeeSats: 500,
        withdrawalAmountSats: 10_000,
      })
    ).toEqual({ feeSats: 500, principalSats: 10_000 })
  })

  test("a withdrawal pays what left beyond its amount", () => {
    expect(
      deriveAccountTransactionFee({
        ...none,
        amount: -1012,
        withdrawalAmountSats: 1000,
        lnInvoice: invoiceFor1000Sats,
      })
    ).toEqual({ feeSats: 12, principalSats: 1000 })
  })

  test("an outgoing Lightning payment pays what left beyond its invoice", () => {
    expect(
      deriveAccountTransactionFee({
        ...none,
        amount: -1003,
        lnInvoice: invoiceFor1000Sats,
      })
    ).toEqual({ feeSats: 3, principalSats: 1000 })
  })

  test("an incoming Lightning payment pays what its invoice asked beyond what arrived", () => {
    expect(
      deriveAccountTransactionFee({
        ...none,
        amount: 998,
        lnInvoice: invoiceFor1000Sats,
      })
    ).toEqual({ feeSats: 2, principalSats: 1000 })
  })

  test.each([
    ["nothing records it", { amount: -1000 }],
    [
      "it is zero",
      { amount: 1000, lnInvoice: createTestInvoice({ hrp: "lnbc10u" }) },
    ],
    [
      "the movement is not in bitcoin",
      { amount: -1000, currency: "CZK", withdrawalAmountSats: 900 },
    ],
  ] as const)("is unknown when %s", (_, input) => {
    expect(deriveAccountTransactionFee({ ...none, ...input })).toBeNull()
  })
})
