import {
  previewClosing,
  previewPaymentClosing,
} from "@payky/core/modules/closing/closing-actions"
import {
  closingsQuery,
  paymentMovementsQuery,
  refundMovementsQuery,
} from "@payky/core/modules/closing/closing-queries"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { useAtomValue } from "jotai"
import { useDeferredValue, useEffect } from "react"
import { accountAtom } from "../../atoms/account.ts"
import { useAppRun } from "../../hooks/use-app-run.ts"
import {
  useEvoluQuery,
  useOptionalEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"

/**
 * What a press made now on this device would write (`previewClosing`,
 * closing/0001): the Closings tab's unclosed movements and the press's
 * preview read the same plan. `startDay` is the first press's
 * (closing/0003); later presses ignore it.
 */
export function useClosingPreview({
  startDay = null,
  enabled = true,
}: {
  readonly startDay?: string | null
  readonly enabled?: boolean
} = {}) {
  const appRun = useAppRun()
  const account = useAtomValue(accountAtom)
  return useQuery({
    queryKey: ["closingPreview", account.id, startDay],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      await using run = appRun()
      await using reading = run.create({
        ...run.deps,
        deviceId: account.device.id,
        deviceAccountId: account.id,
      })
      return await reading.ok(previewClosing({ startDay }))
    },
  })
}

/**
 * A payment's part of the preview (`previewPaymentClosing`, closing/0008):
 * whether the next press takes its sale, or what holds it back, read from
 * its own rows only.
 */
export function usePaymentClosingPreview({
  paymentId,
  enabled,
}: {
  readonly paymentId: PaymentId
  readonly enabled: boolean
}) {
  const appRun = useAppRun()
  const account = useAtomValue(accountAtom)
  return useQuery({
    queryKey: ["paymentClosingPreview", account.id, paymentId],
    enabled,
    queryFn: async () => {
      await using run = appRun()
      await using reading = run.create({
        ...run.deps,
        deviceId: account.device.id,
        deviceAccountId: account.id,
      })
      return await reading.ok(previewPaymentClosing(paymentId))
    },
  })
}

/**
 * `useClosingPreview` kept current while a screen shows it: a sale
 * settling, a refund, a document issued or a closing syncing in changes
 * what the next press takes, so it reads again when the closings or the
 * movements the preview read change. It keeps loaded the movement queries
 * the last plan was read by (`ClosingPlan.reads`, closing/0009), each an
 * index seek, so its loads answer from these subscriptions; new reads are
 * deferred, so loading them suspends nothing on screen.
 */
export function useLiveClosingPreview({
  startDay = null,
}: {
  readonly startDay?: string | null
} = {}) {
  const closings = useEvoluQuery(closingsQuery).data
  const preview = useClosingPreview({ startDay })
  const { data: plan, refetch } = preview
  const reads = useDeferredValue(plan?.reads ?? null)
  const paymentsQuery = reads === null ? null : paymentMovementsQuery(reads)
  const refundsQuery = reads === null ? null : refundMovementsQuery(reads)
  usePreloadEvoluQueries([paymentsQuery, refundsQuery])
  const payments = useOptionalEvoluQuery(paymentsQuery).data
  const refunds = useOptionalEvoluQuery(refundsQuery).data
  // biome-ignore lint/correctness/useExhaustiveDependencies: the rows stand for the preview's inputs
  useEffect(() => {
    void refetch({ cancelRefetch: false })
  }, [closings, payments, refunds, refetch])
  return preview
}
