import { documentInputRefusal } from "@payky/app-shared/payment-documents"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { answerDocumentQuestion } from "@payky/core/modules/tax-document/tax-document-actions"
import { useAtomValue } from "jotai"
import { accountAtom } from "../../atoms/account.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import type { DocumentAnswer } from "./document-question.ts"

/** Staff's answer, resolving `true` once saved; a failure shows its toast. */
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
  }
}
