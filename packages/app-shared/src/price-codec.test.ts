import { Integer } from "@payky/core/modules/shared/schema"
import { describe, expect, it } from "vitest"
import { z } from "zod"
import {
  createOptionalPriceCodec,
  createPriceCodec,
} from "./catalog-item-form-schema.ts"

describe("createPriceCodec", () => {
  const codec = createPriceCodec({ currency: "CZK", discount: false })

  it("decodes a decimal amount into minor units", () => {
    expect(z.safeDecode(codec, "12.50").data).toBe(1250)
    expect(z.safeDecode(codec, "12,50").data).toBe(1250)
    expect(z.safeDecode(codec, "1").data).toBe(100)
  })

  it("rejects an amount the currency cannot hold", () => {
    expect(z.safeDecode(codec, "12.505").success).toBe(false)
    expect(z.safeDecode(codec, "abc").success).toBe(false)
    expect(z.safeDecode(codec, "-1").success).toBe(false)
    expect(z.safeDecode(codec, "").success).toBe(false)
  })

  it("decodes a zero price", () => {
    expect(z.safeDecode(codec, "0").data).toBe(0)
  })

  it("encodes minor units back to the currency's digits, none for a whole amount", () => {
    expect(z.encode(codec, Integer(1250))).toBe("12.50")
    expect(z.encode(codec, Integer(1205))).toBe("12.05")
    expect(z.encode(codec, Integer(5))).toBe("0.05")
    expect(z.encode(codec, Integer(100))).toBe("1")
    expect(z.encode(codec, Integer(0))).toBe("0")
  })
})

describe("createOptionalPriceCodec", () => {
  it("reads a blank field as no price, but not for a discount", () => {
    const item = createOptionalPriceCodec({ currency: "CZK", discount: false })
    const discount = createOptionalPriceCodec({
      currency: "CZK",
      discount: true,
    })

    expect(z.safeDecode(item, " ").data).toBeNull()
    expect(z.encode(item, null)).toBe("")
    expect(z.safeDecode(item, "12,50").data).toBe(1250)
    expect(z.safeDecode(item, "abc").success).toBe(false)
    expect(z.safeDecode(discount, "").success).toBe(false)
  })
})

describe("createPriceCodec for a discount", () => {
  const codec = createPriceCodec({ currency: "CZK", discount: true })

  // The sign was set when the discount was created and stays (catalog/0002):
  // the field shows and takes the amount alone.
  it("shows the amount without its sign", () => {
    expect(z.encode(codec, Integer(-1250))).toBe("12.50")
  })

  it("keeps the sign of what is typed", () => {
    expect(z.safeDecode(codec, "15").data).toBe(-1500)
  })

  it("refuses a discount of nothing and a typed sign", () => {
    expect(z.safeDecode(codec, "0").success).toBe(false)
    expect(z.safeDecode(codec, "-15").success).toBe(false)
  })
})
