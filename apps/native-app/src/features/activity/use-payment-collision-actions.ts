import {
  acknowledgePaymentExcessSettlement,
  confirmPaymentPaidDespiteCancellation,
} from "@payky/core/modules/payment/payment-actions"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { mergeRepeatedTransfer } from "@payky/core/modules/reconciliation-claim/reconciliation-claim-actions"
import { refundsByPaymentIdQuery } from "@payky/core/modules/refund/refund-queries"
import { router } from "expo-router"
import { useState } from "react"
import { useRequirePermission } from "../../core/use-access.ts"
import { useConfirmedRun } from "../../hooks/use-confirmed-run.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useTranslation } from "../../hooks/use-translation.ts"

/**
 * The actions that resolve a payment's two collisions, as web's
 * `payment-detail.tsx` does: marking a canceled-but-funded payment paid is
 * `sell`, acknowledging an excess settlement is `refund` (access/0002), and
 * so is saying that its two transfers are one (payment/0047), Finito only.
 * `refund` opens the refund screen on a part of the payment, which starts
 * on the money that came in on top (refund/0005); its route asks for
 * `refund`.
 */
export function usePaymentCollisionActions(paymentId: PaymentId) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const confirmedRun = useConfirmedRun()
  const { require } = useRequirePermission()
  const isRefunded =
    useEvoluQuery(refundsByPaymentIdQuery(paymentId)).data.length > 0
  const [resolvePending, setResolvePending] = useState(false)
  const [excessResolvePending, setExcessResolvePending] = useState(false)

  const confirmPaid = async () => {
    if (
      !(await require("sell", "access.action.confirmPaidDespiteCancellation"))
    )
      return
    setResolvePending(true)
    await runToast(async (run) => {
      const result = await run(confirmPaymentPaidDespiteCancellation(paymentId))
      if (!result.ok) return "paymentDetail.collision.markPaid.error"
    })
    setResolvePending(false)
  }

  const acknowledgeExcess = async () => {
    if (!(await require("refund", "access.action.acknowledgeExcess"))) return
    setExcessResolvePending(true)
    await runToast(async (run) => {
      const result = await run(acknowledgePaymentExcessSettlement(paymentId))
      if (!result.ok) return "paymentDetail.excessCollision.acknowledge.error"
    })
    setExcessResolvePending(false)
  }

  const mergeTransfer = async () => {
    if (!(await require("refund", "access.action.acknowledgeExcess"))) return
    await confirmedRun(
      {
        title: t("paymentDetail.repeatedTransfer.confirm.title"),
        description: t(
          isRefunded
            ? "paymentDetail.repeatedTransfer.confirm.refundedDescription"
            : "paymentDetail.repeatedTransfer.confirm.description"
        ),
        confirmLabel: t("paymentDetail.repeatedTransfer.merge"),
        cancelLabel: t("paymentDetail.repeatedTransfer.confirm.cancel"),
      },
      mergeRepeatedTransfer(paymentId)
    )
  }

  const refund = () =>
    router.push({
      pathname: "/activity/[paymentId]/refund",
      params: { paymentId, choice: "part" },
    })

  return {
    isRefunded,
    resolvePending,
    excessResolvePending,
    confirmPaid,
    acknowledgeExcess,
    mergeTransfer,
    refund,
  }
}
