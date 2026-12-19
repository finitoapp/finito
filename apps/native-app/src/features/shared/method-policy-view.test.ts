import { currentMethodPolicies } from "@payky/core/modules/method-policy/method-policy-utils"
import { testPolicyChanges } from "@payky/core/testing/tax-documents"
import { describe, expect, test } from "vitest"
import {
  eetWarningView,
  methodPolicyView,
  policyChoice,
} from "./method-policy-view.ts"

describe("methodPolicyView", () => {
  test("no policy leaves every group unset, and all methods unset", () => {
    const view = methodPolicyView({})
    expect(view.allState).toBe("unset")
    expect(view.all).toBeNull()
    expect(view.groups.map(({ policy }) => policy)).toEqual([
      null,
      null,
      null,
      null,
      null,
    ])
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
    expect(view).toMatchObject({ all: "always", allState: "same" })
  })

  test("groups that differ, or one set among unset ones, are mixed", () => {
    const one = { card: "never" } as const
    expect(methodPolicyView(one)).toMatchObject({
      all: null,
      allState: "mixed",
    })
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
      ).allState
    ).toBe("mixed")
  })
})

describe("policyChoice", () => {
  test("selects the one policy, per method while groups differ or once picked, none while unset", () => {
    const same = methodPolicyView({
      cash: "ask",
      card: "ask",
      transfer: "ask",
      bitcoin: "ask",
      qerkoPayment: "ask",
    })
    expect(policyChoice(same, false)).toBe("ask")
    expect(policyChoice(same, true)).toBe("perMethod")
    expect(policyChoice(methodPolicyView({ card: "never" }), false)).toBe(
      "perMethod"
    )
    expect(policyChoice(methodPolicyView({}), false)).toBeNull()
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
