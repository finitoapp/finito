import {
  evoluJsonArrayFrom,
  type InferRow,
  type KyselyNotNull,
  kyselySql,
  sqliteTrue,
} from "@evolu/common"
import type { SqlBool } from "kysely"

import { createQuery } from "../../evolu/schema.ts"
import type { AccountTransactionKind } from "../account-transaction/account-transaction-types.ts"
import { cacheQuery } from "../shared/evolu-utils.ts"
import type { TimestampMs } from "../shared/schema.ts"
import { claimsOfPayment } from "../tax-document/tax-document-queries.ts"

const issuedOnSql = kyselySql`json_extract("taxDocument"."contentJson", '$.issuedOn')`

/**
 * Issued from `fromDay` to `lastDay` (Prague days, both included). The year
 * narrows the scan through its own index (`taxDocument_year_serial`): a
 * document's year is the Prague year of its issue.
 */
const issuedBetweenSql = (fromDay: string, lastDay: string) =>
  kyselySql<SqlBool>`"taxDocument"."year" between ${Number(fromDay.slice(0, 4))} and ${Number(lastDay.slice(0, 4))} and ${issuedOnSql} between ${fromDay} and ${lastDay}`

/**
 * The kind of the money that settled a sale document as it stands now: the
 * cash register's once staff corrected a card to cash (payment/0044), which
 * the frozen document does not say. It seeks by owner and id.
 */
const settledKindSql = (document: "taxDocument" | "replaced") =>
  kyselySql<AccountTransactionKind | null>`(
    select "settled"."kind" from "accountTransaction" as "settled"
    where "settled"."ownerId" = ${kyselySql.ref(`${document}.ownerId`)}
      and "settled"."id" = json_extract(${kyselySql.ref(`${document}.contentJson`)}, '$.settlement.accountTransactionId')
  )`

/**
 * The documents issued from `fromDay` to `lastDay` (`issuedBetweenSql`),
 * naming no payment (closing/0014), each with the receipt it replaced and
 * the number of the document that replaced it, if any (closing/0018), and
 * what their money is recorded as now.
 */
export const exportDocumentsQuery = cacheQuery(
  (fromDay: string, lastDay: string) =>
    createQuery((db) =>
      db
        .selectFrom("taxDocument")
        .leftJoin("taxDocument as replaced", (join) =>
          join
            .onRef("replaced.id", "=", "taxDocument.replacedDocumentId")
            .on("replaced.isDeleted", "is not", sqliteTrue)
        )
        .select([
          "taxDocument.id",
          "taxDocument.deviceId",
          "taxDocument.contentJson",
          "replaced.id as replacedId",
          "replaced.deviceId as replacedDeviceId",
          "replaced.contentJson as replacedContentJson",
          settledKindSql("taxDocument").as("settledKind"),
          settledKindSql("replaced").as("replacedSettledKind"),
        ])
        .select((expression) =>
          expression
            .selectFrom("taxDocument as replacement")
            .select(
              kyselySql<string>`json_extract("replacement"."contentJson", '$.number')`.as(
                "number"
              )
            )
            .whereRef("replacement.replacedDocumentId", "=", "taxDocument.id")
            .where("replacement.isDeleted", "is not", sqliteTrue)
            .where("replacement.contentJson", "is not", null)
            .limit(1)
            .as("replacedByNumber")
        )
        .where("taxDocument.isDeleted", "is not", sqliteTrue)
        .where("taxDocument.deviceId", "is not", null)
        .where("taxDocument.contentJson", "is not", null)
        .where(issuedBetweenSql(fromDay, lastDay))
        .orderBy(issuedOnSql)
        .orderBy(
          kyselySql`json_extract("taxDocument"."contentJson", '$.issuedAtTime')`
        )
        .orderBy(
          kyselySql`json_extract("taxDocument"."contentJson", '$.number')`
        )
        .orderBy("taxDocument.id")
        .$narrowType<{
          deviceId: KyselyNotNull
          contentJson: KyselyNotNull
        }>()
    )
)
export type ExportDocumentRow = InferRow<
  ReturnType<typeof exportDocumentsQuery>
>

/**
 * What splits the documents of `exportDocumentsQuery` by business activity
 * (closing/0012): the business activity of each item their lines name, and
 * for a correction of part of a payment (`partOfPayment`, or
 * `linesAndPartOfPayment` beside its own lines), whose part beyond the lines
 * names no item, its original's content, whose lines weigh that part and
 * whose items are the ones listed. An item of the default (`null`) is left
 * out.
 */
export const exportDocumentActivitiesQuery = cacheQuery(
  (fromDay: string, lastDay: string) =>
    createQuery((db) =>
      db
        .selectFrom("taxDocument")
        .leftJoin("taxDocument as original", (join) =>
          join
            .onRef("original.id", "=", "taxDocument.originalDocumentId")
            .on("original.isDeleted", "is not", sqliteTrue)
            .on(
              kyselySql<SqlBool>`json_extract("taxDocument"."contentJson", '$.corrects') in ('partOfPayment', 'linesAndPartOfPayment')`
            )
        )
        .select([
          "taxDocument.id",
          "original.contentJson as originalContentJson",
        ])
        .select((expression) => [
          // The original's corrections issued before this one, as
          // `issuedFirst` orders documents.
          evoluJsonArrayFrom(
            expression
              .selectFrom("taxDocument as sibling")
              .select("sibling.contentJson")
              .whereRef("sibling.originalDocumentId", "=", "original.id")
              .whereRef("sibling.id", "!=", "taxDocument.id")
              .where("sibling.isDeleted", "is not", sqliteTrue)
              .where("sibling.contentJson", "is not", null)
              .where(
                kyselySql<SqlBool>`(json_extract("sibling"."contentJson", '$.issuedOn'), json_extract("sibling"."contentJson", '$.issuedAtTime'), json_extract("sibling"."contentJson", '$.number')) < (json_extract("taxDocument"."contentJson", '$.issuedOn'), json_extract("taxDocument"."contentJson", '$.issuedAtTime'), json_extract("taxDocument"."contentJson", '$.number'))`
              )
              .$narrowType<{ contentJson: KyselyNotNull }>()
          ).as("earlierCorrections"),
          evoluJsonArrayFrom(
            expression
              .selectFrom("item")
              .select(["item.id", "item.businessActivityId"])
              .where(
                kyselySql<SqlBool>`"item"."id" in (select json_extract("line"."value", '$.itemId') from json_each(coalesce("original"."contentJson", "taxDocument"."contentJson"), '$.lines') as "line")`
              )
              .where("item.businessActivityId", "is not", null)
              .$narrowType<{ businessActivityId: KyselyNotNull }>()
          ).as("itemActivities"),
        ])
        .where("taxDocument.isDeleted", "is not", sqliteTrue)
        .where("taxDocument.contentJson", "is not", null)
        .where(issuedBetweenSql(fromDay, lastDay))
    )
)
export type ExportDocumentActivitiesRow = InferRow<
  ReturnType<typeof exportDocumentActivitiesQuery>
>

/** Every table's name, a deleted one's too, for the sales export (closing/0015). */
export const exportTableNamesQuery = createQuery((db) =>
  db
    .selectFrom("table")
    .select(["id", "name"])
    .where("name", "is not", null)
    .$narrowType<{ name: KyselyNotNull }>()
)

/** Every device's name, for the exports' device column. */
export const exportDeviceNamesQuery = createQuery((db) =>
  db
    .selectFrom("device")
    .select(["id", "name"])
    .where("name", "is not", null)
    .$narrowType<{ name: KyselyNotNull }>()
)

const isoOf = (at: TimestampMs): string => new Date(at).toISOString()

/**
 * The payments of the sales export of `[from, to)` (closing/0015): those
 * created in it, through `payment_createdAt`, and those a refund in it
 * returns money of, with the claims, documents and lines their movements
 * are made of.
 */
export const salesExportPaymentsQuery = cacheQuery(
  (from: TimestampMs, to: TimestampMs) =>
    createQuery((db) =>
      db
        .selectFrom("payment")
        .leftJoin("paymentCashRegister", (join) =>
          join
            .onRef("paymentCashRegister.id", "=", "payment.id")
            .on("paymentCashRegister.isDeleted", "is not", sqliteTrue)
        )
        .leftJoin("paymentNumber", (join) =>
          join
            .onRef("paymentNumber.id", "=", "payment.id")
            .on("paymentNumber.isDeleted", "is not", sqliteTrue)
        )
        .select([
          "payment.id",
          "payment.deviceId",
          "payment.tableId",
          "payment.amount",
          "payment.tipAmount",
          "payment.currency",
          "payment.canceledAt",
          "payment.confirmedPaidAt",
          "payment.createdAt",
          "paymentCashRegister.receivedAmount as cashReceivedAmount",
          "paymentNumber.serialNumber as paymentNumber",
          "paymentNumber.codeIndex as paymentCodeIndex",
          "paymentNumber.date as paymentNumberDate",
        ])
        .select((expression) => [
          claimsOfPayment(expression).as("claims"),
          evoluJsonArrayFrom(
            expression
              .selectFrom("taxDocument")
              .select([
                "taxDocument.id",
                "taxDocument.contentJson",
                "taxDocument.refundId",
                "taxDocument.originalDocumentId",
                "taxDocument.replacedDocumentId",
              ])
              .whereRef("taxDocument.paymentId", "=", "payment.id")
              .where("taxDocument.isDeleted", "is not", sqliteTrue)
              .where("taxDocument.deviceId", "is not", null)
              .where("taxDocument.contentJson", "is not", null)
              .orderBy("taxDocument.id")
              .$narrowType<{ contentJson: KyselyNotNull }>()
          ).as("documents"),
          evoluJsonArrayFrom(
            expression
              .selectFrom("paymentLine")
              .innerJoin("item", "item.id", "paymentLine.itemId")
              .select([
                "item.taxRateId",
                "item.businessActivityId",
                "paymentLine.totalAmount",
                "paymentLine.discountShare",
              ])
              .whereRef("paymentLine.paymentId", "=", "payment.id")
              .where("paymentLine.isDeleted", "is not", sqliteTrue)
              .where("paymentLine.totalAmount", "is not", null)
              .orderBy("paymentLine.id")
              .$narrowType<{ totalAmount: KyselyNotNull }>()
          ).as("lines"),
        ])
        .where(
          kyselySql<SqlBool>`"payment"."id" in (
            select "id" from "payment"
              where "createdAt" >= ${isoOf(from)} and "createdAt" < ${isoOf(to)} and "isDeleted" is not ${sqliteTrue}
            union all select "paymentId" from "refund"
              where "refundedAt" >= ${from} and "refundedAt" < ${to} and "isDeleted" is not ${sqliteTrue})`
        )
        .where("payment.isDeleted", "is not", sqliteTrue)
        .where("payment.amount", "is not", null)
        .where("payment.tipAmount", "is not", null)
        .where("payment.currency", "is not", null)
        .$narrowType<{
          amount: KyselyNotNull
          tipAmount: KyselyNotNull
          currency: KyselyNotNull
        }>()
    )
)
export type SalesExportPaymentRow = InferRow<
  ReturnType<typeof salesExportPaymentsQuery>
>

/** The refunds of the sales export of `[from, to)` by `refundedAt` (closing/0015). */
export const salesExportRefundsQuery = cacheQuery(
  (from: TimestampMs, to: TimestampMs) =>
    createQuery((db) =>
      db
        .selectFrom("refund")
        .leftJoin("refundCashRegister", (join) =>
          join
            .onRef("refundCashRegister.id", "=", "refund.id")
            .on("refundCashRegister.isDeleted", "is not", sqliteTrue)
        )
        .leftJoin("paymentNumber", (join) =>
          join
            .onRef("paymentNumber.id", "=", "refund.paymentId")
            .on("paymentNumber.isDeleted", "is not", sqliteTrue)
        )
        .select([
          "refund.id",
          "refund.paymentId",
          "refund.deviceId",
          "refund.amount",
          "refund.currency",
          "refund.method",
          "refund.refundedAt",
          "refund.isTip",
          "refundCashRegister.handedAmount",
          "paymentNumber.serialNumber as paymentNumber",
          "paymentNumber.codeIndex as paymentCodeIndex",
          "paymentNumber.date as paymentNumberDate",
        ])
        .select((expression) => [
          evoluJsonArrayFrom(
            expression
              .selectFrom("taxDocument")
              .select(["taxDocument.id", "taxDocument.contentJson"])
              .whereRef("taxDocument.refundId", "=", "refund.id")
              .where("taxDocument.isDeleted", "is not", sqliteTrue)
              .where("taxDocument.contentJson", "is not", null)
              .orderBy("taxDocument.id")
              .$narrowType<{ contentJson: KyselyNotNull }>()
          ).as("documents"),
          evoluJsonArrayFrom(
            expression
              .selectFrom("refundLine")
              .innerJoin(
                "paymentLine",
                "paymentLine.id",
                "refundLine.paymentLineId"
              )
              .innerJoin("item", "item.id", "paymentLine.itemId")
              .select([
                "item.taxRateId",
                "item.businessActivityId",
                "refundLine.amount",
              ])
              .whereRef("refundLine.refundId", "=", "refund.id")
              .where("refundLine.isDeleted", "is not", sqliteTrue)
              .where("refundLine.amount", "is not", null)
              .orderBy("refundLine.id")
              .$narrowType<{ amount: KyselyNotNull }>()
          ).as("lines"),
        ])
        .where("refund.isDeleted", "is not", sqliteTrue)
        .where("refund.paymentId", "is not", null)
        .where("refund.amount", "is not", null)
        .where("refund.currency", "is not", null)
        .where("refund.method", "is not", null)
        .where("refund.refundedAt", "is not", null)
        .where("refund.refundedAt", ">=", from)
        .where("refund.refundedAt", "<", to)
        .$narrowType<{
          paymentId: KyselyNotNull
          amount: KyselyNotNull
          currency: KyselyNotNull
          method: KyselyNotNull
          refundedAt: KyselyNotNull
        }>()
    )
)
export type SalesExportRefundRow = InferRow<
  ReturnType<typeof salesExportRefundsQuery>
>
