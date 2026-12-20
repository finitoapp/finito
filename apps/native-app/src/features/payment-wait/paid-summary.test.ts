import { describe, expect, it } from "vitest"
import { documentActionsOf, paidMoneyOf } from "./paid-summary.ts"

describe("paidMoneyOf", () => {
  it("shows the change only when more cash came than the amount", () => {
    expect(
      paidMoneyOf({
        amount: 340,
        cashReceivedAmount: 500,
        receivedTipAmount: 0,
      })
    ).toEqual({ change: { received: 500, change: 160 }, tip: null })
    expect(
      paidMoneyOf({
        amount: 340,
        cashReceivedAmount: 340,
        receivedTipAmount: 0,
      }).change
    ).toBeNull()
    expect(
      paidMoneyOf({
        amount: 340,
        cashReceivedAmount: null,
        receivedTipAmount: 0,
      }).change
    ).toBeNull()
  })

  it("splits a tip out of the amount", () => {
    expect(
      paidMoneyOf({
        amount: 400,
        cashReceivedAmount: null,
        receivedTipAmount: 60,
      }).tip
    ).toEqual({ spend: 340, tip: 60 })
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
