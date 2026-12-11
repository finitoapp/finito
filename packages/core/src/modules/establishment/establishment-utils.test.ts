import { sqliteTrue } from "@evolu/common"
import { describe, expect, test } from "vitest"

import { NonEmptyString255 } from "../shared/schema.ts"
import {
  establishmentAddressOf,
  establishmentPrintState,
  printedEstablishmentAddress,
} from "./establishment-utils.ts"

const premises = {
  addressLine: NonEmptyString255("Náměstí 3"),
  city: NonEmptyString255("Brno"),
  postalCode: NonEmptyString255("602 00"),
}

const seat = {
  addressLine: NonEmptyString255("Lipová 12"),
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

describe("establishmentPrintState", () => {
  const switchedOn = { ...premises, printOnDocuments: sqliteTrue } as const

  test("prints the premises only while switched on, complete and apart from the sídlo", () => {
    expect(establishmentPrintState(switchedOn, seat)).toBe("printed")
    expect(printedEstablishmentAddress(switchedOn, seat)).toEqual(premises)
  })

  test("prints none while switched off, and keeps the address", () => {
    const switchedOff = { ...premises, printOnDocuments: null }
    expect(establishmentPrintState(switchedOff, seat)).toBe("off")
    expect(establishmentPrintState(undefined, seat)).toBe("off")
    expect(printedEstablishmentAddress(switchedOff, seat)).toBeNull()
    expect(establishmentAddressOf(switchedOff)).toEqual(premises)
  })

  test("prints none while switched on with a part missing or at the sídlo", () => {
    expect(establishmentPrintState({ ...switchedOn, city: null }, seat)).toBe(
      "incomplete"
    )
    expect(
      establishmentPrintState({ ...seat, printOnDocuments: sqliteTrue }, seat)
    ).toBe("sameAsSeat")
    expect(
      printedEstablishmentAddress(
        { ...seat, printOnDocuments: sqliteTrue },
        seat
      )
    ).toBeNull()
  })
})
