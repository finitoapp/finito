import { describe, expect, test } from "vitest"
import { testPolicyChanges } from "../../testing/tax-documents.ts"
import type { MethodPolicy } from "../method-policy/method-policy-types.ts"
import { TimestampMs } from "../shared/schema.ts"
import {
  asksNextTime,
  documentDecision,
  eetDecision,
} from "./tax-document-decision-utils.ts"

const settledAt = TimestampMs(2_000)
const card = (policy: MethodPolicy, from = 0) =>
  testPolicyChanges([{ group: "card", policy, from }])

describe("documentDecision", () => {
  test("staff's answer wins over the policy, and an unset or asking group waits for one", () => {
    const decide = (changes: ReturnType<typeof card>, issue?: "yes" | "no") =>
      documentDecision({ changes, group: "card", settledAt, issue })

    expect(decide([])).toBe("undecided")
    expect(decide(card("ask"))).toBe("undecided")
    expect(decide(card("never"))).toBe("declined")
    expect(decide(card("always", 2_000))).toBe("issue")
    expect(decide(card("never"), "yes")).toBe("issue")
    expect(decide(card("always"), "no")).toBe("declined")
    expect(decide([], "no")).toBe("declined")
  })

  test("the policy in force when the payment settled decides, whatever was saved after", () => {
    const decide = (changes: ReturnType<typeof card>) =>
      documentDecision({ changes, group: "card", settledAt, issue: undefined })

    // Re-saving "always", or switching to "ask" or "never", after the
    // settlement leaves it issued.
    for (const later of ["always", "ask", "never"] as const) {
      expect(
        decide(
          testPolicyChanges([
            { group: "all", policy: "always", from: 1_000 },
            { group: "card", policy: later, from: 3_000 },
          ])
        )
      ).toBe("issue")
    }
    // A group unset at the settlement stays undecided, however it is set later.
    expect(decide(card("always", 2_001))).toBe("undecided")
    // An offline device's older save does not reach past a newer one.
    expect(
      decide(
        testPolicyChanges([
          { group: "card", policy: "never", from: 1_500 },
          { group: "card", policy: "always", from: 1_000 },
        ])
      )
    ).toBe("declined")
    // Another group's change does not touch this one.
    expect(
      decide(
        testPolicyChanges([
          { group: "card", policy: "never", from: 1_000 },
          { group: "cash", policy: "always", from: 1_500 },
        ])
      )
    ).toBe("declined")
  })

  test("asks next time only while the group has no policy at all", () => {
    expect(asksNextTime([], "card")).toBe(true)
    expect(asksNextTime(card("always", 5_000), "cash")).toBe(true)
    expect(asksNextTime(card("ask", 5_000), "card")).toBe(false)
  })
})

describe("eetDecision", () => {
  test("a missing EET policy asks, and staff's answer or the group's policy at the settlement decides", () => {
    const decide = (changes: ReturnType<typeof card>, eet?: "yes" | "no") =>
      eetDecision({ changes, group: "card", settledAt, eet })

    expect(decide([])).toBe("undecided")
    expect(decide(card("always"))).toBe("report")
    expect(decide(card("always", 2_001))).toBe("undecided")
    expect(decide(card("never"))).toBe("skip")
    expect(decide(card("never"), "yes")).toBe("report")
    expect(decide([], "no")).toBe("skip")
  })
})
