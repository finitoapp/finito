import {
  DateIso,
  evoluJsonArrayFrom,
  type KyselyNotNull,
  kyselySql,
  sqliteTrue,
} from "@evolu/common"
import type { SqlBool } from "kysely"
import { createQuery } from "../../evolu/schema.ts"
import { cacheQuery, sqlIdsIn } from "../shared/evolu-utils.ts"
import type { TimestampMs } from "../shared/schema.ts"
import type { PaymentId } from "./payment-types.ts"

/**
 * What each payment of a page of Activity's list is tied to beyond its own
 * row (navigation/0020): the documents issued for it, with their numbers and
 * kinds read from their content, and the closings that took its sale. The
 * list draws them as the row's links.
 */
export const paymentLinksQuery = cacheQuery(
  (paymentIds: ReadonlyArray<PaymentId>) =>
    createQuery((db) =>
      db
        .selectFrom("payment")
        .select("payment.id")
        .select((eb) => [
          evoluJsonArrayFrom(
            eb
              .selectFrom("taxDocument")
              .select([
                "taxDocument.id",
                "taxDocument.refundId",
                "taxDocument.originalDocumentId",
                kyselySql<string>`json_extract("taxDocument"."contentJson", '$.number')`.as(
                  "number"
                ),
                kyselySql<string>`json_extract("taxDocument"."contentJson", '$.kind')`.as(
                  "kind"
                ),
              ])
              .whereRef("taxDocument.paymentId", "=", "payment.id")
              .where("taxDocument.isDeleted", "is not", sqliteTrue)
              .where("taxDocument.contentJson", "is not", null)
              .orderBy("taxDocument.createdAt")
          ).as("documents"),
          evoluJsonArrayFrom(
            eb
              .selectFrom("closingEntry")
              .innerJoin("closing", "closing.id", "closingEntry.closingId")
              .select(["closing.id", "closing.year", "closing.serial"])
              .whereRef("closingEntry.paymentId", "=", "payment.id")
              .where("closingEntry.isDeleted", "is not", sqliteTrue)
              .where("closingEntry.kind", "=", "sale")
              .where("closing.isDeleted", "is not", sqliteTrue)
              .where("closing.year", "is not", null)
              .where("closing.serial", "is not", null)
              .$narrowType<{ year: KyselyNotNull; serial: KyselyNotNull }>()
          ).as("closings"),
        ])
        .where(kyselySql<SqlBool>`"payment"."id" in ${sqlIdsIn(paymentIds)}`)
    )
)

/** How far back Activity looks for money still missing (navigation/0021). */
export const awaitingMoneyWindowDays = 40

/**
 * The payments of the last `awaitingMoneyWindowDays` still waiting for
 * their money at `now`: not canceled, not confirmed, no claim, not expired.
 * Activity's "money missing" filter (navigation/0020) lists them by id. The
 * window keeps it a seek of `payment_createdAt`: nothing on a payment says
 * it was paid (its claims do), so without it every payment ever taken is
 * checked, on every write while Activity is open (navigation/0021).
 */
export const paymentIdsAwaitingMoneyQuery = cacheQuery((now: TimestampMs) =>
  createQuery((db) =>
    db
      .selectFrom("payment")
      .select("payment.id")
      .where(
        "payment.createdAt",
        ">=",
        DateIso.orThrow(
          new Date(now - awaitingMoneyWindowDays * 86_400_000).toISOString()
        )
      )
      .where("payment.isDeleted", "is not", sqliteTrue)
      // Unary `+` keeps SQLite off `payment_canceledAt` and
      // `payment_confirmedPaidAt`, which nearly every payment matches, so it
      // seeks the window instead.
      .where(kyselySql`+"payment"."canceledAt"`, "is", null)
      .where(kyselySql`+"payment"."confirmedPaidAt"`, "is", null)
      .where("payment.amount", "is not", null)
      .where((eb) =>
        eb.or([
          eb("payment.expiresAt", "is", null),
          eb("payment.expiresAt", ">", now),
        ])
      )
      .where(({ not, exists, selectFrom }) =>
        not(
          exists(
            selectFrom("reconciliationClaim")
              .innerJoin(
                "accountTransaction",
                "accountTransaction.id",
                "reconciliationClaim.accountTransactionId"
              )
              .select("reconciliationClaim.id")
              .whereRef("reconciliationClaim.paymentId", "=", "payment.id")
              .where("reconciliationClaim.isDeleted", "is not", sqliteTrue)
              .where("accountTransaction.isDeleted", "is not", sqliteTrue)
          )
        )
      )
  )
)
