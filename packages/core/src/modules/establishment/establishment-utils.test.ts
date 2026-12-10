import { describe, expect, test } from "vitest"

import { NonEmptyString255 } from "../shared/schema.ts"
import { establishmentAddressOf } from "./establishment-utils.ts"

const premises = {
  addressLine: NonEmptyString255("Náměstí 3"),
  city: NonEmptyString255("Brno"),
  postalCode: NonEmptyString255("602 00"),
}

describe("establishmentAddressOf", () => {
  test("is the address once all three parts are filled", () => {
    expect(establishmentAddressOf(premises)).toEqual({
      addressLine: "Náměstí 3",
      city: "Brno",
      postalCode: "602 00",
    })
  })

  test("is none while a part is missing or no row exists", () => {
    expect(establishmentAddressOf({ ...premises, city: null })).toBeNull()
    expect(establishmentAddressOf(undefined)).toBeNull()
  })
})
