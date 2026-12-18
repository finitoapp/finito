import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import type { DocumentQuestionButton } from "../shared/document-question.ts"

/**
 * What the Paid screen puts under its amount (design/0012): the change to
 * hand back for cash taken over the charge, and the tip inside the amount.
 * Either is `null` when there is none.
 */
export interface PaidMoney {
  readonly change: {
    readonly received: number
    readonly change: number
  } | null
  readonly tip: { readonly spend: number; readonly tip: number } | null
}

export const paidMoneyOf = ({
  amount,
  cashReceivedAmount,
  receivedTipAmount,
}: {
  readonly amount: number
  readonly cashReceivedAmount: number | null
  readonly receivedTipAmount: number
}): PaidMoney => ({
  change:
    cashReceivedAmount !== null && cashReceivedAmount > amount
      ? { received: cashReceivedAmount, change: cashReceivedAmount - amount }
      : null,
  tip:
    receivedTipAmount > 0
      ? { spend: amount - receivedTipAmount, tip: receivedTipAmount }
      : null,
})

/**
 * The line under a document question's answer, said from what the answer
 * does rather than its label, which two questions share ("Document" with
 * EET left out, or with EET not applying at all).
 */
export const answerHintKey = ({
  label,
  answer,
}: DocumentQuestionButton): TranslationKey => {
  if (answer.issue === "no") return "documentQuestion.hint.withoutDocument"
  if (
    answer.eet === "yes" ||
    label === "documentQuestion.answer.documentAndEet"
  )
    return "documentQuestion.hint.withEet"
  if (answer.eet === "no") return "documentQuestion.hint.withoutEet"
  return "documentQuestion.hint.document"
}
