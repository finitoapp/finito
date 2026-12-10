import { describe, expect, test } from "vitest"

import { formatPostalAddress, isSamePostalAddress } from "./postal-address.ts"

const office = {
  addressLine: "Vodičkova 681/18",
  city: "Praha 1",
  postalCode: "110 00",
}

describe("formatPostalAddress", () => {
  test("writes the street, then the postal code and the city", () => {
    expect(formatPostalAddress(office)).toBe("Vodičkova 681/18, 110 00 Praha 1")
  })
})

describe("isSamePostalAddress", () => {
  test("is the same only when every part is", () => {
    expect(isSamePostalAddress(office, { ...office })).toBe(true)
    expect(isSamePostalAddress(office, { ...office, city: "Praha 2" })).toBe(
      false
    )
  })
})
