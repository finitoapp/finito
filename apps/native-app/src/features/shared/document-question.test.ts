import type { MethodPolicy } from "@payky/core/modules/method-policy/method-policy-types"
import { TimestampMs } from "@payky/core/modules/shared/schema"
import type { DocumentDecision } from "@payky/core/modules/tax-document/tax-document-decision-utils"
import { testPolicyChanges } from "@payky/core/testing/tax-documents"
import { describe, expect, test } from "vitest"
import {
  type DocumentQuestion,
  documentQuestionOf,
  type EetQuestionFacts,
} from "./document-question.ts"

const paidAt = TimestampMs(2_000)

const eetOn = (policy: MethodPolicy | null): EetQuestionFacts => ({
  enabledAt: TimestampMs(1_000),
  policies:
    policy === null ? [] : testPolicyChanges([{ group: "card", policy }]),
})

const ask = ({
  decision,
  eet,
  asksNextTime = true,
  hasDocument = false,
  firstClaimedAt = paidAt,
  eetAnswer,
  hasEetSale = false,
  correctedToCash = false,
}: {
  readonly decision: DocumentDecision
  readonly eet: EetQuestionFacts | undefined
  readonly asksNextTime?: boolean
  readonly hasDocument?: boolean
  readonly firstClaimedAt?: TimestampMs | null
  readonly eetAnswer?: "yes" | "no"
  readonly hasEetSale?: boolean
  readonly correctedToCash?: boolean
}): DocumentQuestion | null =>
  documentQuestionOf({
    document: {
      decision,
      group: "card",
      paidGroup: correctedToCash ? "cash" : "card",
      asksNextTime,
      owner: null,
      paidAt,
    },
    hasDocument,
    firstClaimedAt,
    eet,
    eetAnswer,
    hasEetSale,
  })

const buttons = (question: DocumentQuestion | null) =>
  question?.buttons.map(({ label, answer }) => [label, answer])

describe("documentQuestionOf", () => {
  test("an asked document offers the buttons EET's decision leaves open", () => {
    expect(buttons(ask({ decision: "undecided", eet: eetOn("ask") }))).toEqual([
      ["documentQuestion.answer.withoutDocument", { issue: "no" }],
      ["documentQuestion.answer.document", { issue: "yes", eet: "no" }],
      ["documentQuestion.answer.documentPlusEet", { issue: "yes", eet: "yes" }],
    ])
    expect(
      buttons(ask({ decision: "undecided", eet: eetOn("always") }))
    ).toEqual([
      ["documentQuestion.answer.withoutDocument", { issue: "no" }],
      ["documentQuestion.answer.documentAndEet", { issue: "yes" }],
    ])
    const withoutEet = [
      ["documentQuestion.answer.withoutDocument", { issue: "no" }],
      ["documentQuestion.answer.document", { issue: "yes" }],
    ]
    expect(
      buttons(ask({ decision: "undecided", eet: eetOn("never") }))
    ).toEqual(withoutEet)
    expect(buttons(ask({ decision: "undecided", eet: undefined }))).toEqual(
      withoutEet
    )
  })

  test("a missing EET policy asks nothing about EET, as it reports (eet/0032)", () => {
    expect(ask({ decision: "issue", eet: eetOn(null) })).toBeNull()
    expect(
      ask({ decision: "undecided", eet: eetOn("ask") })?.buttons
    ).toHaveLength(3)
    expect(
      ask({ decision: "undecided", eet: eetOn(null) })?.buttons
    ).not.toHaveLength(3)
  })

  test("EET asks nothing while off, for a payment first claimed before it was enabled, or once reported", () => {
    const off = { enabledAt: null, policies: [] }
    const later = { ...eetOn("ask"), enabledAt: TimestampMs(3_000) }
    expect(ask({ decision: "issue", eet: off })).toBeNull()
    expect(ask({ decision: "issue", eet: later })).toBeNull()
    // Settled since EET is on, but its first claim came before: the EET job
    // never reports it, so the app does not ask.
    expect(
      ask({
        decision: "issue",
        eet: eetOn("ask"),
        firstClaimedAt: TimestampMs(500),
      })
    ).toBeNull()
    expect(
      ask({ decision: "issue", eet: eetOn("ask"), hasEetSale: true })
    ).toBeNull()
  })

  test("a document that is issued anyway asks only EET, and nothing once EET is answered", () => {
    const eetOnly = ask({ decision: "issue", eet: eetOn("ask") })
    expect(eetOnly?.type).toBe("eet")
    expect(eetOnly?.asksNextTime).toBe(false)
    expect(buttons(eetOnly)).toEqual([
      ["documentQuestion.answer.withoutEet", { issue: "yes", eet: "no" }],
      ["documentQuestion.answer.reportEet", { issue: "yes", eet: "yes" }],
    ])
    expect(
      ask({ decision: "undecided", eet: eetOn("ask"), hasDocument: true })?.type
    ).toBe("eet")
    expect(
      ask({ decision: "issue", eet: eetOn("ask"), eetAnswer: "no" })
    ).toBeNull()
    expect(ask({ decision: "issue", eet: eetOn("always") })).toBeNull()
  })

  test("a declined payment offers to issue it, with the EET choice when EET asks", () => {
    expect(buttons(ask({ decision: "declined", eet: eetOn("ask") }))).toEqual([
      ["documentQuestion.answer.issue", { issue: "yes", eet: "no" }],
      ["documentQuestion.answer.issueAndReport", { issue: "yes", eet: "yes" }],
    ])
    expect(
      buttons(ask({ decision: "declined", eet: eetOn("always") }))
    ).toEqual([["documentQuestion.answer.issue", { issue: "yes" }]])
  })

  test("a card corrected to cash is asked about EET when only cash's policy would report it (payment/0044)", () => {
    const eet = (cash: MethodPolicy): EetQuestionFacts => ({
      enabledAt: TimestampMs(1_000),
      policies: testPolicyChanges([
        { group: "card", policy: "never" },
        { group: "cash", policy: cash },
      ]),
    })
    const corrected = { eet: eet("always"), correctedToCash: true }

    expect(ask({ ...corrected, decision: "issue" })?.type).toBe("eet")
    expect(
      ask({ ...corrected, decision: "declined" })?.buttons.map(
        ({ answer }) => answer
      )
    ).toEqual([
      { issue: "yes", eet: "no" },
      { issue: "yes", eet: "yes" },
    ])
    expect(ask({ ...corrected, decision: "issue", eetAnswer: "no" })).toBeNull()
    expect(
      ask({ ...corrected, decision: "issue", hasEetSale: true })
    ).toBeNull()
    expect(
      ask({ ...corrected, decision: "issue", eet: eet("never") })
    ).toBeNull()
    expect(
      ask({ ...corrected, decision: "issue", correctedToCash: false })
    ).toBeNull()
  })

  test("only an unset group's document question is followed by next time", () => {
    expect(ask({ decision: "undecided", eet: undefined })?.asksNextTime).toBe(
      true
    )
    expect(
      ask({
        decision: "undecided",
        eet: undefined,
        asksNextTime: false,
      })?.asksNextTime
    ).toBe(false)
    expect(ask({ decision: "declined", eet: undefined })?.asksNextTime).toBe(
      false
    )
  })

  test("a payment with no document decision asks nothing", () => {
    expect(
      documentQuestionOf({
        document: null,
        hasDocument: false,
        firstClaimedAt: paidAt,
        eet: eetOn("ask"),
        eetAnswer: undefined,
        hasEetSale: false,
      })
    ).toBeNull()
  })
})
