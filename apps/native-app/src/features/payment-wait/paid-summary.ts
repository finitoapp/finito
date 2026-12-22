import type {
  DocumentAnswer,
  DocumentQuestionButton,
} from "../shared/document-question.ts"

/**
 * The money on the Paid screen (design/0020): what was paid, for cash the
 * cash received, and the purchase and the tip inside it, `null` without a
 * tip. Cash above the rounded charge is the tip (payment/0043), never change
 * to hand back.
 */
export interface PaidMoney {
  readonly paid: number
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
}): PaidMoney => {
  const paid = cashReceivedAmount ?? amount
  return {
    paid,
    tip:
      receivedTipAmount > 0
        ? { spend: paid - receivedTipAmount, tip: receivedTipAmount }
        : null,
  }
}

/**
 * What the Paid screen offers for a document question (design/0020): the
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
