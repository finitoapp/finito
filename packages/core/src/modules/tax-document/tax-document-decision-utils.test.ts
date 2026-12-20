import { describe, expect, test } from "vitest"
import {
  testPhone,
  testPolicyChanges,
  testStandardRate,
  testTill,
} from "../../testing/tax-documents.ts"
import type { MethodPolicy } from "../method-policy/method-policy-types.ts"
import { TimestampMs } from "../shared/schema.ts"
import {
  asksNextTime,
  type DocumentDecision,
  documentDecision,
  documentInputToWrite,
  eetDecision,
  type GivenInput,
} from "./tax-document-decision-utils.ts"
import type { TaxDocumentInput } from "./tax-document-types.ts"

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
  test("a missing EET policy reports, and staff's answer or the group's policy at the settlement decides", () => {
    const decide = (changes: ReturnType<typeof card>, eet?: "yes" | "no") =>
      eetDecision({ changes, group: "card", settledAt, eet })

    expect(decide([])).toBe("report")
    expect(decide(card("always"))).toBe("report")
    expect(decide(card("ask"))).toBe("undecided")
    expect(decide(card("never", 2_001))).toBe("report")
    expect(decide(card("never"))).toBe("skip")
    expect(decide(card("never"), "yes")).toBe("report")
    expect(decide([], "no")).toBe("skip")
  })
})

describe("documentInputToWrite", () => {
  const now = TimestampMs(9_000)
  const write = (
    given: GivenInput,
    decision: DocumentDecision | null,
    input: TaxDocumentInput | null = null,
    owner = testPhone
  ) =>
    documentInputToWrite({
      given,
      input,
      decided: decision === null ? null : { decision, owner },
      deviceId: testTill,
      now,
    })
  const earlier: TaxDocumentInput = {
    deviceId: testPhone,
    givenAt: TimestampMs(1_000),
    lineRates: [{ itemId: null, taxRateId: testStandardRate }],
    buyer: "none",
  }

  test("a no answers only an undecided payment (tax-document/0030)", () => {
    for (const decision of [null, "issue", "declined"] as const) {
      expect(write({ issue: "no" }, decision)).toEqual({ type: "none" })
      expect(write({ issue: "no", eet: "no" }, decision, earlier)).toEqual({
        type: "none",
      })
    }
    expect(write({ issue: "no" }, "undecided", earlier)).toEqual({
      type: "input",
      input: { ...earlier, issue: "no", deviceId: testTill, givenAt: now },
    })
  })

  test("a yes to a payment that gets a document anyway keeps only a first EET answer and its owner (tax-document/0028, 0030)", () => {
    expect(write({ issue: "yes" }, "issue", earlier)).toEqual({ type: "none" })
    expect(write({ issue: "yes", eet: "yes" }, "issue", earlier)).toEqual({
      type: "eetAnswer",
      input: { ...earlier, eet: "yes", eetGivenAt: now },
    })
    // Without a row the decided owner, or else this device, holds it.
    expect(write({ issue: "yes", eet: "no" }, "issue")).toEqual({
      type: "eetAnswer",
      input: { lineRates: [], deviceId: testPhone, eet: "no", eetGivenAt: now },
    })
    expect(
      documentInputToWrite({
        given: { issue: "yes", eet: "no" },
        input: null,
        decided: { decision: "issue", owner: null },
        deviceId: testTill,
        now,
      })
    ).toMatchObject({ type: "eetAnswer", input: { deviceId: testTill } })
    expect(
      write({ issue: "yes", eet: "yes" }, "issue", { ...earlier, eet: "no" })
    ).toEqual({ type: "none" })
  })

  test("any other answer or input moves the row to this device, an EET answer given already staying", () => {
    for (const decision of [null, "undecided", "declined"] as const) {
      expect(write({ issue: "yes", eet: "yes" }, decision, earlier)).toEqual({
        type: "input",
        input: {
          ...earlier,
          issue: "yes",
          eet: "yes",
          deviceId: testTill,
          givenAt: now,
        },
      })
    }
    expect(
      write({ issue: "yes", eet: "yes" }, "undecided", {
        ...earlier,
        eet: "no",
        eetGivenAt: TimestampMs(2_000),
      })
    ).toMatchObject({ type: "input", input: { eet: "no", eetGivenAt: 2_000 } })
    // Lines, a buyer or named items move it even when a document is decided.
    const buyer = { name: "Kavárna", address: "Praha", vatNumber: null }
    expect(write({ buyer, lineRates: [] }, "issue", earlier)).toEqual({
      type: "input",
      input: {
        ...earlier,
        buyer,
        lineRates: [],
        deviceId: testTill,
        givenAt: now,
      },
    })
    expect(write({ buyer: "none" }, null)).toEqual({
      type: "input",
      input: { lineRates: [], buyer: "none", deviceId: testTill, givenAt: now },
    })
  })
})
