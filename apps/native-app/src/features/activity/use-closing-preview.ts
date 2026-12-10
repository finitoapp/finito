import { useNow } from "@payky/app-shared/use-now"
import { previewClosing } from "@payky/core/modules/closing/closing-actions"
import {
  defaultStartDay,
  startDayCutoff,
} from "@payky/core/modules/closing/closing-number-utils"
import {
  closingsQuery,
  paymentMovementsQuery,
  refundMovementsQuery,
} from "@payky/core/modules/closing/closing-queries"
import { effectiveOpening } from "@payky/core/modules/closing/closing-utils"
import { TimestampMs } from "@payky/core/modules/shared/schema"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { useAtomValue } from "jotai"
import { useEffect } from "react"
import { accountAtom } from "../../atoms/account.ts"
import { useAppRun } from "../../hooks/use-app-run.ts"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"

/**
 * What a press made now on this device would write (`previewClosing`,
 * closing/0001): the Closings tab's unclosed movements, the press's preview
 * and a payment's closing line read the same plan. `startDay` is the first
 * press's (closing/0003); later presses ignore it.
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
 * `useClosingPreview` kept current while a screen shows it: a sale
 * settling, a refund, a document issued or a closing syncing in changes
 * what the next press takes, so it reads again when the closings or the
 * movements the preview reads change. It subscribes to them with the same
 * bound value the preview reads them with, so its loads answer from these
 * subscriptions.
 */
export function useLiveClosingPreview({
  startDay = null,
}: {
  readonly startDay?: string | null
} = {}) {
  const closings = useEvoluQuery(closingsQuery).data
  const now = useNow([])
  const since =
    effectiveOpening(closings)?.cutoffAt ??
    startDayCutoff(startDay ?? defaultStartDay(now)) ??
    TimestampMs(now.getTime())
  usePreloadEvoluQueries([
    paymentMovementsQuery(since),
    refundMovementsQuery(since),
  ])
  const payments = useEvoluQuery(paymentMovementsQuery(since)).data
  const refunds = useEvoluQuery(refundMovementsQuery(since)).data
  const preview = useClosingPreview({ startDay })
  const { refetch } = preview
  // biome-ignore lint/correctness/useExhaustiveDependencies: the rows stand for the preview's inputs
  useEffect(() => {
    void refetch({ cancelRefetch: false })
  }, [closings, payments, refunds, refetch])
  return preview
}
