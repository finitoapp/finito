import type {
  BillHistoryRow,
  PaymentHistoryIssueFlags,
  PaymentHistoryRow,
} from "@payky/app-shared/activity-history"
import type { BillId } from "@payky/core/modules/bill/bill-types"
import type { SaleListFilter } from "@payky/core/modules/bill/sale-list-queries"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { businessDayStart } from "@payky/core/modules/shared/business-day"
import { addDays } from "date-fns"
import { type BillAttention, billAttentionTones } from "./bill-attention.ts"
import { asksToAct, type PaymentAttention } from "./payment-attention.ts"

/**
 * One row of Finito's sales list: a bill together with its payments, oldest
 * first, or a payment with no bill (a keypad sale).
 */
export type Sale<B = BillHistoryRow, P = PaymentHistoryRow> =
  | {
      readonly type: "bill"
      readonly bill: B
      readonly payments: ReadonlyArray<P>
    }
  | { readonly type: "payment"; readonly payment: P }

/**
 * A page of sales from its ids (`saleListPageQuery`) and the rows read for
 * them, in the page's order. A sale whose rows are still loading (the page
 * moved on before them) is left out until they come.
 */
export const salesOfPage = <
  B extends { readonly id: BillId },
  P extends {
    readonly id: PaymentId
    readonly billId: BillId | null
    readonly createdAt: string
  },
>({
  page,
  bills,
  payments,
}: {
  readonly page: ReadonlyArray<{
    readonly billId: BillId | null
    readonly paymentId: PaymentId | null
  }>
  readonly bills: ReadonlyArray<B>
  readonly payments: ReadonlyArray<P>
}): ReadonlyArray<Sale<B, P>> => {
  const billsById = new Map(bills.map((bill) => [bill.id, bill]))
  const paymentsById = new Map(payments.map((payment) => [payment.id, payment]))
  const paymentsByBill = Map.groupBy(
    payments.toSorted((a, b) => a.createdAt.localeCompare(b.createdAt)),
    (payment) => payment.billId
  )
  return page.flatMap((row): ReadonlyArray<Sale<B, P>> => {
    const bill = row.billId === null ? undefined : billsById.get(row.billId)
    if (bill !== undefined)
      return [
        { type: "bill", bill, payments: paymentsByBill.get(bill.id) ?? [] },
      ]
    const payment =
      row.paymentId === null ? undefined : paymentsById.get(row.paymentId)
    return payment === undefined ? [] : [{ type: "payment", payment }]
  })
}

/**
 * How a bill's row draws its payments (navigation/0023). Whether it is
 * split, its method and a phone's summary go by the payments that took
 * money or still wait for it (`counted`): a canceled or expired attempt
 * that took none (`state.isVoid`) did not split it. Under a split bill a wide
 * window draws every payment as a sub-row, its failed attempts among them
 * (`subRows`); a bill whose only payment is such an attempt draws that one,
 * so its row does not look unpaid for no reason; otherwise an attempt is
 * left to the bill's detail.
 */
export const billPaymentRows = <
  P extends { readonly state: { readonly isVoid: boolean } },
>(
  payments: ReadonlyArray<P>
): {
  readonly counted: ReadonlyArray<P>
  readonly split: boolean
  readonly subRows: ReadonlyArray<P>
} => {
  const counted = payments.filter((payment) => !payment.state.isVoid)
  const split = counted.length > 1
  return {
    counted,
    split,
    subRows:
      split || (payments.length === 1 && counted.length === 0) ? payments : [],
  }
}

/**
 * The payments a day's card counts in its totals (navigation/0023): those
 * made that day, wherever their sale's row stands, a tab opened before the
 * day's end and paid after it on the day it was paid, as Statistics count
 * it. `day` is the midnight of a day that ends at `dayEndHour`
 * (settings/0014). `made` is every payment made since `since`
 * (`salePaymentsSinceQuery`), `loaded` the rows read of them. A day before
 * `since`, or one with a payment whose row is not loaded yet, is `null`:
 * its totals are left off rather than shown short.
 */
export const paymentsOfDay = <
  P extends { readonly id: PaymentId; readonly createdAt: string },
>({
  day,
  since,
  made,
  loaded,
  dayEndHour,
}: {
  readonly day: Date
  readonly since: number
  readonly made: ReadonlyArray<{
    readonly id: PaymentId
    readonly createdAt: string
  }>
  readonly loaded: ReadonlyMap<PaymentId, P>
  readonly dayEndHour: number
}): ReadonlyArray<P> | null => {
  const start = businessDayStart(day, dayEndHour)
  if (start.getTime() < since) return null
  // Compared as the ISO strings they are stored as: this runs over every
  // payment for every day listed.
  const from = start.toISOString()
  const to = businessDayStart(addDays(day, 1), dayEndHour).toISOString()
  const rows = made
    .filter(({ createdAt }) => createdAt >= from && createdAt < to)
    .map((payment) => loaded.get(payment.id))
  return rows.every((row): row is P => row !== undefined) ? rows : null
}

/** What a sale's row says needs attention: its bill's or one payment's. */
export type SaleAttention =
  | { readonly source: "bill"; readonly item: BillAttention }
  | {
      readonly source: "payment"
      readonly paymentId: PaymentId
      readonly item: PaymentAttention
    }

/** The pill an item draws: one per key on a sale's row. */
export const saleAttentionKey = (attention: SaleAttention): string => {
  if (attention.source === "bill") return `bill:${attention.item}`
  const { item } = attention
  switch (item.type) {
    case "issue":
      return item.issue
    // Each refund says how much of its own payment went back.
    case "refunded":
      return `refunded:${attention.paymentId}`
    default:
      return item.type
  }
}

/**
 * What a payment of a bill says on its sub-row under the bill: not its
 * bill's coverage, which the bill's row says itself.
 */
export const paymentAttentionUnderBill = (
  attention: ReadonlyArray<PaymentAttention>
): ReadonlyArray<PaymentAttention> =>
  attention.filter(
    (item) =>
      !(
        item.type === "issue" &&
        (item.issue === "billUnderpaid" || item.issue === "billOverpaid")
      )
  )

/**
 * A bill's row: its own attention, then its payments' (oldest first), each
 * pill once: two payments missing their documents ask once, and money
 * still awaited says how long the longest wait is. Overpaid is left out
 * when one payment's duplicate settlement ("Paid more than once") explains
 * it, as a payment's row already did (`derivePaymentHistoryRowState`).
 */
export const billSaleAttention = (
  bill: ReadonlyArray<BillAttention>,
  payments: ReadonlyArray<{
    readonly id: PaymentId
    readonly attention: ReadonlyArray<PaymentAttention>
  }>
): ReadonlyArray<SaleAttention> => {
  const hasIssue = (issue: keyof PaymentHistoryIssueFlags) =>
    payments.some((payment) =>
      payment.attention.some(
        (item) => item.type === "issue" && item.issue === issue
      )
    )
  const overpaidExplained =
    hasIssue("hasExcessSettlement") && !hasIssue("billOverpaid")
  const all: ReadonlyArray<SaleAttention> = [
    ...bill
      .filter((item) => !(item === "overpaid" && overpaidExplained))
      .map((item) => ({ source: "bill" as const, item })),
    ...payments.flatMap((payment) =>
      // How an attempt that took no money ended (an expired QR before the
      // cash) is left to its sub-row.
      paymentAttentionUnderBill(payment.attention)
        .filter((item) => item.type !== "ended")
        .map((item) => ({
          source: "payment" as const,
          paymentId: payment.id,
          item,
        }))
    ),
  ]
  return all.filter(
    (item, index) =>
      all.findIndex(
        (other) => saleAttentionKey(other) === saleAttentionKey(item)
      ) === index
  )
}

/** Whether the item asks staff to act, so its row takes the amber stripe. */
export const saleAsksToAct = (attention: SaleAttention): boolean =>
  attention.source === "bill"
    ? billAttentionTones[attention.item] === "attention"
    : asksToAct(attention.item)

/** The sales list's filters, in the order its chips show them. */
export const saleFilters = [
  "all",
  "missingDocument",
  "missingMoney",
  "refunded",
  "open",
  "discarded",
] as const
export type SaleFilter = (typeof saleFilters)[number]

/** What each filter holds: payments' ids, or bills' for open and discarded. */
export interface SaleFilterIds {
  readonly missingDocument: ReadonlyArray<PaymentId>
  readonly missingMoney: ReadonlyArray<PaymentId>
  readonly refunded: ReadonlyArray<PaymentId>
  readonly open: ReadonlyArray<BillId>
  readonly discarded: ReadonlyArray<BillId>
}

/**
 * The filter `?filter=` asks for: tax-document/0027's notification opens
 * the missing documents as `undecided`. An unknown one is all.
 */
export const resolveSaleFilter = (param: string | undefined): SaleFilter =>
  saleFilters.find(
    (filter) => filter === (param === "undecided" ? "missingDocument" : param)
  ) ?? "all"

/** What the page query reads for a filter: the ids it seeks. */
export const saleListFilterOf = (
  filter: SaleFilter,
  ids: SaleFilterIds
): SaleListFilter => {
  switch (filter) {
    case "all":
      return null
    case "open":
    case "discarded":
      return { bills: ids[filter] }
    default:
      return { payments: ids[filter] }
  }
}
