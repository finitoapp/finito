import { finitoBrand } from "@payky/app-shared/brand"
import { createTranslate } from "@payky/app-shared/i18n/translate"
import { describe, expect, test } from "vitest"
import { pairingOf, transactionLines } from "./transaction-row.ts"

const t = createTranslate("en", finitoBrand)

type PairingRow = Parameters<typeof pairingOf>[0]
type LinesRow = Parameters<typeof transactionLines>[0]

const occurredAt = new Date(2026, 11, 17, 12, 30).getTime()

const movement = (overrides: object = {}): PairingRow =>
  ({
    amount: 45_000,
    occurredAt,
    claims: [],
    purpose: null,
    isWithdrawal: 0,
    internalTransferGroupId: null,
    refundId: null,
    refundPaymentSerialNumber: null,
    refundPaymentCodeIndex: null,
    refundPaymentNumberDate: null,
    ...overrides,
  }) as unknown as PairingRow

const claim = (date: string) =>
  ({
    paymentId: "payment",
    source: "auto",
    paymentSerialNumber: 11,
    paymentCodeIndex: 1,
    paymentNumberDate: date,
  }) as unknown as PairingRow["claims"][number]

describe("pairingOf", () => {
  test("incoming money no payment claims asks to be paired", () => {
    expect(pairingOf(movement(), t)).toEqual({
      id: "pairing",
      label: "Unpaired",
      tone: "attention",
    })
  })

  test("outgoing money nothing explains draws nothing", () => {
    expect(pairingOf(movement({ amount: -45_000 }), t)).toBeNull()
  })

  test("a payment numbered on the movement's day reads without the date", () => {
    expect(pairingOf(movement({ claims: [claim("2026-12-17")] }), t)).toEqual({
      id: "pairing",
      label: "Payment A-11 · auto",
      tone: "muted",
    })
  })

  test("a payment numbered on another day keeps its date", () => {
    expect(
      pairingOf(movement({ claims: [claim("2026-12-16")] }), t)?.label
    ).toBe("Payment 261216-A-11 · auto")
  })

  test("money marked as no sale is muted text", () => {
    expect(pairingOf(movement({ purpose: "deposit" }), t)).toEqual({
      id: "pairing",
      label: "Not a sale · Deposit",
      tone: "muted",
    })
  })
})

const lines = (overrides: object = {}): LinesRow =>
  ({
    kind: "iban",
    note: null,
    variableSymbol: null,
    specificSymbol: null,
    ...overrides,
  }) as unknown as LinesRow

describe("transactionLines", () => {
  test("a movement without a note is titled by its method in the user's language, nothing under it", () => {
    expect(transactionLines(lines(), true, t)).toEqual({
      title: "IBAN",
      details: [],
    })
  })

  test("the note titles it; the account and the symbols it has go under it", () => {
    expect(
      transactionLines(
        lines({
          note: "Jan Novák",
          variableSymbol: "2612170011",
          specificSymbol: "11",
        }),
        true,
        t
      )
    ).toEqual({
      title: "Jan Novák",
      details: ["IBAN", "VS 2612170011", "SS 11"],
    })
  })

  test("one account's list leaves the account out", () => {
    expect(
      transactionLines(
        lines({ note: "Jan Novák", specificSymbol: "11" }),
        false,
        t
      ).details
    ).toEqual(["SS 11"])
  })
})
