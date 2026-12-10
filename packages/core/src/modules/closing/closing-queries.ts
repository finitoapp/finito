import {
  evoluJsonArrayFrom,
  type InferRow,
  type KyselyNotNull,
  kyselySql,
  sqliteTrue,
} from "@evolu/common"
import type { ExpressionBuilder, Kysely, SqlBool } from "kysely"

import { createQuery } from "../../evolu/schema.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import { quotedAmountSatsSql } from "../shared/claimed-amount.ts"
import { cacheQuery } from "../shared/evolu-utils.ts"
import type { TimestampMs } from "../shared/schema.ts"
import { closingSettingsId } from "./closing-number-utils.ts"
import type { ClosingId } from "./closing-types.ts"

type AppDatabase = Parameters<Parameters<typeof createQuery>[0]>[0]

type AppDb =
  AppDatabase extends Pick<Kysely<infer Db>, "selectFrom"> ? Db : never

/**
 * Who reads: a screen, or the press inside its lock. Evolu answers a query a
 * tab already loaded from that tab's cache until a write is announced to it
 * (tax-document/0004), so the press reads through queries no screen keeps
 * loaded: the same SQL with another bound value.
 */
export type ClosingReadFor = "screen" | "press"

const readForSql = (readFor: ClosingReadFor) =>
  kyselySql<ClosingReadFor>`${readFor}`.as("readFor")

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
export const closingsForPressQuery = closingsOf("press")
export type ClosingListRow = InferRow<typeof closingsQuery>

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

const notDeleted = (column: string) =>
  kyselySql<SqlBool>`${kyselySql.ref(column)} is not ${sqliteTrue}`

/** A settled payment's movements a closing holds an entry of: its sale, and extra money by transaction. */
const extraMoneyKeySql = kyselySql<string>`'extraMoney:' || "payment"."id" || ':' || "extraClaim"."accountTransactionId"`

/**
 * Whether the payment has a movement no entry holds: no sale entry, or a
 * claim since `since` whose transaction is in no entry, neither as the sale's
 * part nor as extra money. Only a sale taken once counts its parts here; a
 * sale two closings took loads, and the planner reads the keeper's parts
 * (closing/0002). A superset the planner narrows exactly.
 */
const hasUnclosedMovement = (
  expression: ExpressionBuilder<AppDb, "payment">,
  since: TimestampMs
) =>
  expression.or([
    expression.not(
      expression.exists(
        expression
          .selectFrom("closingEntry as saleEntry")
          .select("saleEntry.id")
          .where(
            kyselySql<SqlBool>`"saleEntry"."movementKey" = 'sale:' || "payment"."id"`
          )
          .where(notDeleted("saleEntry.isDeleted"))
      )
    ),
    kyselySql<SqlBool>`exists (
      select 1 from "reconciliationClaim" as "extraClaim"
      where "extraClaim"."paymentId" = "payment"."id"
        and "extraClaim"."isDeleted" is not ${sqliteTrue}
        and "extraClaim"."claimedAt" >= ${since}
        and not exists (
          select 1 from "closingEntry" as "heldEntry"
          where "heldEntry"."paymentId" = "payment"."id"
            and "heldEntry"."isDeleted" is not ${sqliteTrue}
            and ("heldEntry"."movementKey" = ${extraMoneyKeySql}
              or ("heldEntry"."kind" = 'sale' and exists (
                select 1 from json_each("heldEntry"."contentJson", '$.parts') as "part"
                where json_extract("part"."value", '$.transactionId') = "extraClaim"."accountTransactionId")
                and not exists (
                  select 1 from "closingEntry" as "otherSale"
                  where "otherSale"."movementKey" = "heldEntry"."movementKey"
                    and "otherSale"."id" != "heldEntry"."id"
                    and "otherSale"."isDeleted" is not ${sqliteTrue})))
        )
    )`,
  ])

const quotedRateSql = (column: "exchangeRate" | "exchangeRateFetchedAt") =>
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

const paymentMovementsOf = (readFor: ClosingReadFor) =>
  cacheQuery((since: TimestampMs) =>
    createQuery((db) =>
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
          "payment.amount",
          "payment.tipAmount",
          "payment.currency",
          "payment.canceledAt",
          "payment.confirmedPaidAt",
          "payment.createdAt",
          "paymentCashRegister.receivedAmount as cashReceivedAmount",
          "paymentCardSwitchio.authCode as switchioAuthCode",
          "paymentCardSwitchio.sequenceNumber as switchioSequenceNumber",
          "paymentQerkoTerminal.authorizationCode as qerkoAuthCode",
          "paymentQerkoTerminal.sequenceNumber as qerkoSequenceNumber",
          "paymentNumber.serialNumber as paymentNumber",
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
        ])
        .where("payment.isDeleted", "is not", sqliteTrue)
        .where("payment.amount", "is not", null)
        .where("payment.tipAmount", "is not", null)
        .where("payment.currency", "is not", null)
        .where("payment.createdAt", "is not", null)
        .where((expression) =>
          expression.or([
            expression("payment.confirmedPaidAt", ">=", since),
            expression(
              "payment.id",
              "in",
              expression
                .selectFrom("reconciliationClaim")
                .select("reconciliationClaim.paymentId")
                .where("reconciliationClaim.isDeleted", "is not", sqliteTrue)
                .where("reconciliationClaim.claimedAt", ">=", since)
            ),
          ])
        )
        .where((expression) => hasUnclosedMovement(expression, since))
        .orderBy("payment.createdAt")
        .orderBy("payment.id")
        .$narrowType<{
          amount: KyselyNotNull
          tipAmount: KyselyNotNull
          currency: KyselyNotNull
          createdAt: KyselyNotNull
        }>()
    )
  )

/**
 * The payments with a movement from `since` on that no entry holds yet: a
 * settled payment's sale and its extra money (closing/0002), with what an
 * entry freezes of them.
 *
 * ponytail: scans the payments claimed since the opening on every preview;
 * an index on the claims' time narrows it, the anti-joins use the entries'
 * key and payment indexes. Start from the last cutoff less a lookback if a
 * year of history ever shows.
 */
export const paymentMovementsQuery = paymentMovementsOf("screen")
export const paymentMovementsForPressQuery = paymentMovementsOf("press")
export type PaymentMovementRow = InferRow<
  ReturnType<typeof paymentMovementsQuery>
>

const refundMovementsOf = (readFor: ClosingReadFor) =>
  cacheQuery((since: TimestampMs) =>
    createQuery((db) =>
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
          "refundCashRegister.handedAmount",
          "refundCardSwitchio.authCode",
          "refundCardSwitchio.sequenceNumber",
          "paymentNumber.serialNumber as paymentNumber",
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
              .select(["item.taxRateId", "refundLine.amount"])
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
        .where("refund.refundedAt", ">=", since)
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
        .orderBy("refund.refundedAt")
        .orderBy("refund.id")
        .$narrowType<{
          paymentId: KyselyNotNull
          amount: KyselyNotNull
          currency: KyselyNotNull
          method: KyselyNotNull
          refundedAt: KyselyNotNull
        }>()
    )
  )

/** The refunds from `since` on that no entry holds yet (closing/0002). */
export const refundMovementsQuery = refundMovementsOf("screen")
export const refundMovementsForPressQuery = refundMovementsOf("press")
export type RefundMovementRow = InferRow<
  ReturnType<typeof refundMovementsQuery>
>

const doubleTakeEntriesOf = cacheQuery((readFor: ClosingReadFor) =>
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
      .where("closingEntry.isDeleted", "is not", sqliteTrue)
      .where("closingEntry.closingId", "is not", null)
      .where("closingEntry.movementKey", "is not", null)
      .where("closingEntry.kind", "is not", null)
      .where("closingEntry.paymentId", "is not", null)
      .where("closingEntry.contentJson", "is not", null)
      .where((expression) =>
        expression.or([
          expression("closingEntry.kind", "=", "correction"),
          expression(
            "closingEntry.movementKey",
            "in",
            expression
              .selectFrom("closingEntry as twice")
              .select("twice.movementKey")
              .where("twice.isDeleted", "is not", sqliteTrue)
              .groupBy("twice.movementKey")
              .having((having) => having.fn.countAll(), ">", 1)
          ),
          expression.and([
            expression("closingEntry.kind", "in", ["sale", "extraMoney"]),
            expression(
              "closingEntry.paymentId",
              "in",
              expression
                .selectFrom("closingEntry as both")
                .select("both.paymentId")
                .where("both.isDeleted", "is not", sqliteTrue)
                .where("both.kind", "in", ["sale", "extraMoney"])
                .groupBy("both.paymentId")
                .having(
                  (having) => having.fn.count("both.kind").distinct(),
                  ">",
                  1
                )
            ),
          ]),
        ])
      )
      .orderBy("closingEntry.movementKey")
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
 * The entries that can be a double take (closing/0002): a movement key with
 * two entries, the sale and extra money of a payment that has both (extra
 * money the sale's keeper froze too), and every correction, which says
 * which of them are already corrected.
 */
export const doubleTakeEntriesQuery = doubleTakeEntriesOf("screen")
export const doubleTakeEntriesForPressQuery = doubleTakeEntriesOf("press")
export type DoubleTakeEntryRow = InferRow<typeof doubleTakeEntriesQuery>

export type ClaimRow = PaymentMovementRow["claims"][number]
