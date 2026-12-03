import { describe, expect, test } from "vitest"
import { z } from "zod"

import { optionalDicCodec, optionalIcoCodec } from "./business-identity-form.ts"

describe("optionalIcoCodec", () => {
  test("reads a blank field as no IČO and writes none back as blank", () => {
    expect(z.decode(optionalIcoCodec, "  ")).toBeNull()
    expect(z.encode(optionalIcoCodec, null)).toBe("")
  })

  test("trims the IČO it accepts", () => {
    expect(z.decode(optionalIcoCodec, " 25596641 ")).toBe("25596641")
  })

  test("refuses an IČO with a wrong check digit", () => {
    expect(z.safeDecode(optionalIcoCodec, "25596642").success).toBe(false)
  })
})

describe("optionalDicCodec", () => {
  test("reads a blank field as no DIČ", () => {
    expect(z.decode(optionalDicCodec, "")).toBeNull()
  })

  test("stores a DIČ typed in lower case in upper case", () => {
    expect(z.decode(optionalDicCodec, " cz25596641 ")).toBe("CZ25596641")
  })

  test("refuses a DIČ without the country prefix", () => {
    expect(z.safeDecode(optionalDicCodec, "25596641").success).toBe(false)
  })
})
