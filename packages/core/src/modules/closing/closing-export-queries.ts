import {
  evoluJsonArrayFrom,
  type InferRow,
  type KyselyNotNull,
  kyselySql,
  sqliteTrue,
} from "@evolu/common"
import type { SqlBool } from "kysely"

import { createQuery } from "../../evolu/schema.ts"
import { quotedAmountSatsSql } from "../shared/claimed-amount.ts"
import { cacheQuery } from "../shared/evolu-utils.ts"
import type { TimestampMs } from "../shared/schema.ts"

const issuedOnSql = kyselySql`json_extract("taxDocument"."contentJson", '$.issuedOn')`

/**
 * The documents issued from `fromDay` to `lastDay` (Prague days, both
 * included), with their payment's number and the closings whose entries
 * name them (closing/0007). The year narrows the scan through its own
 * index (`taxDocument_year_serial`): a document's year is the Prague year of its issue.
 */
export const exportDocumentsQuery = cacheQuery(
  (fromDay: string, lastDay: string) =>
    createQuery((db) =>
      db
        .selectFrom("taxDocument")
        .leftJoin("paymentNumber", (join) =>
          join
            .onRef("paymentNumber.id", "=", "taxDocument.paymentId")
            .on("paymentNumber.isDeleted", "is not", sqliteTrue)
        )
        .select([
          "taxDocument.id",
          "taxDocument.deviceId",
          "taxDocument.contentJson",
          "paymentNumber.serialNumber as paymentNumber",
          "paymentNumber.codeIndex as paymentCodeIndex",
          "paymentNumber.date as paymentNumberDate",
        ])
        .select((expression) => [
          evoluJsonArrayFrom(
            expression
              .selectFrom("closingEntry")
              .innerJoin("closing", "closing.id", "closingEntry.closingId")
              .select(["closing.year", "closing.serial"])
              .whereRef("closingEntry.paymentId", "=", "taxDocument.paymentId")
              .where("closingEntry.isDeleted", "is not", sqliteTrue)
              .where("closing.isDeleted", "is not", sqliteTrue)
              .where("closingEntry.kind", "!=", "correction")
              .where(
                kyselySql<SqlBool>`exists (select 1 from json_each("closingEntry"."contentJson", '$.documents') as "document" where json_extract("document"."value", '$.id') = "taxDocument"."id")`
              )
              .orderBy("closing.cutoffAt")
          ).as("closings"),
        ])
        .where("taxDocument.isDeleted", "is not", sqliteTrue)
        .where("taxDocument.deviceId", "is not", null)
        .where("taxDocument.contentJson", "is not", null)
        .where(
          kyselySql<SqlBool>`"taxDocument"."year" between ${Number(fromDay.slice(0, 4))} and ${Number(lastDay.slice(0, 4))}`
        )
        .where(
          kyselySql<SqlBool>`${issuedOnSql} between ${fromDay} and ${lastDay}`
        )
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

/** The wallets whose bitcoin `bitcoin.csv` lists (closing/0007). */
const bitcoinAccountKinds = ["spark", "cashu", "lightningAddress"] as const
export type BitcoinWallet = (typeof bitcoinAccountKinds)[number]

/** The quote a transaction of its kind is measured against, as `quotedAmountSatsSql`. */
const quotedRateSql = (column: "exchangeRate" | "exchangeRateFetchedAt") =>
  kyselySql<
    number | null
  >`case "accountTransaction"."kind" when 'cashu' then ${kyselySql.ref(`paymentCashu.${column}`)} when 'lightningAddress' then ${kyselySql.ref(`paymentLightningAddress.${column}`)} else ${kyselySql.ref(`paymentBtc.${column}`)} end`

/**
 * The movements of the bitcoin wallets in `[from, to)`: what each one
 * received a payment for, with the payment's number, money and quote, and
 * what a withdrawal sent.
 */
export const bitcoinMovementsQuery = cacheQuery(
  (from: TimestampMs, to: TimestampMs) =>
    createQuery((db) =>
      db
        .selectFrom("accountTransaction")
        .innerJoin("account", "account.id", "accountTransaction.accountId")
        .leftJoin("withdrawal", (join) =>
          join
            .onRef(
              "withdrawal.accountTransactionId",
              "=",
              "accountTransaction.id"
            )
            .on("withdrawal.isDeleted", "is not", sqliteTrue)
        )
        .select([
          "accountTransaction.id",
          "accountTransaction.accountId",
          "accountTransaction.amount",
          "accountTransaction.occurredAt",
          "account.name as accountName",
          "account.kind as accountKind",
          "withdrawal.amountSats as withdrawnSats",
        ])
        .select((expression) => [
          evoluJsonArrayFrom(
            expression
              .selectFrom("reconciliationClaim")
              .innerJoin(
                "payment",
                "payment.id",
                "reconciliationClaim.paymentId"
              )
              .leftJoin("paymentNumber", (join) =>
                join
                  .onRef("paymentNumber.id", "=", "payment.id")
                  .on("paymentNumber.isDeleted", "is not", sqliteTrue)
              )
              .leftJoin("paymentBtc", (join) =>
                join
                  .onRef("paymentBtc.id", "=", "payment.id")
                  .on("paymentBtc.isDeleted", "is not", sqliteTrue)
              )
              .leftJoin("paymentCashu", (join) =>
                join
                  .onRef("paymentCashu.id", "=", "payment.id")
                  .on("paymentCashu.isDeleted", "is not", sqliteTrue)
              )
              .leftJoin("paymentLightningAddress", (join) =>
                join
                  .onRef("paymentLightningAddress.id", "=", "payment.id")
                  .on("paymentLightningAddress.isDeleted", "is not", sqliteTrue)
              )
              .select([
                "payment.id as paymentId",
                "payment.amount as paymentAmount",
                "payment.currency as paymentCurrency",
                "paymentNumber.serialNumber as paymentNumber",
                "paymentNumber.codeIndex as paymentCodeIndex",
                "paymentNumber.date as paymentNumberDate",
                quotedAmountSatsSql({
                  kind: "accountTransaction.kind",
                  btc: "paymentBtc.amountSats",
                  cashu: "paymentCashu.amountSats",
                  lightningAddress: "paymentLightningAddress.amountSats",
                }).as("paymentAmountSats"),
                quotedRateSql("exchangeRate").as("exchangeRate"),
                quotedRateSql("exchangeRateFetchedAt").as(
                  "exchangeRateFetchedAt"
                ),
              ])
              .whereRef(
                "reconciliationClaim.accountTransactionId",
                "=",
                "accountTransaction.id"
              )
              .where("reconciliationClaim.isDeleted", "is not", sqliteTrue)
              .where("payment.isDeleted", "is not", sqliteTrue)
              .where("payment.amount", "is not", null)
              .where("payment.currency", "is not", null)
              .orderBy("reconciliationClaim.claimedAt")
              .orderBy("reconciliationClaim.id")
              .$narrowType<{
                paymentAmount: KyselyNotNull
                paymentCurrency: KyselyNotNull
              }>()
          ).as("payments"),
        ])
        .where("account.kind", "in", bitcoinAccountKinds)
        .where("accountTransaction.isDeleted", "is not", sqliteTrue)
        .where("accountTransaction.currency", "=", "BTC")
        .where("accountTransaction.amount", "is not", null)
        .where("accountTransaction.occurredAt", ">=", from)
        .where("accountTransaction.occurredAt", "<", to)
        .orderBy("accountTransaction.occurredAt")
        .orderBy("accountTransaction.id")
        .$narrowType<{
          accountId: KyselyNotNull
          amount: KyselyNotNull
          occurredAt: KyselyNotNull
          accountName: KyselyNotNull
          accountKind: BitcoinWallet
        }>()
    )
)
export type BitcoinMovementRow = InferRow<
  ReturnType<typeof bitcoinMovementsQuery>
>

/** Each Spark wallet's balance in sats before `before`: its transactions summed. */
export const sparkBalancesQuery = cacheQuery((before: TimestampMs) =>
  createQuery((db) =>
    db
      .selectFrom("accountTransaction")
      .innerJoin("account", "account.id", "accountTransaction.accountId")
      .select([
        "accountTransaction.accountId",
        "account.name as accountName",
        kyselySql<number>`sum("accountTransaction"."amount")`.as("sats"),
      ])
      .where("account.kind", "=", "spark")
      .where("accountTransaction.isDeleted", "is not", sqliteTrue)
      .where("accountTransaction.currency", "=", "BTC")
      .where("accountTransaction.occurredAt", "<", before)
      .groupBy(["accountTransaction.accountId", "account.name"])
      .$narrowType<{ accountId: KyselyNotNull; accountName: KyselyNotNull }>()
  )
)
