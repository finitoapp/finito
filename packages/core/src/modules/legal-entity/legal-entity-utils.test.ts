import { sqliteFalse, sqliteTrue } from "@evolu/common"
import { describe, expect, test } from "vitest"

import { NonEmptyString255, TimestampMs } from "../shared/schema.ts"
import { Ico, VatNumber } from "./legal-entity-types.ts"
import {
  asksForVatRates,
  documentsAreOffered,
  documentsAreOn,
  isIdentityComplete,
  issuesDocuments,
  missingIdentityValues,
  soleTraderRegisterEntry,
} from "./legal-entity-utils.ts"

const nonPayer = {
  country: "CZ",
  vatPayer: sqliteFalse,
  legalName: NonEmptyString255("Lípa Gastro s.r.o."),
  addressLine: NonEmptyString255("Lipová 12"),
  city: NonEmptyString255("Brno"),
  postalCode: NonEmptyString255("602 00"),
  registrationNumber: Ico("25596641"),
  vatNumber: null,
  registerEntry: soleTraderRegisterEntry,
  documentsIssuedFrom: TimestampMs(1_805_000_000_000),
} as const

const payer = {
  ...nonPayer,
  vatPayer: sqliteTrue,
  vatNumber: VatNumber("CZ25596641"),
} as const

const czechSettings = { fiatCurrency: "CZK" } as const

describe("missingIdentityValues", () => {
  test("names the DIČ a VAT payer has not filled", () => {
    expect(missingIdentityValues({ ...payer, vatNumber: null })).toEqual([
      "vatNumber",
    ])
    expect(isIdentityComplete({ ...payer, vatNumber: null })).toBe(false)
  })

  test("asks a non-payer for no DIČ", () => {
    expect(missingIdentityValues(nonPayer)).toEqual([])
    expect(isIdentityComplete(nonPayer)).toBe(true)
  })

  test("names a missing register entry", () => {
    expect(missingIdentityValues({ ...payer, registerEntry: null })).toEqual([
      "registerEntry",
    ])
  })

  test("names every required value of an account with no identity", () => {
    expect(missingIdentityValues(undefined)).toEqual([
      "legalName",
      "addressLine",
      "city",
      "postalCode",
      "registrationNumber",
      "registerEntry",
    ])
  })
})

describe("documentsAreOffered", () => {
  test("shows on a Czech account in CZK", () => {
    expect(documentsAreOffered(payer, czechSettings)).toBe(true)
  })

  test("hides in another country or currency and while the settings have not loaded", () => {
    expect(
      documentsAreOffered({ ...payer, country: "SK" }, czechSettings)
    ).toBe(false)
    expect(documentsAreOffered(payer, { fiatCurrency: "EUR" })).toBe(false)
    expect(documentsAreOffered(payer, undefined)).toBe(false)
  })
})

describe("documentsAreOn", () => {
  test("is on where the section shows and the switch is on, whatever the identity lacks", () => {
    const withoutRegistrationNumber = { ...payer, registrationNumber: null }

    expect(documentsAreOn(withoutRegistrationNumber, czechSettings)).toBe(true)
  })

  test("is off while the switch is off or the section does not show", () => {
    expect(
      documentsAreOn({ ...payer, documentsIssuedFrom: null }, czechSettings)
    ).toBe(false)
    expect(
      documentsAreOn(payer, { ...czechSettings, fiatCurrency: "EUR" })
    ).toBe(false)
  })
})

describe("issuesDocuments", () => {
  test("issues while the section shows, the switch is on and the identity is complete", () => {
    expect(issuesDocuments(payer, czechSettings)).toBe(true)
    expect(issuesDocuments(nonPayer, czechSettings)).toBe(true)
  })

  test("does not issue on a Slovak account", () => {
    expect(issuesDocuments({ ...payer, country: "SK" }, czechSettings)).toBe(
      false
    )
  })

  test("does not issue on an account in EUR", () => {
    expect(
      issuesDocuments(payer, { ...czechSettings, fiatCurrency: "EUR" })
    ).toBe(false)
  })

  test("does not issue while the switch is off", () => {
    expect(
      issuesDocuments({ ...payer, documentsIssuedFrom: null }, czechSettings)
    ).toBe(false)
  })

  test("does not issue while the IČO is missing", () => {
    expect(
      issuesDocuments({ ...payer, registrationNumber: null }, czechSettings)
    ).toBe(false)
  })

  test("does not issue before the legal entity has synced", () => {
    expect(issuesDocuments(undefined, czechSettings)).toBe(false)
  })
})

describe("asksForVatRates", () => {
  test("asks on a VAT payer's account that issues documents", () => {
    expect(asksForVatRates(payer, czechSettings)).toBe(true)
  })

  test("does not ask a VAT payer whose documents switch is off", () => {
    const switchedOff = { ...payer, documentsIssuedFrom: null }

    expect(asksForVatRates(switchedOff, czechSettings)).toBe(false)
  })

  test("does not ask a non-payer that issues documents", () => {
    expect(asksForVatRates(nonPayer, czechSettings)).toBe(false)
  })
})
