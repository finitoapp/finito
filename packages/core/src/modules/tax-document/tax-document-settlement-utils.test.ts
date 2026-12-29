import { createIdFromString } from "@evolu/common"
import { describe, expect, test } from "vitest"

import type { AccountTransactionId } from "../account-transaction/account-transaction-types.ts"
import type { DeviceId } from "../device/device-types.ts"
import { NonNegativeInteger, TimestampMs } from "../shared/schema.ts"
import {
  derivePaymentSettlement,
  documentOwner,
  moneyOutsideDocuments,
  type SettlementClaim,
} from "./tax-document-settlement-utils.ts"

const till = createIdFromString<"Device">("till") as DeviceId
const phone = createIdFromString<"Device">("phone") as DeviceId

const claim = (
  name: string,
  money: number,
  claimedAt: number,
  overrides: Partial<SettlementClaim> = {}
): SettlementClaim => ({
  accountTransactionId: createIdFromString<"AccountTransaction">(
    name
  ) as AccountTransactionId,
  recordedTransactionId: createIdFromString<"AccountTransaction">(
    name
  ) as AccountTransactionId,
  deviceId: till,
  claimedAt: TimestampMs(claimedAt),
  kind: "cashRegister",
  correctedFrom: null,
  money,
  ...overrides,
})

const payment = {
  amount: NonNegativeInteger(120_000),
  tipAmount: NonNegativeInteger(0),
  canceledAt: null,
  confirmedPaidAt: null,
}

describe("derivePaymentSettlement", () => {
  test("claims made at the same moment settle in the order of their ids on every device", () => {
    // By code units "B" sorts before "a"; by any language it sorts after.
    const lower = claim("lower", 120_000, 900, {
      accountTransactionId: "a-transfer" as AccountTransactionId,
    })
    const upper = claim("upper", 120_000, 900, {
      accountTransactionId: "B-transfer" as AccountTransactionId,
    })

    expect(derivePaymentSettlement(payment, [lower, upper])).toMatchObject({
      type: "settled",
      claim: upper,
    })
  })

  test("a payment without money is not paid", () => {
    expect(derivePaymentSettlement(payment, [])).toEqual({ type: "notPaid" })
  })

  test("a canceled payment is not paid, with money or without", () => {
    const canceled = { ...payment, canceledAt: TimestampMs(500) }

    expect(derivePaymentSettlement(canceled, [])).toEqual({ type: "notPaid" })
    expect(
      derivePaymentSettlement(canceled, [claim("transfer", 120_000, 900)])
    ).toEqual({ type: "notPaid" })
  })

  test("a canceled payment staff confirmed paid is settled when it was confirmed", () => {
    const confirmed = {
      ...payment,
      canceledAt: TimestampMs(500),
      confirmedPaidAt: TimestampMs(2_000),
    }

    expect(
      derivePaymentSettlement(confirmed, [claim("transfer", 120_000, 900)])
    ).toMatchObject({ type: "settled", settledAt: 2_000, brought: 120_000 })
  })

  test("money below the goods brings less than the payment asked", () => {
    const transfer = claim("transfer", 30_000, 900)

    expect(derivePaymentSettlement(payment, [transfer])).toEqual({
      type: "broughtLess",
      firstPaidAt: 900,
      claim: transfer,
      coveredTransactionIds: [transfer.accountTransactionId],
      brought: 30_000,
    })
  })

  test("money below the goods counts every claim, and the first of them is the moment the payment was first paid", () => {
    const first = claim("first", 30_000, 900)
    const second = claim("second", 20_000, 1_500)

    expect(derivePaymentSettlement(payment, [second, first])).toEqual({
      type: "broughtLess",
      firstPaidAt: 900,
      claim: first,
      coveredTransactionIds: [
        first.accountTransactionId,
        second.accountTransactionId,
      ],
      brought: 50_000,
    })
    expect(
      derivePaymentSettlement(payment, [first, claim("rest", 90_000, 2_000)])
    ).toMatchObject({ type: "settled", firstPaidAt: 900, settledAt: 2_000 })
  })

  test("a canceled payment staff confirmed later was first paid when it was confirmed, also while its money is short", () => {
    const confirmed = {
      ...payment,
      canceledAt: TimestampMs(500),
      confirmedPaidAt: TimestampMs(2_000),
    }

    expect(
      derivePaymentSettlement(confirmed, [claim("transfer", 30_000, 900)])
    ).toMatchObject({ type: "broughtLess", firstPaidAt: 2_000 })
    expect(
      derivePaymentSettlement(confirmed, [
        claim("transfer", 30_000, 900),
        claim("rest", 90_000, 2_500),
      ])
    ).toMatchObject({ type: "settled", firstPaidAt: 2_000, settledAt: 2_500 })
  })

  test("the claim that first covers the goods settles the payment", () => {
    const first = claim("first", 30_000, 900)
    const second = claim("second", 90_000, 1_500)
    const third = claim("third", 5_000, 1_800)

    expect(derivePaymentSettlement(payment, [third, second, first])).toEqual({
      type: "settled",
      firstPaidAt: 900,
      claim: second,
      coveredTransactionIds: [
        first.accountTransactionId,
        second.accountTransactionId,
      ],
      settledAt: 1_500,
      brought: 120_000,
    })
  })

  test("the tip is taken off the money once", () => {
    const withTip = {
      ...payment,
      amount: NonNegativeInteger(8_890),
      tipAmount: NonNegativeInteger(1_000),
    }

    expect(
      derivePaymentSettlement(withTip, [claim("cash", 7_890, 900)]).type
    ).toBe("broughtLess")
    expect(
      derivePaymentSettlement(withTip, [claim("cash", 8_890, 900)]).type
    ).toBe("settled")
  })

  test("one transaction claimed twice counts once", () => {
    expect(
      derivePaymentSettlement(payment, [
        claim("transfer", 60_000, 900),
        claim("transfer", 60_000, 950),
      ])
    ).toMatchObject({ type: "broughtLess", brought: 60_000 })
  })
})

describe("moneyOutsideDocuments", () => {
  const settling = claim("settling", 15_500, 900)
  const later = claim("later", 15_500, 1_500)

  test("sums the money no document covers, whenever it was claimed", () => {
    const syncedLate = claim("synced-late", 3_000, 500)

    expect(
      moneyOutsideDocuments([later, settling], [settling.accountTransactionId])
    ).toBe(15_500)
    expect(
      moneyOutsideDocuments(
        [syncedLate, settling],
        [settling.accountTransactionId]
      )
    ).toBe(3_000)
    expect(
      moneyOutsideDocuments([settling], [settling.accountTransactionId])
    ).toBe(0)
  })

  test("leaves out the money another document of the payment was issued for", () => {
    const afterBoth = claim("after-both", 2_000, 2_000)

    expect(
      moneyOutsideDocuments(
        [later, settling, afterBoth],
        [settling.accountTransactionId, later.accountTransactionId]
      )
    ).toBe(2_000)
  })
})

describe("derivePaymentSettlement: the claims a settlement covers", () => {
  test("are every claim summed up to the one that covered the goods", () => {
    const part = claim("part", 30_000, 800)
    const rest = claim("rest", 90_000, 900)
    const settlement = derivePaymentSettlement(payment, [
      rest,
      part,
      claim("more", 5_000, 1_000),
    ])

    expect(settlement).toMatchObject({
      type: "settled",
      coveredTransactionIds: [
        part.accountTransactionId,
        rest.accountTransactionId,
      ],
    })
  })
})

describe("two claims of one transaction", () => {
  test("the earlier one decides the owner, in whatever order the claims are read", () => {
    const matchedByTheApp = claim("transfer", 120_000, 900, { deviceId: null })
    const claimedByHand = claim("transfer", 120_000, 1_200, { deviceId: phone })
    const ownerOf = (claims: ReadonlyArray<SettlementClaim>) => {
      const settlement = derivePaymentSettlement(payment, claims)
      return settlement.type === "settled" ? settlement.claim.deviceId : till
    }

    expect(ownerOf([matchedByTheApp, claimedByHand])).toBeNull()
    expect(ownerOf([claimedByHand, matchedByTheApp])).toBeNull()
  })
})

describe("documentOwner", () => {
  const settledBy = (settling: SettlementClaim) => ({
    claim: settling,
    coveredTransactionIds: [settling.accountTransactionId],
    settledAt: settling.claimedAt,
    brought: settling.money,
  })

  test("is the device that recorded the settling claim", () => {
    expect(
      documentOwner(
        { deviceId: phone },
        settledBy(claim("cash", 120_000, 900, { deviceId: till })),
        null
      )
    ).toBe(till)
  })

  test("is the device that created the payment for money the app matched on its own", () => {
    expect(
      documentOwner(
        { deviceId: phone },
        settledBy(claim("transfer", 120_000, 900, { deviceId: null })),
        null
      )
    ).toBe(phone)
  })

  test("is no device for a payment the CLI created and matched", () => {
    expect(
      documentOwner(
        { deviceId: null },
        settledBy(claim("transfer", 120_000, 900, { deviceId: null })),
        null
      )
    ).toBeNull()
  })

  test("is the device on which staff last gave what the document waited for", () => {
    expect(
      documentOwner(
        { deviceId: till },
        settledBy(claim("cash", 120_000, 900, { deviceId: till })),
        { deviceId: phone }
      )
    ).toBe(phone)
    expect(
      documentOwner(
        { deviceId: null },
        settledBy(claim("transfer", 120_000, 900, { deviceId: null })),
        { deviceId: phone }
      )
    ).toBe(phone)
  })
})
