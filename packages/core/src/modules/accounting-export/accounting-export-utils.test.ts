import { createIdFromString } from "@evolu/common"
import { describe, expect, test } from "vitest"
import { z } from "zod"
import { NumberingCodeIndex } from "../shared/numbering.ts"
import {
  DateStringSchema,
  NonNegativeInteger,
  TimestampMs,
} from "../shared/schema.ts"
import { TaxDocumentContentJson } from "../tax-document/tax-document-utils.ts"
import type { SalesExportRefundRow } from "./accounting-export-queries.ts"
import { refundMovement } from "./accounting-export-utils.ts"

describe("refundMovement", () => {
  const context = {
    vatPayer: true,
    taxRates: [],
    deviceNames: new Map<string, string>(),
    correctsNothing: new Set<never>(),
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
    paymentNumber: null,
    paymentCodeIndex: null,
    paymentNumberDate: null,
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
  } satisfies SalesExportRefundRow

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
