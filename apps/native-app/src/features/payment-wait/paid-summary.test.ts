import { describe, expect, it } from "vitest"
import { answerHintKey, paidMoneyOf } from "./paid-summary.ts"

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

describe("answerHintKey", () => {
  it("says what each answer does", () => {
    expect(
      answerHintKey({
        label: "documentQuestion.answer.withoutDocument",
        answer: { issue: "no" },
      })
    ).toBe("documentQuestion.hint.withoutDocument")
    expect(
      answerHintKey({
        label: "documentQuestion.answer.document",
        answer: { issue: "yes", eet: "no" },
      })
    ).toBe("documentQuestion.hint.withoutEet")
    expect(
      answerHintKey({
        label: "documentQuestion.answer.documentPlusEet",
        answer: { issue: "yes", eet: "yes" },
      })
    ).toBe("documentQuestion.hint.withEet")
    // EET follows the document by itself here.
    expect(
      answerHintKey({
        label: "documentQuestion.answer.documentAndEet",
        answer: { issue: "yes" },
      })
    ).toBe("documentQuestion.hint.withEet")
    expect(
      answerHintKey({
        label: "documentQuestion.answer.document",
        answer: { issue: "yes" },
      })
    ).toBe("documentQuestion.hint.document")
  })
})
