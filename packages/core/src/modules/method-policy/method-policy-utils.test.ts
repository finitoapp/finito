import { describe, expect, test } from "vitest"
import { testPolicyChanges } from "../../testing/tax-documents.ts"
import {
  currentMethodPolicies,
  unsetMethodPolicy,
} from "./method-policy-utils.ts"

describe("currentMethodPolicies", () => {
  test("shows a group without an EET policy as always, and leaves a document one unset (eet/0032)", () => {
    const changes = testPolicyChanges([
      { group: "card", policy: "never", from: 1_000 },
    ])
    expect(currentMethodPolicies(changes, unsetMethodPolicy.eet)).toEqual({
      cash: "always",
      card: "never",
      transfer: "always",
      bitcoin: "always",
      qerkoPayment: "always",
    })
    expect(currentMethodPolicies(changes, unsetMethodPolicy.document)).toEqual({
      card: "never",
    })
  })
})
