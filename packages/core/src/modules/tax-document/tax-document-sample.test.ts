import { sqliteFalse, sqliteTrue } from "@evolu/common"
import { describe, expect, test } from "vitest"

import { Ico, VatNumber } from "../legal-entity/legal-entity-types.ts"
import { NumberingCodeIndex } from "../shared/numbering.ts"
import { NonEmptyString255, PositiveInteger } from "../shared/schema.ts"
import { defaultTaxDocumentNumberFormat } from "./tax-document-number-utils.ts"
import { documentPrintRows } from "./tax-document-print-rows.ts"
import { sampleDocument, sampleDocumentNumber } from "./tax-document-sample.ts"

const payer = {
  publicName: NonEmptyString255("Kavárna U Lípy"),
  legalName: NonEmptyString255("Lípa Gastro s.r.o."),
  legalNameAddition: null,
  addressLine: NonEmptyString255("Lipová 12"),
  city: NonEmptyString255("Brno"),
  postalCode: NonEmptyString255("602 00"),
  registrationNumber: Ico("25596641"),
  vatNumber: VatNumber("CZ25596641"),
  registerEntry: NonEmptyString255("C 123456 vedená u Krajského soudu v Brně"),
  vatPayer: sqliteTrue,
} as const

const premises = {
  addressLine: NonEmptyString255("Náměstí 3"),
  city: NonEmptyString255("Brno"),
  postalCode: NonEmptyString255("602 00"),
  printOnDocuments: sqliteTrue,
} as const

const issuedAt = new Date("2027-03-15T09:05:00+01:00")

describe("sampleDocument", () => {
  test("reads as a VAT payer's next document: two lines at 12 % paid by card, with the premises and the footer", () => {
    const sample = sampleDocument({
      identity: payer,
      establishment: premises,
      footer: "Děkujeme za návštěvu!",
      issuedAt,
    })

    expect(sample).toMatchObject({
      kind: "simplifiedTaxDocument",
      number: "2027-A-000001",
      issuedOn: "2027-03-15",
      issuedAtTime: "09:05",
      suppliedOn: null,
      seller: {
        publicName: "Kavárna U Lípy",
        establishmentAddress: {
          addressLine: "Náměstí 3",
          city: "Brno",
          postalCode: "602 00",
        },
        vatNumber: "CZ25596641",
      },
      lines: [
        {
          name: "Cappuccino",
          quantity: 2,
          amount: 13_800,
          ratePercentage: 1200,
        },
        { name: "Croissant", quantity: 1, amount: 5_500, ratePercentage: 1200 },
      ],
      recap: [
        { ratePercentage: 1200, base: 17_232, tax: 2_068, total: 19_300 },
      ],
      goodsTotal: 19_300,
      paid: 19_300,
      paymentMethod: "card",
      footer: "Děkujeme za návštěvu!",
    })
    expect(
      sample === null
        ? []
        : documentPrintRows(sample, { type: "none" }, null).slice(-2)
    ).toEqual([
      { type: "separator" },
      { type: "text", text: "Děkujeme za návštěvu!", align: "center" },
    ])
  })

  test("reads as a non-payer's receipt without rates, without premises switched off and without a footer", () => {
    const sample = sampleDocument({
      identity: { ...payer, vatPayer: sqliteFalse, vatNumber: null },
      establishment: { ...premises, printOnDocuments: null },
      footer: null,
      issuedAt,
    })

    expect(sample).toMatchObject({
      kind: "receipt",
      seller: { establishmentAddress: null, vatNumber: null },
      lines: [{ ratePercentage: null }, { ratePercentage: null }],
      recap: [],
    })
    expect(sample).not.toHaveProperty("footer")
  })

  test("is none while the identity misses a value a document needs", () => {
    expect(
      sampleDocument({
        identity: { ...payer, registerEntry: null },
        establishment: undefined,
        footer: null,
        issuedAt,
      })
    ).toBeNull()
    expect(
      sampleDocument({
        identity: undefined,
        establishment: undefined,
        footer: null,
        issuedAt,
      })
    ).toBeNull()
  })
})

describe("sampleDocumentNumber", () => {
  test("reads as this device's first number in the format set, under A before the device has a code", () => {
    expect(
      sampleDocumentNumber({
        issuedAt,
        codeIndex: null,
        format: defaultTaxDocumentNumberFormat,
      })
    ).toBe("2027-A-000001")
    expect(
      sampleDocumentNumber({
        issuedAt,
        codeIndex: NumberingCodeIndex(3),
        format: {
          serialNumberDigits: PositiveInteger(4),
          yearFormat: "short",
          reset: "monthly",
        },
      })
    ).toBe("2703-C-0001")
  })
})
