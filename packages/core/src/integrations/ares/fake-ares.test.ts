import { testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"

import { Ico } from "../../modules/legal-entity/legal-entity-types.ts"
import { createAresApiDep, lookUpAresIdentity } from "./ares-client.ts"
import { withFakeAres } from "./fake-ares.ts"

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
