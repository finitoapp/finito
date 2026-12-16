import { documentInputRefusal } from "@payky/app-shared/payment-documents"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import {
  eetSalesByPaymentIdQuery,
  eetSettingsQuery,
} from "@payky/core/modules/eet/eet-queries"
import { establishmentQuery } from "@payky/core/modules/establishment/establishment-queries"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import { saveMethodPolicy } from "@payky/core/modules/method-policy/method-policy-actions"
import { methodPolicyChangesQuery } from "@payky/core/modules/method-policy/method-policy-queries"
import type {
  MethodGroup,
  MethodPolicy,
} from "@payky/core/modules/method-policy/method-policy-types"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { answerDocumentQuestion } from "@payky/core/modules/tax-document/tax-document-actions"
import { paymentDocumentFactsQuery } from "@payky/core/modules/tax-document/tax-document-queries"
import {
  type PaymentDocumentsView,
  paymentDocumentDecision,
  toPaymentDocumentFacts,
} from "@payky/core/modules/tax-document/tax-document-utils"
import { taxRatesQuery } from "@payky/core/modules/tax-rate/tax-rate-queries"
import { useAtomValue } from "jotai"
import { accountAtom } from "../../atoms/account.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import {
  type DocumentAnswer,
  type DocumentQuestion,
  documentQuestionOf,
} from "./document-question.ts"

/** The question a paid payment leaves open (`documentQuestionOf`), Finito only. */
export function useDocumentQuestion(
  paymentId: PaymentId,
  view: PaymentDocumentsView
): DocumentQuestion | null {
  const account = useAtomValue(accountAtom)
  const [payment] = useEvoluQuery(paymentDocumentFactsQuery(paymentId)).data
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const documentPolicies = useEvoluQuery(
    methodPolicyChangesQuery("document")
  ).data
  const eetPolicies = useEvoluQuery(methodPolicyChangesQuery("eet")).data
  const [establishment] = useEvoluQuery(establishmentQuery).data
  const [settings] = useEvoluQuery(settingsQuery).data
  const taxRates = useEvoluQuery(taxRatesQuery).data
  const [eet] = useEvoluQuery(eetSettingsQuery).data
  const sales = useEvoluQuery(eetSalesByPaymentIdQuery(paymentId)).data

  if (account.demo !== null || payment === undefined) return null
  const facts = toPaymentDocumentFacts(payment, {
    legalEntity,
    documentPolicies,
    establishment,
    settings,
    taxRates,
  })
  // An answer this version cannot read is refused, so it is not asked.
  if (facts.unreadableInput) return null
  return documentQuestionOf({
    document: paymentDocumentDecision(facts),
    hasDocument: view.type === "issued",
    firstClaimedAt: facts.claims[0]?.claimedAt ?? null,
    eet:
      eet === undefined
        ? undefined
        : { enabledAt: eet.enabledAt, policies: eetPolicies },
    eetAnswer: facts.input?.eet,
    hasEetSale: sales.some((sale) => sale.extraFrom === null),
  })
}

/**
 * Staff's answer and the "next time" choice, each resolving `true` once
 * saved; a failure shows its toast.
 */
export function useAnswerDocumentQuestion() {
  const account = useAtomValue(accountAtom)
  const runToast = useRunToast()
  return {
    answer: (paymentId: PaymentId, answer: DocumentAnswer) =>
      runToast(async (run) => {
        await using answering = run.create({
          ...run.deps,
          deviceId: account.device.id,
          deviceAccountId: account.id,
        })
        return documentInputRefusal(
          await answering(answerDocumentQuestion({ paymentId, ...answer }))
        )
      }),
    saveNextTime: (group: MethodGroup, policy: MethodPolicy) =>
      runToast(async (run) => {
        await run.ok(saveMethodPolicy({ subject: "document", group, policy }))
      }),
  }
}
