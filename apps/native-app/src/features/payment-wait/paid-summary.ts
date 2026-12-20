import type {
  DocumentAnswer,
  DocumentQuestionButton,
} from "../shared/document-question.ts"

/**
 * What the Paid screen puts under its amount (design/0018): the change to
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
 * What the Paid screen offers for a document question (design/0018): the
 * document's actions answer with `issue`, or `issueWithoutEet` while the
 * EET switch, shown only when the question leaves EET to staff, is off;
 * "Without document" answers with `withoutDocument` where the question has
 * it. `issue` is `null` for a question that issues nothing.
 */
export interface DocumentActions {
  readonly issue: DocumentAnswer | null
  readonly issueWithoutEet: DocumentAnswer | null
  readonly withoutDocument: DocumentAnswer | null
}

export const documentActionsOf = (
  buttons: ReadonlyArray<DocumentQuestionButton>
): DocumentActions => {
  const issuing = buttons
    .map(({ answer }) => answer)
    .filter((answer) => answer.issue === "yes")
  const withEet = issuing.find((answer) => answer.eet === "yes")
  const withoutEet = issuing.find((answer) => answer.eet === "no")
  return {
    issue: withEet ?? issuing[0] ?? null,
    issueWithoutEet:
      withEet !== undefined && withoutEet !== undefined ? withoutEet : null,
    withoutDocument:
      buttons.find(({ answer }) => answer.issue === "no")?.answer ?? null,
  }
}
