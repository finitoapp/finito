import {
  DateIso,
  type KyselyNotNull,
  kyselySql,
  sqliteTrue,
} from "@evolu/common"
import type { ExpressionBuilder, Kysely, SqlBool } from "kysely"
import { createQuery } from "../../evolu/schema.ts"
import { awaitingMoneyWindowDays } from "../payment/payment-links-queries.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import { cacheQuery, sqlIdsIn } from "../shared/evolu-utils.ts"
import { TimestampMs } from "../shared/schema.ts"
import type { BillId } from "./bill-types.ts"

type AppDb =
  Parameters<Parameters<typeof createQuery>[0]>[0] extends Pick<
    Kysely<infer Db>,
    "selectFrom"
  >
    ? Db
    : never

/**
 * Which sales Finito's sales list shows: all of them, those with one of
 * `payments` (a filter the payments' ids answer: a missing document, money
 * still missing, a refund), or only the bills `bills` (open, discarded).
 */
export type SaleListFilter =
  | null
  | { readonly payments: ReadonlyArray<PaymentId> }
  | { readonly bills: ReadonlyArray<BillId> }

/**
 * A bill with something on it, a name or a payment: one that is not empty
 * (navigation/0017, `isEmptyBill`). Its items are counted as the lines'
 * added quantity less the removed, which is the count `isEmptyBill` folds
 * line by line as long as no removal took more than its line held.
 * ponytail: two devices removing the same item at once could leave a bill
 * with items that this sum reads as empty; fold the lines in SQL if it ever
 * shows.
 */
const isNotEmptyBill = (eb: ExpressionBuilder<AppDb, "bill">) =>
  eb.or([
    eb("bill.label", "is not", null),
    eb.exists(
      eb
        .selectFrom("payment")
        .select("payment.id")
        .whereRef("payment.billId", "=", "bill.id")
        .where("payment.isDeleted", "is not", sqliteTrue)
    ),
    eb(
      eb
        .selectFrom("billLine")
        .select(
          kyselySql<number>`total(iif("billLine"."kind" = 'add', "billLine"."quantity", -"billLine"."quantity"))`.as(
            "items"
          )
        )
        .whereRef("billLine.billId", "=", "bill.id"),
      ">",
      0
    ),
  ])

/**
 * A page of Finito's sales list, newest first: a sale is a bill that is not
 * empty, together with its payments, or a payment with no bill (a keypad
 * sale), at the time it was made. Only the ids, which the list then reads
 * through `billsAmongQuery` and `paymentsForSalesQuery`.
 *
 * One query over both, so a page is cut at one point in time. Each half
 * walks its own index newest first (`bill_createdAt`,
 * `payment_billId_createdAt`), SQLite merges them, and the limit stops both,
 * so a page costs its own length whatever the history's; a filter seeks its
 * ids instead.
 */
export const saleListPageQuery = cacheQuery(
  (limit: number, filter: SaleListFilter) => {
    const payments =
      filter !== null && "payments" in filter ? filter.payments : null
    const bills = filter !== null && "bills" in filter ? filter.bills : null
    return createQuery((db) =>
      db
        .selectFrom("bill")
        .select([
          kyselySql<BillId | null>`"bill"."id"`.as("billId"),
          kyselySql<PaymentId | null>`null`.as("paymentId"),
          "bill.createdAt",
        ])
        .where("bill.isDeleted", "is not", sqliteTrue)
        .where("bill.displayNumber", "is not", null)
        .where("bill.currency", "is not", null)
        .where(isNotEmptyBill)
        .$if(bills !== null, (query) =>
          query.where(
            kyselySql<SqlBool>`"bill"."id" in ${sqlIdsIn(bills ?? [])}`
          )
        )
        .$if(payments !== null, (query) =>
          query.where((eb) =>
            eb(
              "bill.id",
              "in",
              eb
                .selectFrom("payment")
                .select("payment.billId")
                .where(
                  kyselySql<SqlBool>`"payment"."id" in ${sqlIdsIn(payments ?? [])}`
                )
            )
          )
        )
        .unionAll((eb) =>
          eb
            .selectFrom("payment")
            .select([
              kyselySql<BillId | null>`null`.as("billId"),
              kyselySql<PaymentId | null>`"payment"."id"`.as("paymentId"),
              "payment.createdAt",
            ])
            // Unary `+` under a filter keeps SQLite on the filter's ids
            // rather than walking every payment without a bill for them.
            .where(
              payments === null
                ? kyselySql`"payment"."billId"`
                : kyselySql`+"payment"."billId"`,
              "is",
              null
            )
            .where("payment.isDeleted", "is not", sqliteTrue)
            .where("payment.amount", "is not", null)
            .where("payment.currency", "is not", null)
            .where("payment.tipAmount", "is not", null)
            .$if(payments !== null, (query) =>
              query.where(
                kyselySql<SqlBool>`"payment"."id" in ${sqlIdsIn(payments ?? [])}`
              )
            )
            // The bills' filters hold no payment without a bill, which a
            // constant false skips before reading any.
            .$if(bills !== null, (query) => query.where(kyselySql<SqlBool>`0`))
        )
        .orderBy("createdAt", "desc")
        .limit(limit)
    )
  }
)

/**
 * Every payment made since `since`, its id, bill and time: what a day's
 * totals on the sales list count (navigation/0023), each payment on the day
 * it was made rather than the day its bill was opened, a tab paid after
 * midnight or one opened before the list's oldest day among them. Its
 * filters are `paymentsOfSalesQuery`'s, so every id here has a row there. A
 * seek of `payment_createdAt` from `since`, the list's oldest day, so it
 * costs what the loaded days hold, not the history.
 */
export const salePaymentsSinceQuery = cacheQuery((since: TimestampMs) =>
  createQuery((db) =>
    db
      .selectFrom("payment")
      .select(["payment.id", "payment.billId", "payment.createdAt"])
      .where(
        "payment.createdAt",
        ">=",
        DateIso.orThrow(new Date(since).toISOString())
      )
      .where("payment.isDeleted", "is not", sqliteTrue)
      .where("payment.amount", "is not", null)
      .where("payment.currency", "is not", null)
      .where("payment.tipAmount", "is not", null)
      .$narrowType<{ createdAt: KyselyNotNull }>()
  )
)

/**
 * The open bills that are not empty, by the `closedAt` cache
 * `openBillsQuery` reads too: the sales list's Open filter and its count.
 */
export const openSaleBillIdsQuery = createQuery((db) =>
  db
    .selectFrom("bill")
    .select("bill.id")
    .where("bill.canceledAt", "is", null)
    .where("bill.closedAt", "is", null)
    .where("bill.confirmedClosedAt", "is", null)
    .where("bill.isDeleted", "is not", sqliteTrue)
    .where(isNotEmptyBill)
)

/**
 * The bills discarded in the last `awaitingMoneyWindowDays` before `now`
 * that are not empty, one staff closed despite the discarding (its
 * payments covered it) not among them: the sales list's Discarded filter
 * and its count, in Missing money's window (navigation/0021,
 * navigation/0023). The window keeps it a seek of `bill_canceledAt_closedAt`
 * over the window's discarded bills, never every bill discarded since the
 * business started, on every write while the list is open.
 */
export const discardedSaleBillIdsQuery = cacheQuery((now: TimestampMs) =>
  createQuery((db) =>
    db
      .selectFrom("bill")
      .select("bill.id")
      .where(
        "bill.canceledAt",
        ">",
        TimestampMs(now - awaitingMoneyWindowDays * 86_400_000)
      )
      .where("bill.confirmedClosedAt", "is", null)
      .where("bill.isDeleted", "is not", sqliteTrue)
      .where(isNotEmptyBill)
  )
)
