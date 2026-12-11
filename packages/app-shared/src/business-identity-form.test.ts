import { sqliteFalse, sqliteTrue } from "@evolu/common"
import { NonEmptyString255 } from "@payky/core/modules/shared/schema"
import { describe, expect, test } from "vitest"
import { z } from "zod"

import { paykyBrand } from "./brand.ts"
import {
  aresOfferText,
  optionalRegistrationNumberCodec,
  optionalVatNumberCodec,
} from "./business-identity-form.ts"
import { createTranslate } from "./i18n/translate.ts"

describe("optionalIcoCodec", () => {
  test("reads a blank field as no IČO and writes none back as blank", () => {
    expect(z.decode(optionalRegistrationNumberCodec, "  ")).toBeNull()
    expect(z.encode(optionalRegistrationNumberCodec, null)).toBe("")
  })

  test("trims the IČO it accepts", () => {
    expect(z.decode(optionalRegistrationNumberCodec, " 25596641 ")).toBe(
      "25596641"
    )
  })

  test("refuses an IČO with a wrong check digit", () => {
    expect(
      z.safeDecode(optionalRegistrationNumberCodec, "25596642").success
    ).toBe(false)
  })
})

describe("optionalDicCodec", () => {
  test("reads a blank field as no DIČ", () => {
    expect(z.decode(optionalVatNumberCodec, "")).toBeNull()
  })

  test("stores a DIČ typed in lower case in upper case", () => {
    expect(z.decode(optionalVatNumberCodec, " cz25596641 ")).toBe("CZ25596641")
  })

  test("refuses a DIČ without the country prefix", () => {
    expect(z.safeDecode(optionalVatNumberCodec, "25596641").success).toBe(false)
  })
})

describe("aresOfferText", () => {
  const t = createTranslate("cs", paykyBrand)

  test("shows a value as ARES holds it and the VAT status in words", () => {
    expect(aresOfferText(NonEmptyString255("Dlouhá 12"), t)).toBe("Dlouhá 12")
    expect(aresOfferText(sqliteTrue, t)).toBe("plátce DPH")
    expect(aresOfferText(sqliteFalse, t)).toBe("neplátce DPH")
  })
})
