import { currentMethodPolicies } from "@payky/core/modules/method-policy/method-policy-utils"
import { testPolicyChanges } from "@payky/core/testing/tax-documents"
import { describe, expect, test } from "vitest"
import {
  eetWarningView,
  methodPolicyView,
  policyChoice,
} from "./method-policy-view.ts"

describe("methodPolicyView", () => {
  test("no policy shows always on every group and on all methods", () => {
    const view = methodPolicyView(currentMethodPolicies([]))
    expect(view.all).toBe("always")
    expect(new Set(view.groups.map(({ policy }) => policy))).toEqual(
      new Set(["always"])
    )
  })

  test("one policy for every group shows on all methods", () => {
    const view = methodPolicyView(
      currentMethodPolicies(
        testPolicyChanges([
          { group: "all", policy: "never" },
          { group: "all", policy: "always", from: 1_000 },
        ])
      )
    )
    expect(view.all).toBe("always")
  })

  test("groups that differ, or one set among unset ones, have no one policy", () => {
    const one = currentMethodPolicies(
      testPolicyChanges([{ group: "card", policy: "never" }])
    )
    expect(methodPolicyView(one).all).toBeNull()
    expect(
      methodPolicyView(one).groups.find(({ group }) => group === "card")
    ).toEqual({ group: "card", policy: "never" })
    expect(
      methodPolicyView(
        currentMethodPolicies(
          testPolicyChanges([
            { group: "all", policy: "ask" },
            { group: "cash", policy: "always", from: 1_000 },
          ])
        )
      ).all
    ).toBeNull()
  })
})

describe("policyChoice", () => {
  test("selects the one policy, per method while groups differ or once picked", () => {
    const allAsk = {
      cash: "ask",
      card: "ask",
      transfer: "ask",
      bitcoin: "ask",
      qerkoPayment: "ask",
    } as const
    const same = methodPolicyView(allAsk)
    expect(policyChoice(same, false)).toBe("ask")
    expect(policyChoice(same, true)).toBe("perMethod")
    expect(
      policyChoice(methodPolicyView({ ...allAsk, card: "never" }), false)
    ).toBe("perMethod")
  })
})

describe("eetWarningView", () => {
  test("maps the warnings to the alert and the disabled group rows", () => {
    expect(
      eetWarningView([
        { type: "documentsOff" },
        { type: "documentNever", group: "card" },
      ])
    ).toEqual({ documentsOff: true, documentNever: new Set(["card"]) })
    expect(eetWarningView([])).toEqual({
      documentsOff: false,
      documentNever: new Set(),
    })
  })
})
