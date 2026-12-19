import {
  evoluJsonArrayFrom,
  type InferRow,
  type KyselyNotNull,
  kyselySql,
  sqliteTrue,
} from "@evolu/common"
import type { ExpressionBuilder, SqlBool } from "kysely"

import { type AppDb, createQuery } from "../../evolu/schema.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import { quotedAmountSatsSql } from "../shared/claimed-amount.ts"
import { cacheQuery, sqlIdsIn } from "../shared/evolu-utils.ts"
import type { TimestampMs } from "../shared/schema.ts"
import { closingSettingsId } from "./closing-number-utils.ts"
import type { ClosingId } from "./closing-types.ts"

type AppDatabase = Parameters<Parameters<typeof createQuery>[0]>[0]

/**
 * Who reads: a screen, the preview checking what it may mark verified, or
 * the press inside its lock. Evolu answers a query a tab already loaded from
 * that tab's cache until a write is announced to it (tax-document/0004), so
 * the press reads through queries nothing else loads: the same SQL with
 * another bound value.
 */
export type ClosingReadFor = "screen" | "verify" | "press"

const readForSql = (readFor: ClosingReadFor) =>
  kyselySql<ClosingReadFor>`${readFor}`.as("readFor")

/**
 * What a preview or a press reads its movements by (closing/0009): from
 * `since`, the effective opening's cutoff, what names no closing yet; what
 * names a closing `open`, one not whole here or missing; and the payments
 * whose entries a closing not `verified` here holds, among which a movement
 * two closings took is sought (closing/0002).
 */
export interface ClosingReads {
  readonly since: TimestampMs
  readonly open: ReadonlyArray<ClosingId>
  readonly unverified: ReadonlyArray<ClosingId>
}

const closingsOf = cacheQuery((readFor: ClosingReadFor) =>
  createQuery((db) =>
    db
      .selectFrom("closing")
      .select([
        "id",
        "kind",
        "deviceId",
        "year",
        "serial",
        "cutoffAt",
        "previousClosingId",
        "contentJson",
        kyselySql<number>`(select count(*) from "closingEntry" where "closingEntry"."closingId" = "closing"."id" and "closingEntry"."isDeleted" is not ${sqliteTrue})`.as(
          "syncedEntryCount"
        ),
        // A correction names the closing that took its movement twice
        // (closing/0002): the list marks it without reading its entries.
        kyselySql<number>`exists (select 1 from "closingEntry" where "closingEntry"."correctsClosingId" = "closing"."id" and "closingEntry"."isDeleted" is not ${sqliteTrue})`.as(
          "corrected"
        ),
        readForSql(readFor),
      ])
      .where("isDeleted", "is not", sqliteTrue)
      .where("kind", "is not", null)
      .where("deviceId", "is not", null)
      .where("cutoffAt", "is not", null)
      .orderBy("cutoffAt", "desc")
      .orderBy("id", "desc")
      .$narrowType<{
        kind: KyselyNotNull
        deviceId: KyselyNotNull
        cutoffAt: KyselyNotNull
      }>()
  )
)

/** Every closing and the opening, newest first, with how many entries synced. */
export const closingsQuery = closingsOf("screen")

/**
 * One closing or opening, if any: whether the business has closed anything
 * yet, without reading every closing as `closingsQuery` does.
 */
export const anyClosingQuery = createQuery((db) =>
  db
    .selectFrom("closing")
    .select("id")
    .where("isDeleted", "is not", sqliteTrue)
    .limit(1)
)
export const closingsForPressQuery = closingsOf("press")
export type ClosingListRow = InferRow<typeof closingsQuery>

type HintedTable = "payment" | "refund" | "reconciliationClaim" | "closingEntry"

/**
 * Every closing id `table` names, one index seek each: the distinct values
 * of its `closingId` index walked one after another.
 */
const closingIdsNamedIn = (table: HintedTable) => kyselySql`
  select "closingId" from (
    with recursive "named"("closingId") as (
      select (select min("closingId") from ${kyselySql.table(table)} where "closingId" is not null)
      union all
      select (select min("closingId") from ${kyselySql.table(table)} where "closingId" > "named"."closingId")
      from "named" where "named"."closingId" is not null
    )
    select "closingId" from "named"
  )`

const orphansOf = cacheQuery((readFor: ClosingReadFor) =>
  createQuery((db) =>
    db
      .selectFrom(
        kyselySql<{ closingId: ClosingId | null }>`(
          ${closingIdsNamedIn("payment")}
          union ${closingIdsNamedIn("refund")}
          union ${closingIdsNamedIn("reconciliationClaim")}
          union ${closingIdsNamedIn("closingEntry")}
        )`.as("named")
      )
      .select(["named.closingId", readForSql(readFor)])
      .where("named.closingId", "is not", null)
      .where(
        kyselySql<SqlBool>`not exists (select 1 from "closing" where "closing"."id" = "named"."closingId")`
      )
      .$narrowType<{ closingId: KyselyNotNull }>()
  )
)

/**
 * The closings a hint or an entry names that have no row here (closing/0009):
 * a closing whose rows synced in part, its row last. Read by the preview
 * and the press, never kept loaded: it walks every closing id named.
 */
export const orphanClosingIdsQuery = orphansOf("screen")
export const orphanClosingIdsForPressQuery = orphansOf("press")

const verifiedOf = cacheQuery((readFor: ClosingReadFor) =>
  createQuery((db) =>
    db
      .selectFrom("_closingVerified")
      .select(["id", readForSql(readFor)])
      .where("isDeleted", "is not", sqliteTrue)
  )
)

/** The closings this device verified (closing/0009), kept in the app database's local-only table. */
export const closingsVerifiedQuery = verifiedOf("screen")

export const closingEntriesQuery = cacheQuery((closingId: ClosingId) =>
  createQuery((db) =>
    db
      .selectFrom("closingEntry")
      .select([
        "id",
        "closingId",
        "movementKey",
        "kind",
        "paymentId",
        "refundId",
        "reconciliationClaimId",
        "correctsClosingId",
        "contentJson",
      ])
      .where("closingId", "=", closingId)
      .where("isDeleted", "is not", sqliteTrue)
      .where("movementKey", "is not", null)
      .where("kind", "is not", null)
      .where("paymentId", "is not", null)
      .where("contentJson", "is not", null)
      .orderBy(kyselySql`json_extract("contentJson", '$.movedAt')`)
      .orderBy("movementKey")
      .$narrowType<{
        closingId: KyselyNotNull
        movementKey: KyselyNotNull
        kind: KyselyNotNull
        paymentId: KyselyNotNull
        contentJson: KyselyNotNull
      }>()
  )
)
export type ClosingEntryListRow = InferRow<
  ReturnType<typeof closingEntriesQuery>
>

/** The entries holding a payment's movements, with their closings' numbers. */
export const closingEntriesOfPaymentQuery = cacheQuery((paymentId: PaymentId) =>
  createQuery((db) =>
    db
      .selectFrom("closingEntry")
      .leftJoin("closing", (join) =>
        join
          .onRef("closing.id", "=", "closingEntry.closingId")
          .on("closing.isDeleted", "is not", sqliteTrue)
      )
      .select([
        "closingEntry.id",
        "closingEntry.closingId",
        "closingEntry.movementKey",
        "closingEntry.kind",
        "closingEntry.refundId",
        "closingEntry.correctsClosingId",
        "closing.year as closingYear",
        "closing.serial as closingSerial",
        "closing.cutoffAt as closingCutoffAt",
      ])
      .where("closingEntry.paymentId", "=", paymentId)
      .where("closingEntry.isDeleted", "is not", sqliteTrue)
      .where("closingEntry.closingId", "is not", null)
      .where("closingEntry.movementKey", "is not", null)
      .where("closingEntry.kind", "is not", null)
      .orderBy("closing.cutoffAt")
      .$narrowType<{
        closingId: KyselyNotNull
        movementKey: KyselyNotNull
        kind: KyselyNotNull
      }>()
  )
)

export const closingSettingsQuery = createQuery((db) =>
  db
    .selectFrom("closingSettings")
    .select(["bitcoinOwner"])
    .where("id", "=", closingSettingsId)
    .where("isDeleted", "is not", sqliteTrue)
)

/** Every device's name, a removed one's too: an entry names who recorded it. */
export const closingDeviceNamesQuery = createQuery((db) =>
  db
    .selectFrom("device")
    .select(["id", "name"])
    .where("name", "is not", null)
    .$narrowType<{ name: KyselyNotNull }>()
)

/** The quote a transaction of its kind is measured against, as `quotedAmountSatsSql`. */
export const quotedRateSql = (
  column: "exchangeRate" | "exchangeRateFetchedAt"
) =>
  kyselySql<
    number | null
  >`case "accountTransaction"."kind" when 'cashu' then ${kyselySql.ref(`paymentCashu.${column}`)} when 'lightningAddress' then ${kyselySql.ref(`paymentLightningAddress.${column}`)} else ${kyselySql.ref(`paymentBtc.${column}`)} end`

const claimsOfPayment = (expression: ExpressionBuilder<AppDb, "payment">) =>
  evoluJsonArrayFrom(
    expression
      .selectFrom("reconciliationClaim")
      .innerJoin(
        "accountTransaction",
        "accountTransaction.id",
        "reconciliationClaim.accountTransactionId"
      )
      .leftJoin("paymentBtc", (join) =>
        join
          .onRef("paymentBtc.id", "=", "reconciliationClaim.paymentId")
          .on("paymentBtc.isDeleted", "is not", sqliteTrue)
      )
      .leftJoin("paymentCashu", (join) =>
        join
          .onRef("paymentCashu.id", "=", "reconciliationClaim.paymentId")
          .on("paymentCashu.isDeleted", "is not", sqliteTrue)
      )
      .leftJoin("paymentLightningAddress", (join) =>
        join
          .onRef(
            "paymentLightningAddress.id",
            "=",
            "reconciliationClaim.paymentId"
          )
          .on("paymentLightningAddress.isDeleted", "is not", sqliteTrue)
      )
      .select([
        "reconciliationClaim.id as claimId",
        "reconciliationClaim.accountTransactionId",
        "reconciliationClaim.deviceId",
        "reconciliationClaim.claimedAt",
        "reconciliationClaim.closingId",
        "accountTransaction.kind",
        "accountTransaction.amount",
        "accountTransaction.currency",
        quotedAmountSatsSql({
          kind: "accountTransaction.kind",
          btc: "paymentBtc.amountSats",
          cashu: "paymentCashu.amountSats",
          lightningAddress: "paymentLightningAddress.amountSats",
        }).as("paymentAmountSats"),
        quotedRateSql("exchangeRate").as("exchangeRate"),
        quotedRateSql("exchangeRateFetchedAt").as("exchangeRateFetchedAt"),
      ])
      .whereRef("reconciliationClaim.paymentId", "=", "payment.id")
      .where("reconciliationClaim.isDeleted", "is not", sqliteTrue)
      .where("reconciliationClaim.accountTransactionId", "is not", null)
      .where("reconciliationClaim.claimedAt", "is not", null)
      .where("accountTransaction.isDeleted", "is not", sqliteTrue)
      .where("accountTransaction.kind", "is not", null)
      .where("accountTransaction.amount", "is not", null)
      .where("accountTransaction.currency", "is not", null)
      .orderBy("reconciliationClaim.claimedAt")
      .orderBy("reconciliationClaim.id")
      .$narrowType<{
        accountTransactionId: KyselyNotNull
        claimedAt: KyselyNotNull
        kind: KyselyNotNull
        amount: KyselyNotNull
        currency: KyselyNotNull
      }>()
  )

/**
 * Whether the payment an entry (`alias`) names could hold a double take or
 * owe a correction (closing/0009): one of its keys taken twice, or extra
 * money or a correction among its entries, the only ways `wantedCounts`
 * finds an entry counting less than once. Read from the payment's entries
 * through their covering index, so a device verifies all its closings in
 * one pass over them, and a payment nothing could be wrong with is never
 * loaded for it.
 */
const suspectPaymentSql = (alias: string) => kyselySql<SqlBool>`(
  select count(*) > count(distinct "taken"."movementKey")
      or max("taken"."kind" in ('extraMoney', 'correction'))
    from "closingEntry" as "taken"
    where "taken"."paymentId" = ${kyselySql.ref(`${alias}.paymentId`)}
      and "taken"."isDeleted" is not ${sqliteTrue})`

/**
 * The payments a preview or a press reads (closing/0009), each an index
 * seek: those with money or a refund from `since` on that names no closing
 * yet, those naming an open closing, and the suspect payments
 * (`suspectPaymentSql`) whose entries an unverified closing holds. A
 * superset the planner narrows by the entries, which stay the truth.
 *
 * ponytail: a row that no entry ever holds stays read from the opening on:
 * a payment confirmed paid that no money came to, a claim whose transaction
 * was deleted, a sale whose document never comes. One read per such row a
 * preview; hint them with a closing that saw them if they ever pile up. A
 * row whose movement an entry already holds is hinted by the next press
 * (`ClosingPlan.lateHints`).
 */
const candidatePaymentIdsSql = ({ since, open, unverified }: ClosingReads) =>
  kyselySql`
    select "paymentId" from "reconciliationClaim"
      where "closingId" is null and "claimedAt" >= ${since} and "isDeleted" is not ${sqliteTrue}
    union all select "paymentId" from "reconciliationClaim"
      where "closingId" in ${sqlIdsIn(open)} and "isDeleted" is not ${sqliteTrue}
    union all select "id" from "payment"
      where "closingId" is null and "confirmedPaidAt" >= ${since} and "isDeleted" is not ${sqliteTrue}
    union all select "id" from "payment"
      where "closingId" in ${sqlIdsIn(open)} and "isDeleted" is not ${sqliteTrue}
    union all select "paymentId" from "refund"
      where "closingId" is null and "refundedAt" >= ${since} and "isDeleted" is not ${sqliteTrue}
    union all select "paymentId" from "refund"
      where "closingId" in ${sqlIdsIn(open)} and "isDeleted" is not ${sqliteTrue}
    union all select "ofClosing"."paymentId" from "closingEntry" as "ofClosing"
      where "ofClosing"."closingId" in ${sqlIdsIn(unverified)} and "ofClosing"."isDeleted" is not ${sqliteTrue}
        and ${suspectPaymentSql("ofClosing")}`

const paymentMovementFacts = (db: AppDatabase, readFor: ClosingReadFor) =>
  db
    .selectFrom("payment")
    .leftJoin("paymentCashRegister", (join) =>
      join
        .onRef("paymentCashRegister.id", "=", "payment.id")
        .on("paymentCashRegister.isDeleted", "is not", sqliteTrue)
    )
    .leftJoin("paymentCardSwitchio", (join) =>
      join
        .onRef("paymentCardSwitchio.id", "=", "payment.id")
        .on("paymentCardSwitchio.isDeleted", "is not", sqliteTrue)
    )
    .leftJoin("paymentQerkoTerminal", (join) =>
      join
        .onRef("paymentQerkoTerminal.id", "=", "payment.id")
        .on("paymentQerkoTerminal.isDeleted", "is not", sqliteTrue)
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
      "payment.closingId",
      "paymentCashRegister.receivedAmount as cashReceivedAmount",
      "paymentCardSwitchio.authCode as switchioAuthCode",
      "paymentCardSwitchio.sequenceNumber as switchioSequenceNumber",
      "paymentQerkoTerminal.authorizationCode as qerkoAuthCode",
      "paymentQerkoTerminal.sequenceNumber as qerkoSequenceNumber",
      "paymentNumber.serialNumber as paymentNumber",
      "paymentNumber.codeIndex as paymentCodeIndex",
      "paymentNumber.date as paymentNumberDate",
      readForSql(readFor),
    ])
    .select((expression) => [
      claimsOfPayment(expression).as("claims"),
      evoluJsonArrayFrom(
        expression
          .selectFrom("taxDocument")
          .select([
            "taxDocument.id",
            "taxDocument.deviceId",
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
          .$narrowType<{
            deviceId: KyselyNotNull
            contentJson: KyselyNotNull
          }>()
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
      evoluJsonArrayFrom(
        expression
          .selectFrom("closingEntry")
          .leftJoin("closing", (join) =>
            join
              .onRef("closing.id", "=", "closingEntry.closingId")
              .on("closing.isDeleted", "is not", sqliteTrue)
          )
          .select([
            "closingEntry.movementKey",
            "closingEntry.closingId",
            "closing.cutoffAt as closingCutoffAt",
            kyselySql<
              string | null
            >`case when "closingEntry"."kind" = 'sale' then "closingEntry"."contentJson" end`.as(
              "saleContentJson"
            ),
          ])
          .whereRef("closingEntry.paymentId", "=", "payment.id")
          .where("closingEntry.isDeleted", "is not", sqliteTrue)
          .where("closingEntry.movementKey", "is not", null)
          .where("closingEntry.closingId", "is not", null)
          .$narrowType<{
            movementKey: KyselyNotNull
            closingId: KyselyNotNull
          }>()
      ).as("entries"),
      evoluJsonArrayFrom(
        expression
          .selectFrom("refund")
          .select(["refund.id", "refund.amount", "refund.closingId"])
          .whereRef("refund.paymentId", "=", "payment.id")
          .where("refund.isDeleted", "is not", sqliteTrue)
          .where("refund.amount", "is not", null)
          .$narrowType<{ amount: KyselyNotNull }>()
      ).as("refunds"),
    ])
    .where("payment.isDeleted", "is not", sqliteTrue)
    .where("payment.amount", "is not", null)
    .where("payment.tipAmount", "is not", null)
    .where("payment.currency", "is not", null)
    .$narrowType<{
      amount: KyselyNotNull
      tipAmount: KyselyNotNull
      currency: KyselyNotNull
    }>()

const paymentMovementsOf = (readFor: ClosingReadFor) =>
  cacheQuery((reads: ClosingReads) =>
    createQuery((db) =>
      paymentMovementFacts(db, readFor).where(
        kyselySql<SqlBool>`"payment"."id" in (${candidatePaymentIdsSql(reads)})`
      )
    )
  )

/**
 * The payments that may have a movement no entry holds yet (closing/0009),
 * with what an entry freezes of them: their claims, documents, lines,
 * refunds and the entries holding their movements, which the planner reads
 * as the truth (closing/0002). Bounded by what is unclosed, not by history.
 */
export const paymentMovementsQuery = paymentMovementsOf("screen")
export const paymentMovementsForPressQuery = paymentMovementsOf("press")
export type PaymentMovementRow = InferRow<
  ReturnType<typeof paymentMovementsQuery>
>

/** One payment's movement facts, for its detail (closing/0008). */
export const paymentMovementsOfPaymentQuery = cacheQuery(
  (paymentId: PaymentId) =>
    createQuery((db) =>
      paymentMovementFacts(db, "screen").where("payment.id", "=", paymentId)
    )
)

const refundMovementFacts = (db: AppDatabase, readFor: ClosingReadFor) =>
  db
    .selectFrom("refund")
    .leftJoin("refundCashRegister", (join) =>
      join
        .onRef("refundCashRegister.id", "=", "refund.id")
        .on("refundCashRegister.isDeleted", "is not", sqliteTrue)
    )
    .leftJoin("refundCardSwitchio", (join) =>
      join
        .onRef("refundCardSwitchio.id", "=", "refund.id")
        .on("refundCardSwitchio.isDeleted", "is not", sqliteTrue)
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
      "refund.closingId",
      "refundCashRegister.handedAmount",
      "refundCardSwitchio.authCode",
      "refundCardSwitchio.sequenceNumber",
      "paymentNumber.serialNumber as paymentNumber",
      "paymentNumber.codeIndex as paymentCodeIndex",
      "paymentNumber.date as paymentNumberDate",
      readForSql(readFor),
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
    .$narrowType<{
      paymentId: KyselyNotNull
      amount: KyselyNotNull
      currency: KyselyNotNull
      method: KyselyNotNull
      refundedAt: KyselyNotNull
    }>()

const refundMovementsOf = (readFor: ClosingReadFor) =>
  cacheQuery(({ since, open }: ClosingReads) =>
    createQuery((db) =>
      refundMovementFacts(db, readFor)
        .where(
          kyselySql<SqlBool>`"refund"."id" in (
            select "id" from "refund"
              where "closingId" is null and "refundedAt" >= ${since} and "isDeleted" is not ${sqliteTrue}
            union all select "id" from "refund"
              where "closingId" in ${sqlIdsIn(open)} and "isDeleted" is not ${sqliteTrue})`
        )
        .where((expression) =>
          expression.not(
            expression.exists(
              expression
                .selectFrom("closingEntry")
                .select("closingEntry.id")
                .where(
                  kyselySql<SqlBool>`"closingEntry"."movementKey" = 'refund:' || "refund"."id"`
                )
                .where("closingEntry.isDeleted", "is not", sqliteTrue)
            )
          )
        )
    )
  )

/**
 * The refunds no entry holds yet (closing/0002): from `since` on naming no
 * closing, or naming an open one (closing/0009).
 */
export const refundMovementsQuery = refundMovementsOf("screen")
export const refundMovementsForPressQuery = refundMovementsOf("press")
export type RefundMovementRow = InferRow<
  ReturnType<typeof refundMovementsQuery>
>

const isoOf = (at: TimestampMs): string => new Date(at).toISOString()

/**
 * The payments of the sales export of `[from, to)` (closing/0015): those
 * created in it, through `payment_createdAt`, and those a refund in it
 * returns money of, with the facts a closing's movements are made of.
 */
export const salesExportPaymentsQuery = cacheQuery(
  (from: TimestampMs, to: TimestampMs) =>
    createQuery((db) =>
      paymentMovementFacts(db, "screen").where(
        kyselySql<SqlBool>`"payment"."id" in (
          select "id" from "payment"
            where "createdAt" >= ${isoOf(from)} and "createdAt" < ${isoOf(to)} and "isDeleted" is not ${sqliteTrue}
          union all select "paymentId" from "refund"
            where "refundedAt" >= ${from} and "refundedAt" < ${to} and "isDeleted" is not ${sqliteTrue})`
      )
    )
)

/** The refunds of the sales export of `[from, to)` by `refundedAt` (closing/0015). */
export const salesExportRefundsQuery = cacheQuery(
  (from: TimestampMs, to: TimestampMs) =>
    createQuery((db) =>
      refundMovementFacts(db, "screen")
        .where("refund.refundedAt", ">=", from)
        .where("refund.refundedAt", "<", to)
    )
)

const doubleTakeEntriesOf = (readFor: ClosingReadFor) =>
  cacheQuery((closingIds: ReadonlyArray<ClosingId>) =>
    createQuery((db) =>
      db
        .selectFrom("closingEntry")
        .leftJoin("closing", (join) =>
          join
            .onRef("closing.id", "=", "closingEntry.closingId")
            .on("closing.isDeleted", "is not", sqliteTrue)
        )
        .select([
          "closingEntry.id",
          "closingEntry.closingId",
          "closingEntry.movementKey",
          "closingEntry.kind",
          "closingEntry.paymentId",
          "closingEntry.refundId",
          "closingEntry.reconciliationClaimId",
          "closingEntry.contentJson",
          "closing.cutoffAt as closingCutoffAt",
          readForSql(readFor),
        ])
        .where(
          kyselySql<SqlBool>`"closingEntry"."paymentId" in (
            select "ofClosing"."paymentId" from "closingEntry" as "ofClosing"
              where "ofClosing"."closingId" in ${sqlIdsIn(closingIds)} and "ofClosing"."isDeleted" is not ${sqliteTrue}
                and ${suspectPaymentSql("ofClosing")})`
        )
        .where("closingEntry.isDeleted", "is not", sqliteTrue)
        .where("closingEntry.closingId", "is not", null)
        .where("closingEntry.movementKey", "is not", null)
        .where("closingEntry.kind", "is not", null)
        .where("closingEntry.paymentId", "is not", null)
        .where("closingEntry.contentJson", "is not", null)
        .$narrowType<{
          closingId: KyselyNotNull
          movementKey: KyselyNotNull
          kind: KyselyNotNull
          paymentId: KyselyNotNull
          contentJson: KyselyNotNull
        }>()
    )
  )

/**
 * Every entry of the suspect payments (`suspectPaymentSql`) the given
 * closings' entries name (closing/0002, closing/0009): all a double take
 * among them needs, since every movement and its corrections belong to one
 * payment. The preview and the press pass the closings not verified here,
 * a closing's detail its own, the export its period's.
 */
export const doubleTakeEntriesQuery = doubleTakeEntriesOf("screen")
export const doubleTakeEntriesForPressQuery = doubleTakeEntriesOf("press")
export type DoubleTakeEntryRow = InferRow<
  ReturnType<typeof doubleTakeEntriesQuery>
>

export type ClaimRow = PaymentMovementRow["claims"][number]

/** What a preview, its check of what it may mark verified, and the press read their facts through. */
export const closingFactQueries = {
  screen: {
    closings: closingsQuery,
    orphans: orphanClosingIdsQuery,
    verified: closingsVerifiedQuery,
    payments: paymentMovementsQuery,
    refunds: refundMovementsQuery,
    doubleTakes: doubleTakeEntriesQuery,
  },
  verify: {
    closings: closingsOf("verify"),
    orphans: orphansOf("verify"),
    verified: verifiedOf("verify"),
    payments: paymentMovementsOf("verify"),
    refunds: refundMovementsOf("verify"),
    doubleTakes: doubleTakeEntriesOf("verify"),
  },
  press: {
    closings: closingsForPressQuery,
    orphans: orphanClosingIdsForPressQuery,
    verified: verifiedOf("press"),
    payments: paymentMovementsForPressQuery,
    refunds: refundMovementsForPressQuery,
    doubleTakes: doubleTakeEntriesForPressQuery,
  },
} satisfies Record<ClosingReadFor, unknown>
