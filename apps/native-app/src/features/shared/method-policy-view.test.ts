import { currentMethodPolicies } from "@payky/core/modules/method-policy/method-policy-utils"
import { testPolicyChanges } from "@payky/core/testing/tax-documents"
import { describe, expect, test } from "vitest"
import { commonPolicy } from "./method-policy-view.ts"

describe("commonPolicy", () => {
  test("no policy reads as always for all methods", () => {
    expect(commonPolicy(currentMethodPolicies([]))).toBe("always")
  })

  test("one policy for every group is the common one", () => {
    expect(
      commonPolicy(
        currentMethodPolicies(
          testPolicyChanges([{ group: "all", policy: "never" }])
        )
      )
    ).toBe("never")
  })

  test("groups that differ, or one set among unset ones, have no one policy", () => {
    for (const changes of [
      testPolicyChanges([{ group: "card", policy: "never" }]),
      testPolicyChanges([
        { group: "all", policy: "ask" },
        { group: "cash", policy: "always", from: 1_000 },
      ]),
    ]) {
      expect(commonPolicy(currentMethodPolicies(changes))).toBeNull()
    }
  })
})
