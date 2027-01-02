import { NonNegativeInteger } from "@payky/core/modules/shared/schema"
import { describe, expect, it } from "vitest"
import { leastReceivedAmount, readReceivedAmount } from "./received-amount.ts"

const read = (
  method: "cash" | "transfer",
  text: string,
  {
    amount = 75_000,
    tipAmount = 0,
    currency = "CZK" as const,
  }: {
    readonly amount?: number
    readonly tipAmount?: number
    readonly currency?: "CZK" | "EUR"
  } = {}
) =>
  readReceivedAmount({
    method,
    amount: NonNegativeInteger(amount),
    tipAmount: NonNegativeInteger(tipAmount),
    currency,
    text,
  })

describe("leastReceivedAmount", () => {
  it.each([
    ["cash", "CZK", 7_900],
    ["cash", "EUR", 7_890],
    ["transfer", "CZK", 7_890],
  ] as const)("asks %s in %s for %i at least", (method, currency, least) => {
    expect(
      leastReceivedAmount({
        method,
        amount: NonNegativeInteger(7_890),
        currency,
      })
    ).toBe(least)
  })
})

describe("readReceivedAmount", () => {
  it.each(["cash", "transfer"] as const)(
    "takes what is above the charge as the tip, by %s",
    (method) => {
      expect(read(method, "800")).toEqual({
        leastAmount: 75_000,
        receivedAmount: 80_000,
        receivedTipAmount: 5_000,
      })
    }
  )

  it.each(["cash", "transfer"] as const)(
    "takes the charge itself without a tip, by %s",
    (method) => {
      expect(read(method, "750")).toMatchObject({
        receivedAmount: 75_000,
        receivedTipAmount: 0,
      })
    }
  )

  it.each([
    ["cash", "700"],
    ["cash", ""],
    ["cash", "abc"],
    ["transfer", "700"],
    ["transfer", ""],
    ["transfer", "abc"],
  ] as const)(
    "refuses %s of '%s' and keeps the payment's tip",
    (method, text) => {
      expect(read(method, text, { amount: 80_000, tipAmount: 5_000 })).toEqual({
        leastAmount: 80_000,
        receivedAmount: null,
        receivedTipAmount: 5_000,
      })
    }
  )

  it.each(["cash", "transfer"] as const)(
    "adds to a tip chosen before the payment, by %s",
    (method) => {
      expect(
        read(method, "1000", { amount: 80_000, tipAmount: 5_000 })
          .receivedTipAmount
      ).toBe(25_000)
    }
  )

  it("leaves a part of a crown out of cash", () => {
    expect(read("cash", "800.50")).toMatchObject({
      receivedAmount: 80_000,
      receivedTipAmount: 5_000,
    })
  })

  it("keeps a part of a crown of a transfer", () => {
    expect(read("transfer", "80.50", { amount: 7_890 })).toEqual({
      leastAmount: 7_890,
      receivedAmount: 8_050,
      receivedTipAmount: 160,
    })
  })

  it.each([
    ["77", null, 0],
    ["78.90", null, 0],
    ["79", 7_900, 0],
    ["80", 8_000, 100],
  ] as const)(
    "takes 79 crowns at least for 78.90 in cash, given '%s'",
    (text, receivedAmount, receivedTipAmount) => {
      expect(read("cash", text, { amount: 7_890 })).toEqual({
        leastAmount: 7_900,
        receivedAmount,
        receivedTipAmount,
      })
    }
  )

  it("shows the tip the rounding of cash leaves before anything is typed", () => {
    expect(
      read("cash", "", { amount: 5_828, tipAmount: 278 }).receivedTipAmount
    ).toBe(200)
  })

  it("rounds no other currency in cash", () => {
    expect(read("cash", "13.05", { amount: 1_234, currency: "EUR" })).toEqual({
      leastAmount: 1_234,
      receivedAmount: 1_305,
      receivedTipAmount: 71,
    })
  })
})
