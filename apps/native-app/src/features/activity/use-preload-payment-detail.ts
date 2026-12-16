import type { OwnerId } from "@evolu/common"
import { paymentDocumentQuestionQueries } from "@payky/app-shared/payment-documents"
import { claimedPaymentsByBillIdQuery } from "@payky/core/modules/bill/bill-coverage-queries"
import type { BillId } from "@payky/core/modules/bill/bill-types"
import { closingEntriesOfPaymentQuery } from "@payky/core/modules/closing/closing-queries"
import {
  paymentCardSwitchioDetailQuery,
  paymentDetailQuery,
  paymentReconciliationsQuery,
} from "@payky/core/modules/payment/payment-queries"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { keypadSaleLinesByPaymentIdQuery } from "@payky/core/modules/payment-line/payment-line-queries"
import { paymentNumberByPaymentIdQuery } from "@payky/core/modules/payment-number/payment-number-queries"
import { tablesQuery } from "@payky/core/modules/table/table-queries"
import { taxRatesQuery } from "@payky/core/modules/tax-rate/tax-rate-queries"
import { useAtomValue } from "jotai"
import { useCallback } from "react"
import { evoluAtom } from "../../atoms/evolu.ts"
import { useEetLogOwnerId } from "../../hooks/use-eet-log-owner-id.ts"
import { billStateQueries } from "../shared/use-bill-state.ts"
import { paymentEetAttemptsQuery } from "./payment-eet-attempts.tsx"
import { billLineSummaryDiffQueries } from "./use-bill-detail-data.ts"
import { paymentRefundsQueries } from "./use-payment-refund-state.ts"

/**
 * What a payment's detail and the cards under it read that needs only the
 * payment's id (and the EET log owner's, which the account fixes); the
 * blocks about its bill, once the bill is known, read
 * `paymentBillCardQueries`. Both are the screen's `usePreloadEvoluQueries`.
 */
export const paymentDetailQueries = (
  paymentId: PaymentId,
  eetLogOwnerId: OwnerId
) => [
  paymentDetailQuery(paymentId),
  paymentReconciliationsQuery(paymentId),
  paymentNumberByPaymentIdQuery(paymentId),
  paymentEetAttemptsQuery(eetLogOwnerId, paymentId),
  paymentCardSwitchioDetailQuery(paymentId),
  // Refunds and documents both read the payment's EET reversals.
  ...new Set([
    ...paymentRefundsQueries(paymentId),
    ...paymentDocumentQuestionQueries(paymentId),
  ]),
  closingEntriesOfPaymentQuery(paymentId),
  // What it paid for, which the paid lines' card reads for any payment,
  // and a keypad sale's lines.
  ...billLineSummaryDiffQueries(paymentId),
  keypadSaleLinesByPaymentIdQuery(paymentId),
  taxRatesQuery,
]

/**
 * What the blocks about the payment's bill read: its progress, the lines the
 * payment paid and the facts' bill row.
 */
export const paymentBillCardQueries = (
  billId: BillId,
  paymentId: PaymentId
) => [
  ...billStateQueries(billId),
  ...billLineSummaryDiffQueries(paymentId),
  tablesQuery,
  taxRatesQuery,
  claimedPaymentsByBillIdQuery(billId),
]

/**
 * Starts loading a payment's detail as the row that opens it is pressed,
 * its bill's blocks too when the row knows the bill: otherwise the screen
 * commits its skeleton, and the bill's blocks suspend a second time once
 * the payment names its bill, which React may hold back up to 300 ms.
 */
export function usePreloadPaymentDetail(): (
  paymentId: PaymentId,
  billId: BillId | null
) => void {
  const evolu = useAtomValue(evoluAtom)
  const eetLogOwnerId = useEetLogOwnerId()
  return useCallback(
    (paymentId: PaymentId, billId: BillId | null) => {
      // Only warms Evolu's cache: the screen reads, and reports, the same
      // queries itself.
      void Promise.allSettled(
        evolu.loadQueries([
          ...paymentDetailQueries(paymentId, eetLogOwnerId),
          ...(billId === null ? [] : paymentBillCardQueries(billId, paymentId)),
        ])
      )
    },
    [evolu, eetLogOwnerId]
  )
}
