import { describe, expect, test } from "vitest"

import { IcoSchema, VatNumberSchema } from "./legal-entity-types.ts"

describe("IcoSchema", () => {
  test("accepts 8 digits whose last one is the mod-11 check digit", () => {
    expect(IcoSchema.safeParse("25596641").success).toBe(true)
    expect(IcoSchema.safeParse("73109525").success).toBe(true)
  })

  test("takes zero as the check digit where the weighted sum leaves 1", () => {
    expect(IcoSchema.safeParse("59952890").success).toBe(true)
    expect(IcoSchema.safeParse("59952891").success).toBe(false)
  })

  test("refuses a wrong check digit", () => {
    expect(IcoSchema.safeParse("25596642").success).toBe(false)
  })

  test("refuses anything but 8 digits", () => {
    expect(IcoSchema.safeParse("2559664").success).toBe(false)
    expect(IcoSchema.safeParse("255966410").success).toBe(false)
    expect(IcoSchema.safeParse("2559664A").success).toBe(false)
  })
})

describe("DicSchema", () => {
  test("accepts CZ followed by 8 to 10 digits", () => {
    expect(VatNumberSchema.safeParse("CZ25596641").success).toBe(true)
    expect(VatNumberSchema.safeParse("CZ9999999999").success).toBe(true)
  })

  test("refuses a value without the country prefix", () => {
    expect(VatNumberSchema.safeParse("25596641").success).toBe(false)
  })

  test("refuses fewer than 8 or more than 10 digits", () => {
    expect(VatNumberSchema.safeParse("CZ2559664").success).toBe(false)
    expect(VatNumberSchema.safeParse("CZ25596641123").success).toBe(false)
  })
})
