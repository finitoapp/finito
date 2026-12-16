import { createIdFromString } from "@evolu/common"
import { describe, expect, test } from "vitest"
import { z } from "zod"
import { NumberingCodeIndex } from "../shared/numbering.ts"
import {
  DateStringSchema,
  NonEmptyString255,
  NonNegativeInteger,
  PositiveInteger,
  TimestampMs,
} from "../shared/schema.ts"
import { TaxDocumentContentJson } from "../tax-document/tax-document-utils.ts"
import type { RefundMovementRow } from "./closing-queries.ts"
import type { ClosingId, MovementKind } from "./closing-types.ts"
import {
  ClosingEntryContentJson,
  correctionsDue,
  deriveDoubleTakes,
  derivePaymentClosingState,
  effectiveOpening,
  isClosingWhole,
  latestClosing,
  refundMovement,
} from "./closing-utils.ts"

const closingId = (name: string): ClosingId =>
  createIdFromString<"Closing">(name)

const entry = ({
  closing,
  movementKey = "sale:payment",
  kind = "sale",
  cutoffAt,
  movedAt = 1_000,
  transactions = [],
}: {
  readonly closing: string
  readonly movementKey?: string
  readonly kind?: MovementKind
  readonly cutoffAt: number | null
  readonly movedAt?: number
  readonly transactions?: ReadonlyArray<string>
}) => ({
  id: createIdFromString<"ClosingEntry">(`${closing}:${movementKey}`),
  closingId: closingId(closing),
  movementKey: NonEmptyString255(movementKey),
  kind,
  paymentId: createIdFromString<"Payment">("payment"),
  contentJson: z.encode(ClosingEntryContentJson, {
    movedAt,
    suppliedOn: "2026-06-01",
    late: false,
    method: "cashRegister",
    currency: "CZK",
    amount: 100,
    goods: 100,
    tip: 0,
    rounding: 0,
    overpayment: 0,
    parts: transactions.map((transactionId) => ({
      transactionId,
      method: "cashRegister" as const,
      amount: 100,
      sats: null,
      exchangeRate: null,
      exchangeRateFetchedAt: null,
      cardAuthCode: null,
      cardSequenceNumber: null,
    })),
    vat: [],
    documents: [],
    paymentNumber: null,
    deviceId: null,
    deviceName: null,
    originalDocumentNumber: null,
    cashHanded: null,
  }),
  closingCutoffAt: cutoffAt === null ? null : TimestampMs(cutoffAt),
})

describe("deriveDoubleTakes", () => {
  test("keeps the closing with the earlier cutoff, then the smaller id", () => {
    const [take] = deriveDoubleTakes([
      entry({ closing: "b", cutoffAt: 2_000 }),
      entry({ closing: "a", cutoffAt: 3_000 }),
    ])
    expect(take).toMatchObject({
      keptBy: closingId("b"),
      surplus: [{ closingId: closingId("a"), corrected: false }],
    })

    const [tie] = deriveDoubleTakes([
      entry({ closing: "b", cutoffAt: 2_000 }),
      entry({ closing: "a", cutoffAt: 2_000 }),
    ])
    const [kept] = [closingId("a"), closingId("b")].sort()
    expect(tie?.keptBy).toBe(kept)
  })

  test("reads a correction already booked, and waits while a closing has not synced", () => {
    const surplus = entry({ closing: "a", cutoffAt: 3_000 })
    expect(
      deriveDoubleTakes([
        entry({ closing: "b", cutoffAt: 2_000 }),
        surplus,
        entry({
          closing: "c",
          movementKey: `correction:sale:payment@${closingId("a")}`,
          kind: "correction",
          cutoffAt: 4_000,
        }),
      ])
    ).toEqual([
      {
        movementKey: "sale:payment",
        keptBy: closingId("b"),
        surplus: [expect.objectContaining({ corrected: true })],
      },
    ])
    expect(
      deriveDoubleTakes([
        entry({ closing: "b", cutoffAt: 2_000 }),
        entry({ closing: "a", cutoffAt: null }),
      ])
    ).toEqual([])
  })

  test("extra money the sale's keeper froze too is taken twice, and taken back when an earlier keeper did not freeze it", () => {
    const extraMoney = entry({
      closing: "x",
      movementKey: "extraMoney:payment:t",
      kind: "extraMoney",
      cutoffAt: 3_000,
      transactions: ["t"],
    })
    const later = entry({ closing: "k1", cutoffAt: 2_000, transactions: ["t"] })
    expect(deriveDoubleTakes([later, extraMoney])).toEqual([
      {
        movementKey: "extraMoney:payment:t",
        keptBy: closingId("k1"),
        surplus: [expect.objectContaining({ closingId: closingId("x") })],
      },
    ])
    const correction = entry({
      closing: "c",
      movementKey: `correction:extraMoney:payment:t@${closingId("x")}`,
      kind: "correction",
      cutoffAt: 4_000,
    })
    expect(
      correctionsDue([later, extraMoney]).map((due) => due.correctionKey)
    ).toEqual([correction.movementKey])
    expect(correctionsDue([later, extraMoney, correction])).toEqual([])

    // An earlier closing syncs in whose sale froze another transaction: the
    // later sale is corrected, and so is the extra money's correction, so
    // the transaction counts once again.
    const earlier = entry({
      closing: "k0",
      cutoffAt: 1_000,
      transactions: ["u"],
    })
    expect(
      correctionsDue([earlier, later, extraMoney, correction]).map(
        (due) => due.correctionKey
      )
    ).toEqual([
      `correction:sale:payment@${closingId("k1")}`,
      `correction:${correction.movementKey}@${closingId("c")}`,
    ])
  })

  test("a movement one closing took is no double take, whatever its moment", () => {
    expect(
      deriveDoubleTakes([entry({ closing: "a", cutoffAt: 3_000, movedAt: 0 })])
    ).toEqual([])
  })
})

describe("derivePaymentClosingState", () => {
  test("marks a closing that took the sale twice, corrected or not", () => {
    const paymentId = createIdFromString<"Payment">("payment")
    const sale = (closing: string, cutoffAt: number | null) => ({
      closingId: closingId(closing),
      movementKey: "sale:payment",
      kind: "sale" as const,
      closingYear: PositiveInteger(2026),
      closingSerial: PositiveInteger(cutoffAt === 1_000 ? 1 : 2),
      closingCutoffAt: cutoffAt,
    })
    const plan = { opening: null, entries: [], heldBack: [], afterCutoff: [] }
    const stateOf = (
      entries: Parameters<typeof derivePaymentClosingState>[0]["entries"]
    ) => derivePaymentClosingState({ paymentId, entries, plan })

    expect(stateOf([sale("b", 1_000), sale("a", 2_000)])).toEqual({
      type: "closed",
      closings: [
        { closingId: closingId("b"), number: "Z-2026-0001", takenTwice: null },
        {
          closingId: closingId("a"),
          number: "Z-2026-0002",
          takenTwice: "uncorrected",
        },
      ],
    })
    expect(
      stateOf([
        sale("b", 1_000),
        sale("a", 2_000),
        {
          ...sale("c", 3_000),
          movementKey: `correction:sale:payment@${closingId("a")}`,
          kind: "correction",
        },
      ])
    ).toMatchObject({
      closings: [{ takenTwice: null }, { takenTwice: "corrected" }],
    })
    expect(stateOf([sale("b", 1_000), sale("a", null)])).toMatchObject({
      closings: [{ takenTwice: null }, { takenTwice: null }],
    })
  })
})

describe("latestClosing", () => {
  const closing = (
    name: string,
    year: number,
    serial: number,
    cutoffAt: number
  ) => ({
    id: closingId(name),
    kind: "closing" as const,
    year: PositiveInteger(year),
    serial: PositiveInteger(serial),
    cutoffAt: TimestampMs(cutoffAt),
  })

  test("is the highest number, the year first, and never the opening", () => {
    expect(
      latestClosing([
        closing("a", 2027, 1, 1_000),
        closing("b", 2026, 9, 2_000),
        {
          id: closingId("opening"),
          kind: "opening" as const,
          year: null,
          serial: null,
          cutoffAt: TimestampMs(3_000),
        },
      ])?.id
    ).toBe(closingId("a"))
    expect(latestClosing([])).toBeNull()
  })
})

describe("isClosingWhole", () => {
  test("a closing whose content cannot be read is not whole, and an opening has nothing to wait for", () => {
    expect(
      isClosingWhole({
        kind: "closing",
        contentJson: JSON.stringify({ entryCount: "unknown" }),
        syncedEntryCount: 3,
      })
    ).toBe(false)
    expect(
      isClosingWhole({
        kind: "opening",
        contentJson: null,
        syncedEntryCount: 0,
      })
    ).toBe(true)
  })
})

describe("effectiveOpening", () => {
  const opening = (name: string, cutoffAt: number) => ({
    id: closingId(name),
    kind: "opening" as const,
    cutoffAt: TimestampMs(cutoffAt),
  })

  test("is the earliest of every device's openings, then the smaller id, and never a closing", () => {
    expect(
      effectiveOpening([
        opening("later", 2_000),
        opening("earlier", 1_000),
        {
          id: closingId("closing"),
          kind: "closing" as const,
          cutoffAt: TimestampMs(500),
        },
      ])?.id
    ).toBe(closingId("earlier"))
    const [smaller] = [closingId("a"), closingId("b")].sort()
    expect(
      effectiveOpening([opening("a", 1_000), opening("b", 1_000)])?.id
    ).toBe(smaller)
    expect(effectiveOpening([])).toBeNull()
  })
})

describe("refundMovement", () => {
  const context = {
    periodFrom: 0,
    vatPayer: true,
    taxRates: [],
    deviceNames: new Map<string, string>(),
    documentHolds: new Map<never, never>(),
    correctionWaits: new Set<never>(),
    correctsNothing: new Set<never>(),
    unresolved: new Map<never, never>(),
  }
  const seller = {
    publicName: null,
    legalName: "Lípa Gastro s.r.o.",
    legalNameAddition: null,
    address: { addressLine: "Lipová 12", city: "Brno", postalCode: "602 00" },
    registrationNumber: "25596641",
    vatNumber: "CZ25596641",
    registerEntry: "C 123456",
    establishmentAddress: null,
  }

  const refund = {
    id: createIdFromString<"Refund">("refund"),
    paymentId: createIdFromString<"Payment">("payment"),
    deviceId: null,
    amount: NonNegativeInteger(15_500),
    currency: "CZK",
    method: "outside",
    refundedAt: TimestampMs(1_000),
    isTip: null,
    handedAmount: null,
    authCode: null,
    sequenceNumber: null,
    paymentNumber: null,
    paymentCodeIndex: null,
    paymentNumberDate: null,
    closingId: null,
    readFor: "screen",
    lines: [],
    documents: [
      {
        id: createIdFromString<"TaxDocument">("corrective"),
        contentJson: z.encode(TaxDocumentContentJson, {
          kind: "correctiveTaxDocument",
          number: "2026-000011",
          originalNumber: "2026-000010",
          issuedOn: "2026-06-06",
          issuedAtTime: "09:00",
          correctedOn: "2026-06-06",
          reason: "refund",
          currency: "CZK",
          seller,
          corrects: "partOfPayment",
          lines: [],
          recap: [
            {
              ratePercentage: 21,
              rateName: "Základní",
              base: -9_091,
              tax: -1_909,
              total: -11_000,
            },
          ],
          total: -11_000,
          refundMethod: "other",
        }),
      },
    ],
  } satisfies RefundMovementRow

  test("freezes the refunded payment's number as staff reads it, its device's code first", () => {
    const content = refundMovement(
      {
        ...refund,
        paymentNumber: NonNegativeInteger(17),
        paymentCodeIndex: NumberingCodeIndex(2),
        paymentNumberDate: DateStringSchema.decode("2026-12-15"),
      },
      context
    ).content
    expect(content.paymentNumber).toBe(17)
    expect(content.formattedPaymentNumber).toBe("261215-B-17")
  })

  test("books money above the goods its corrective document states outside the base, not as goods without a rate", () => {
    expect(refundMovement(refund, context).content).toMatchObject({
      amount: -15_500,
      goods: -11_000,
      tip: 0,
      rounding: 0,
      overpayment: -4_500,
      vat: [
        {
          ratePercentage: 21,
          rateName: "Základní",
          base: -9_091,
          tax: -1_909,
          total: -11_000,
        },
      ],
    })
  })
})
