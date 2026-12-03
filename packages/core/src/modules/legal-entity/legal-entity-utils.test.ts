import { sqliteFalse, sqliteTrue } from "@evolu/common"
import { describe, expect, test } from "vitest"

import { NonEmptyString255, TimestampMs } from "../shared/schema.ts"
import { Dic, Ico } from "./legal-entity-types.ts"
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
  seatStreet: NonEmptyString255("Lipová 12"),
  seatTown: NonEmptyString255("Brno"),
  seatPostalCode: NonEmptyString255("602 00"),
  ico: Ico("25596641"),
  dic: null,
  registerEntry: soleTraderRegisterEntry,
  documentsIssuedFrom: TimestampMs(1_805_000_000_000),
} as const

const payer = {
  ...nonPayer,
  vatPayer: sqliteTrue,
  dic: Dic("CZ25596641"),
} as const

const czechSettings = {
  fiatCurrency: "CZK",
  taxDocumentsEnabled: sqliteTrue,
} as const

describe("missingIdentityValues", () => {
  test("names the DIČ a VAT payer has not filled", () => {
    expect(missingIdentityValues({ ...payer, dic: null })).toEqual(["dic"])
    expect(isIdentityComplete({ ...payer, dic: null })).toBe(false)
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
      "seatStreet",
      "seatTown",
      "seatPostalCode",
      "ico",
      "registerEntry",
    ])
  })
})

describe("documentsAreOffered", () => {
  test("shows on a Czech account in CZK with the feature on", () => {
    expect(documentsAreOffered(payer, czechSettings)).toBe(true)
  })

  test("hides while the feature is off or the settings have not loaded", () => {
    expect(
      documentsAreOffered(payer, {
        ...czechSettings,
        taxDocumentsEnabled: null,
      })
    ).toBe(false)
    expect(documentsAreOffered(payer, undefined)).toBe(false)
  })
})

describe("documentsAreOn", () => {
  test("is on where the section shows and the switch is on, whatever the identity lacks", () => {
    const withoutIco = { ...payer, ico: null }

    expect(documentsAreOn(withoutIco, czechSettings)).toBe(true)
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

  test("does not issue while the experimental feature is off", () => {
    expect(
      issuesDocuments(payer, {
        ...czechSettings,
        taxDocumentsEnabled: sqliteFalse,
      })
    ).toBe(false)
  })

  test("does not issue while the switch is off", () => {
    expect(
      issuesDocuments({ ...payer, documentsIssuedFrom: null }, czechSettings)
    ).toBe(false)
  })

  test("does not issue while the IČO is missing", () => {
    expect(issuesDocuments({ ...payer, ico: null }, czechSettings)).toBe(false)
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

  test("does not ask a VAT payer whose experimental feature is off", () => {
    expect(
      asksForVatRates(payer, { ...czechSettings, taxDocumentsEnabled: null })
    ).toBe(false)
  })

  test("does not ask a non-payer that issues documents", () => {
    expect(asksForVatRates(nonPayer, czechSettings)).toBe(false)
  })
})
