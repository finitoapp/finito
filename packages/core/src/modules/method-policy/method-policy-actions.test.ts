import { testCreateRun } from "@evolu/common"
import { describe, expect, test } from "vitest"

import { createTestDateDep } from "../../testing/date-dep.ts"
import { createEvoluTest } from "../../testing/evolu.ts"
import { evoluTestDeps } from "../../testing/evolu-deps.ts"
import { saveMethodPolicy } from "./method-policy-actions.ts"
import { methodPolicyChangesQuery } from "./method-policy-queries.ts"
import { currentMethodPolicies } from "./method-policy-utils.ts"

describe("saveMethodPolicy", () => {
  test("adds a change per group from now and never rewrites an earlier one", async () => {
    await using testEvolu = await createEvoluTest()
    const { evolu } = testEvolu
    const clock = createTestDateDep()
    await using run = testCreateRun({
      ...evoluTestDeps(evolu),
      date: clock.date,
    })
    const savedAt = clock.date.now().getTime()

    await run.ok(
      saveMethodPolicy({ subject: "document", group: "all", policy: "ask" })
    )
    clock.advance(1_000)
    await run.ok(
      saveMethodPolicy({ subject: "document", group: "card", policy: "always" })
    )
    await run.ok(
      saveMethodPolicy({ subject: "eet", group: "transfer", policy: "never" })
    )

    const documents = await evolu.loadQuery(
      methodPolicyChangesQuery("document")
    )
    expect(documents).toHaveLength(6)
    expect(
      documents.filter((change) => change.methodGroup === "card")
    ).toMatchObject([
      { policy: "ask", effectiveFrom: savedAt },
      { policy: "always", effectiveFrom: savedAt + 1_000 },
    ])
    expect(currentMethodPolicies(documents)).toEqual({
      cash: "ask",
      card: "always",
      transfer: "ask",
      bitcoin: "ask",
      qerkoPayment: "ask",
    })
    expect(
      currentMethodPolicies(
        await evolu.loadQuery(methodPolicyChangesQuery("eet"))
      )
    ).toMatchObject({ cash: "always", transfer: "never" })
  })
})
