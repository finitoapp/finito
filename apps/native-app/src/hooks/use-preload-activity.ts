import {
  defaultInfinitePageSize,
  firstInfinitePageQuery,
} from "@payky/app-shared/use-infinite-evolu-query"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { billsAmongQuery } from "@payky/core/modules/bill/bill-queries"
import type { BillId } from "@payky/core/modules/bill/bill-types"
import { saleListPageQuery } from "@payky/core/modules/bill/sale-list-queries"
import { paymentIdsAwaitingMoneyQuery } from "@payky/core/modules/payment/payment-links-queries"
import { paymentsOfSalesQuery } from "@payky/core/modules/payment/payment-queries"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { refundSummariesQuery } from "@payky/core/modules/refund/refund-queries"
import { TimestampMs } from "@payky/core/modules/shared/schema"
import { taxDocumentTriggerQuery } from "@payky/core/modules/tax-document/tax-document-queries"
import { useAtomValue } from "jotai"
import { useCallback } from "react"
import { evoluAtom } from "../atoms/evolu.ts"

/** A page of the sales list, unfiltered. */
export const salesPageQuery = (limit: number) => saleListPageQuery(limit, null)

/**
 * The minute `now` falls in, so a query of a window ending now (money
 * missing, the bills discarded) is cached a minute.
 */
export const minuteOf = (now: Date) =>
  TimestampMs(Math.floor(now.getTime() / 60_000) * 60_000)

/**
 * What Activity's sales list waits on as it opens, at the minute `minute`:
 * the first page, the refunds' summaries, the documents' trigger, the
 * payments still missing money (its rows' pills) and the settings (the hour
 * its days end at). The list preloads them itself (`usePreloadEvoluQueries`).
 */
export const salesListQueries = (minute: TimestampMs) =>
  [
    firstInfinitePageQuery(salesPageQuery),
    refundSummariesQuery,
    taxDocumentTriggerQuery,
    paymentIdsAwaitingMoneyQuery(minute),
    settingsQuery,
  ] as const

/**
 * The rows of a page's sales: its bills, and their payments with the
 * payments without a bill.
 */
export const salesOfPageQueries = (
  page: ReadonlyArray<{
    readonly billId: BillId | null
    readonly paymentId: PaymentId | null
  }>
) => {
  const bills = page.flatMap((row) => (row.billId === null ? [] : [row.billId]))
  const payments = page.flatMap((row) =>
    row.paymentId === null ? [] : [row.paymentId]
  )
  return [
    billsAmongQuery(bills),
    paymentsOfSalesQuery(payments, bills),
  ] as const
}

/**
 * Starts loading Activity's sales list as the press that opens it lands,
 * before the navigation renders anything, its first page's rows once the
 * page's ids are in: on a PAX A920Pro the payments list otherwise suspended
 * once it mounted, and rendered a second time ~270 ms later when its rows
 * came (2026-11-17).
 */
export function usePreloadActivity(): () => void {
  const evolu = useAtomValue(evoluAtom)
  return useCallback(() => {
    // Only warms Evolu's cache: the list reads, and reports, the same
    // queries itself.
    const [page, ...rest] = salesListQueries(minuteOf(new Date()))
    void Promise.allSettled([
      ...evolu.loadQueries(rest),
      (async () => {
        await Promise.allSettled(
          evolu.loadQueries([
            ...salesOfPageQueries(
              // The rows the list shows, not the one past them.
              (await evolu.loadQuery(page)).slice(0, defaultInfinitePageSize)
            ),
          ])
        )
      })(),
    ])
  }, [evolu])
}
