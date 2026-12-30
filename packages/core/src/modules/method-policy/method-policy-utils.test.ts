import { describe, expect, test } from "vitest"
import { testPolicyChanges } from "../../testing/tax-documents.ts"
import { currentMethodPolicies } from "./method-policy-utils.ts"

describe("currentMethodPolicies", () => {
  test("shows a group without a policy as always (eet/0032, tax-document/0039)", () => {
    const changes = testPolicyChanges([
      { group: "card", policy: "never", from: 1_000 },
    ])
    expect(currentMethodPolicies(changes)).toEqual({
      cash: "always",
      card: "never",
      transfer: "always",
      bitcoin: "always",
      qerkoPayment: "always",
    })
  })
})
