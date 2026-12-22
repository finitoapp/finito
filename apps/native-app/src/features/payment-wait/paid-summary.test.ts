import { describe, expect, it } from "vitest"
import { documentActionsOf, paidMoneyOf } from "./paid-summary.ts"

describe("paidMoneyOf", () => {
  it("shows cash rounded to whole crowns as paid, with nothing to hand back or tip", () => {
    expect(
      paidMoneyOf({
        amount: 7_890,
        cashReceivedAmount: 7_900,
        receivedTipAmount: 0,
      })
    ).toEqual({ paid: 7_900, tip: null })
  })

  it("splits a tip out of what was paid", () => {
    expect(
      paidMoneyOf({
        amount: 400,
        cashReceivedAmount: null,
        receivedTipAmount: 60,
      })
    ).toEqual({ paid: 400, tip: { spend: 340, tip: 60 } })
    expect(
      paidMoneyOf({
        amount: 7_890,
        cashReceivedAmount: 8_000,
        receivedTipAmount: 100,
      })
    ).toEqual({ paid: 8_000, tip: { spend: 7_900, tip: 100 } })
  })
})

describe("documentActionsOf", () => {
  const no = {
    label: "documentQuestion.answer.withoutDocument",
    answer: { issue: "no" },
  } as const

  it("leaves EET to the switch only when the question asks it", () => {
    // EET undecided: the switch picks between the two document answers.
    expect(
      documentActionsOf([
        no,
        {
          label: "documentQuestion.answer.document",
          answer: { issue: "yes", eet: "no" },
        },
        {
          label: "documentQuestion.answer.documentPlusEet",
          answer: { issue: "yes", eet: "yes" },
        },
      ])
    ).toEqual({
      issue: { issue: "yes", eet: "yes" },
      issueWithoutEet: { issue: "yes", eet: "no" },
      withoutDocument: { issue: "no" },
    })
    // EET follows the document by itself: no switch.
    expect(
      documentActionsOf([
        no,
        {
          label: "documentQuestion.answer.documentAndEet",
          answer: { issue: "yes" },
        },
      ])
    ).toEqual({
      issue: { issue: "yes" },
      issueWithoutEet: null,
      withoutDocument: { issue: "no" },
    })
  })

  it("offers no Without document where the question has none", () => {
    // Only EET is asked: the document comes either way.
    expect(
      documentActionsOf([
        {
          label: "documentQuestion.answer.withoutEet",
          answer: { issue: "yes", eet: "no" },
        },
        {
          label: "documentQuestion.answer.reportEet",
          answer: { issue: "yes", eet: "yes" },
        },
      ])
    ).toEqual({
      issue: { issue: "yes", eet: "yes" },
      issueWithoutEet: { issue: "yes", eet: "no" },
      withoutDocument: null,
    })
    expect(documentActionsOf([no]).issue).toBeNull()
  })
})
