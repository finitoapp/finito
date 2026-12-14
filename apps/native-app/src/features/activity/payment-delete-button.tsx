import { derivePaymentDetailState } from "@payky/app-shared/activity-detail"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { useNow } from "@payky/app-shared/use-now"
import {
  type DeleteUnpaidPaymentError,
  deleteUnpaidPayment,
} from "@payky/core/modules/payment/payment-actions"
import {
  paymentDetailQuery,
  paymentReconciliationsQuery,
} from "@payky/core/modules/payment/payment-queries"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { router } from "expo-router"
import { useRequirePermission } from "../../core/use-access.ts"
import { useConfirm } from "../../hooks/use-confirm.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useTranslation } from "../../hooks/use-translation.ts"

const deletePaymentErrorKeys = {
  PaymentNotFound: "paymentDetail.delete.error.generic",
  PaymentAlreadyPaid: "paymentDetail.delete.error.notDeletable",
  PaymentNotDeletable: "paymentDetail.delete.error.notDeletable",
  PaymentAttemptOpen: "paymentDetail.delete.error.attemptOpen",
} satisfies Record<DeleteUnpaidPaymentError["type"], TranslationKey>

/**
 * Whether the payment detail offers deleting the payment, for a payment
 * `deleteUnpaidPayment` takes (payment/0029), and the delete itself: the
 * permission, the confirm and the action, back to the list once done.
 * Deleting is `discard`, as canceling is.
 */
export function usePaymentDelete(paymentId: PaymentId) {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const runToast = useRunToast()
  const { require } = useRequirePermission()
  const [payment] = useEvoluQuery(paymentDetailQuery(paymentId)).data
  const reconciliations = useEvoluQuery(
    paymentReconciliationsQuery(paymentId)
  ).data
  const now = useNow([payment?.expiresAt ?? null])
  const canDelete =
    payment !== undefined &&
    derivePaymentDetailState({ payment, reconciliations, now }).canDelete

  const remove = async () => {
    if (!(await require("discard", "access.action.deletePayment"))) return
    const confirmed = await confirm({
      title: t("paymentDetail.delete.confirm.title"),
      description: t("paymentDetail.delete.confirm.description"),
      confirmLabel: t("paymentDetail.delete.confirm.confirm"),
      cancelLabel: t("paymentDetail.delete.confirm.cancel"),
      variant: "destructive",
    })
    if (!confirmed) return

    await runToast(async (run) => {
      const result = await run(deleteUnpaidPayment(paymentId))
      if (!result.ok) return deletePaymentErrorKeys[result.error.type]
      if (router.canGoBack()) router.back()
      else router.replace("/activity")
    })
  }

  return { canDelete, remove }
}
