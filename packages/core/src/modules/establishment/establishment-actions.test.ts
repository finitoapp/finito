import { testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"

import { createEvoluTest } from "../../testing/evolu.ts"
import { evoluTestDeps } from "../../testing/evolu-deps.ts"
import { NonEmptyString255 } from "../shared/schema.ts"
import {
  printEstablishmentAddress,
  saveEstablishmentAddress,
  setEstablishmentPrinting,
} from "./establishment-actions.ts"
import { establishmentQuery } from "./establishment-queries.ts"

describe("saveEstablishmentAddress", () => {
  test("saves only the parts given and clears a part saved as null", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))

    await run.ok(
      saveEstablishmentAddress({
        addressLine: NonEmptyString255("Náměstí 3"),
        city: NonEmptyString255("Brno"),
      })
    )
    await run.ok(
      saveEstablishmentAddress({ postalCode: NonEmptyString255("602 00") })
    )
    await expect
      .poll(() => evolu.loadQuery(establishmentQuery))
      .toMatchObject([
        { addressLine: "Náměstí 3", city: "Brno", postalCode: "602 00" },
      ])

    await run.ok(saveEstablishmentAddress({ city: null }))
    await expect
      .poll(() => evolu.loadQuery(establishmentQuery))
      .toMatchObject([
        { addressLine: "Náměstí 3", city: null, postalCode: "602 00" },
      ])
  }, 15_000)
})

describe("printing the establishment", () => {
  test("a picked address is saved whole with printing on, and switching it off keeps the address", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    await using run = testCreateRun(evoluTestDeps(evolu))
    const printed = {
      addressLine: "Náměstí 3",
      city: "Brno",
      postalCode: "602 00",
    }

    await run.ok(saveEstablishmentAddress({ city: NonEmptyString255("Brno") }))
    await expect
      .poll(() => evolu.loadQuery(establishmentQuery))
      .toMatchObject([{ city: "Brno", printOnDocuments: null }])

    await run.ok(
      printEstablishmentAddress({
        addressLine: NonEmptyString255("Náměstí 3"),
        city: NonEmptyString255("Brno"),
        postalCode: NonEmptyString255("602 00"),
      })
    )
    await expect
      .poll(() => evolu.loadQuery(establishmentQuery))
      .toMatchObject([{ ...printed, printOnDocuments: 1 }])

    await run.ok(setEstablishmentPrinting(false))
    await expect
      .poll(() => evolu.loadQuery(establishmentQuery))
      .toMatchObject([{ ...printed, printOnDocuments: null }])

    await run.ok(setEstablishmentPrinting(true))
    await expect
      .poll(() => evolu.loadQuery(establishmentQuery))
      .toMatchObject([{ ...printed, printOnDocuments: 1 }])
  }, 15_000)
})
