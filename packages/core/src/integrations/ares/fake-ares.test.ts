import { testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"

import { Ico } from "../../modules/legal-entity/legal-entity-types.ts"
import {
  createAresApiDep,
  lookUpAresIdentity,
  lookUpAresPremises,
  searchAresBusinesses,
} from "./ares-client.ts"
import { createFakeAres, withFakeAres } from "./fake-ares.ts"

describe("withFakeAres", () => {
  test("answers the register from the fake and leaves every other request to the device", async () => {
    const deviceRequests: string[] = []
    const aresApiDep = createAresApiDep()
    const fetchDep = withFakeAres(
      {
        fetch: async (input) => {
          deviceRequests.push(String(input))
          return new Response("{}")
        },
      },
      aresApiDep
    )
    await using run = testCreateRun({ ...fetchDep, ...aresApiDep })

    await expect(
      run.orThrow(lookUpAresIdentity(Ico("25596641")))
    ).resolves.toMatchObject({ legalName: "Lípa Gastro s.r.o." })
    await fetchDep.fetch("https://api.yadio.io/exrates/CZK")

    expect(deviceRequests).toEqual(["https://api.yadio.io/exrates/CZK"])
  })
})

describe("createFakeAres", () => {
  const fakeRun = () => {
    const ares = createFakeAres()
    return testCreateRun({
      ...createAresApiDep(),
      fetch: async (input: RequestInfo | URL, init?: RequestInit) =>
        (await ares.fetch(input, init)) ??
        new Response("offline", { status: 503 }),
    })
  }

  test("answers the premises of Lípa Gastro's two cafés and none of a business outside the trade register", async () => {
    await using run = fakeRun()

    await expect(
      run.orThrow(lookUpAresPremises(Ico("25596641")))
    ).resolves.toEqual([
      { addressLine: "Vinohradská 34", city: "Praha 2", postalCode: "120 00" },
      { addressLine: "Bělehradská 7", city: "Praha 2", postalCode: "120 00" },
    ])
    await expect(
      run.orThrow(lookUpAresPremises(Ico("88403173")))
    ).resolves.toEqual([])
  })

  test("finds its businesses by any part of the name, in any case and without diacritics", async () => {
    await using run = fakeRun()

    await expect(
      run.orThrow(searchAresBusinesses("LIPA gastro"))
    ).resolves.toEqual([
      {
        registrationNumber: "25596641",
        legalName: "Lípa Gastro s.r.o.",
        city: "Praha 1",
      },
    ])
    await expect(
      run.orThrow(searchAresBusinesses("javor"))
    ).resolves.toMatchObject([
      { legalName: "Tomáš Javorek" },
      { legalName: "Javor Catering s.r.o." },
    ])
  })
})
