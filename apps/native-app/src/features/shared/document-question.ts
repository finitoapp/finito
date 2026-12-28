import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { eetCoversPayment } from "@payky/core/modules/eet/eet-utils"
import type { MethodGroup } from "@payky/core/modules/method-policy/method-policy-types"
import type { MethodPolicyChange } from "@payky/core/modules/method-policy/method-policy-utils"
import type { TimestampMs } from "@payky/core/modules/shared/schema"
import {
  type EetDecision,
  eetDecision,
} from "@payky/core/modules/tax-document/tax-document-decision-utils"
import type { PaymentDocumentDecision } from "@payky/core/modules/tax-document/tax-document-utils"

/** What `answerDocumentQuestion` is given for one button. */
export interface DocumentAnswer {
  readonly issue: "yes" | "no"
  readonly eet?: "yes" | "no"
}

export interface DocumentQuestionButton {
  readonly label: TranslationKey
  readonly answer: DocumentAnswer
}

/**
 * The one question staff answer for a paid payment (tax-document/0027):
 * `document` while its document is asked, `eet` while only EET is,
 * `declined` for a payment that gets none, which only the payment detail
 * offers to issue after all.
 */
export interface DocumentQuestion {
  readonly type: "document" | "eet" | "declined"
  readonly group: MethodGroup
  /** The group's document policy is unset, so "next time?" follows. */
  readonly asksNextTime: boolean
  readonly buttons: ReadonlyArray<DocumentQuestionButton>
}

export interface EetQuestionFacts {
  readonly enabledAt: TimestampMs | null
  /** The EET policy's changes, `methodPolicyChangesQuery("eet")`. */
  readonly policies: ReadonlyArray<MethodPolicyChange>
}

const no: DocumentQuestionButton = {
  label: "documentQuestion.answer.withoutDocument",
  answer: { issue: "no" },
}

/** The buttons for an asked document, by what EET would do with it. */
const documentButtons = {
  undecided: [
    no,
    {
      label: "documentQuestion.answer.document",
      answer: { issue: "yes", eet: "no" },
    },
    {
      label: "documentQuestion.answer.documentPlusEet",
      answer: { issue: "yes", eet: "yes" },
    },
  ],
  report: [
    no,
    {
      label: "documentQuestion.answer.documentAndEet",
      answer: { issue: "yes" },
    },
  ],
  skip: [
    no,
    { label: "documentQuestion.answer.document", answer: { issue: "yes" } },
  ],
} satisfies Record<EetDecision, ReadonlyArray<DocumentQuestionButton>>

const eetButtons: ReadonlyArray<DocumentQuestionButton> = [
  {
    label: "documentQuestion.answer.withoutEet",
    answer: { issue: "yes", eet: "no" },
  },
  {
    label: "documentQuestion.answer.reportEet",
    answer: { issue: "yes", eet: "yes" },
  },
]

const declinedButtons = {
  undecided: [
    {
      label: "documentQuestion.answer.issue",
      answer: { issue: "yes", eet: "no" },
    },
    {
      label: "documentQuestion.answer.issueAndReport",
      answer: { issue: "yes", eet: "yes" },
    },
  ],
  report: [
    { label: "documentQuestion.answer.issue", answer: { issue: "yes" } },
  ],
  skip: [{ label: "documentQuestion.answer.issue", answer: { issue: "yes" } }],
} satisfies Record<EetDecision, ReadonlyArray<DocumentQuestionButton>>

/**
 * The question a paid payment leaves open, `null` when none: no document
 * decision (not paid since documents are on), or both decided. EET counts
 * only while it is on, for a payment EET covers (`eetCoversPayment`, as
 * the EET job reads it) and not reported yet; otherwise it asks nothing,
 * as EET "never" does. A payment that holds a document already counts as
 * getting one. A payment corrected to cash that its first method's policy
 * keeps out of EET and cash's would not is asked: the correction reports
 * nothing by itself (payment/0044).
 */
export const documentQuestionOf = ({
  document,
  hasDocument,
  firstClaimedAt,
  eet,
  eetAnswer,
  hasEetSale,
}: {
  readonly document: PaymentDocumentDecision | null
  readonly hasDocument: boolean
  /** When the payment's first claim came, which EET counts from. */
  readonly firstClaimedAt: TimestampMs | null
  readonly eet: EetQuestionFacts | undefined
  readonly eetAnswer: "yes" | "no" | undefined
  readonly hasEetSale: boolean
}): DocumentQuestion | null => {
  if (document === null) return null
  const { group, paidAt } = document
  const eetCounts =
    eet !== undefined &&
    eetCoversPayment({ enabledAt: eet.enabledAt, firstClaimedAt }) &&
    !hasEetSale
  const eetDecides = (by: MethodGroup): EetDecision =>
    eetCounts
      ? eetDecision({
          changes: eet.policies,
          group: by,
          settledAt: paidAt,
          eet: eetAnswer,
        })
      : "skip"
  const decided = eetDecides(group)
  const eetSays: EetDecision =
    document.correctedToCash &&
    decided === "skip" &&
    eetDecides("cash") !== "skip"
      ? "undecided"
      : decided
  const decision = hasDocument ? "issue" : document.decision
  const question = (
    type: DocumentQuestion["type"],
    buttons: ReadonlyArray<DocumentQuestionButton>
  ): DocumentQuestion => ({
    type,
    group,
    asksNextTime: type === "document" && document.asksNextTime,
    buttons,
  })
  if (decision === "undecided") {
    return question("document", documentButtons[eetSays])
  }
  if (decision === "declined") {
    return question("declined", declinedButtons[eetSays])
  }
  return eetSays === "undecided" ? question("eet", eetButtons) : null
}
