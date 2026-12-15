import type { KyselyNotNull, NonEmptyReadonlyArray } from "@evolu/common"
import { evoluJsonArrayFrom, sqliteTrue } from "@evolu/common"

import { createQuery } from "../../evolu/schema.ts"
import type { AccountId } from "../account/account-types.ts"
import type { CashuOperationId } from "../cashu/cashu-types.ts"
import { cacheQuery } from "../shared/evolu-utils.ts"
import type { NonEmptyString, NonEmptyString255 } from "../shared/schema.ts"
import type { AccountTransactionId } from "./account-transaction-types.ts"

export const accountTransactionSparkByTransferIdQuery = cacheQuery(
  (sparkTransferId: NonEmptyString) =>
    createQuery((db) =>
      db
        .selectFrom("accountTransactionSpark")
        .selectAll()
        .where("sparkTransferId", "=", sparkTransferId)
        .where("sparkTransferId", "is not", null)
        .$narrowType<{
          sparkTransferId: KyselyNotNull
        }>()
    )
)

/**
 * Which of `sparkTransferIds` are recorded already, and whether a claim of
 * a payment holds each: the Spark history sweep asks this once per page
 * instead of taking a lock and asking per transfer. A claimed one needs
 * nothing more; an unclaimed one is offered to reconciliation again.
 */
export const recordedSparkTransfersQuery = cacheQuery(
  (sparkTransferIds: NonEmptyReadonlyArray<NonEmptyString>) =>
    createQuery((db) =>
      db
        .selectFrom("accountTransactionSpark")
        .select((eb) => [
          "accountTransactionSpark.id",
          "accountTransactionSpark.sparkTransferId",
          eb
            .exists(
              eb
                .selectFrom("reconciliationClaim")
                .select("reconciliationClaim.id")
                .whereRef(
                  "reconciliationClaim.accountTransactionId",
                  "=",
                  "accountTransactionSpark.id"
                )
                .where("reconciliationClaim.isDeleted", "is not", sqliteTrue)
                .where("reconciliationClaim.paymentId", "is not", null)
            )
            .$castTo<0 | 1>()
            .as("isClaimed"),
        ])
        .where(
          "accountTransactionSpark.sparkTransferId",
          "in",
          sparkTransferIds
        )
        .$narrowType<{ sparkTransferId: KyselyNotNull }>()
    )
)

/**
 * The money on one account transaction: what it was for, and in which
 * currency. Read by the manual-claim path, which is handed only a
 * transaction id but has to tell bill coverage what that claim is worth —
 * a satoshi settlement and a koruna one are not the same number. The sync
 * jobs pass the row they just computed instead of reading it back.
 */
export const accountTransactionAmountByIdQuery = cacheQuery(
  (id: AccountTransactionId) =>
    createQuery((db) =>
      db
        .selectFrom("accountTransaction")
        .select([
          "accountTransaction.kind",
          "accountTransaction.amount",
          "accountTransaction.currency",
        ])
        .where("accountTransaction.id", "=", id)
        .where("accountTransaction.isDeleted", "is not", sqliteTrue)
        .where("accountTransaction.amount", "is not", null)
        .where("accountTransaction.currency", "is not", null)
        .where("accountTransaction.kind", "is not", null)
        .$narrowType<{
          kind: KyselyNotNull
          amount: KyselyNotNull
          currency: KyselyNotNull
        }>()
    )
)

/**
 * One account's transactions, newest first, a page of `limit` at a time:
 * Finito's transaction history of any account, and web's read-only Spark
 * list. `isClaimed` and `isWithdrawal` say what the row was for, a payment
 * it paid or a withdrawal it made, so the list can say so without opening it.
 */
export const accountTransactionsByAccountQuery = cacheQuery(
  (accountId: AccountId, limit: number) =>
    createQuery((db) =>
      db
        .selectFrom("accountTransaction")
        .select([
          "accountTransaction.id",
          "accountTransaction.kind",
          "accountTransaction.amount",
          "accountTransaction.currency",
          "accountTransaction.occurredAt",
          "accountTransaction.note",
        ])
        .select((eb) => [
          eb
            .exists(
              eb
                .selectFrom("reconciliationClaim")
                .select("reconciliationClaim.id")
                .whereRef(
                  "reconciliationClaim.accountTransactionId",
                  "=",
                  "accountTransaction.id"
                )
                .where("reconciliationClaim.isDeleted", "is not", sqliteTrue)
                .where("reconciliationClaim.paymentId", "is not", null)
            )
            .$castTo<0 | 1>()
            .as("isClaimed"),
          eb
            .exists(
              eb
                .selectFrom("withdrawal")
                .select("withdrawal.id")
                .whereRef(
                  "withdrawal.accountTransactionId",
                  "=",
                  "accountTransaction.id"
                )
                .where("withdrawal.isDeleted", "is not", sqliteTrue)
            )
            .$castTo<0 | 1>()
            .as("isWithdrawal"),
        ])
        .where("accountTransaction.accountId", "=", accountId)
        .where("accountTransaction.isDeleted", "is not", sqliteTrue)
        .where("accountTransaction.amount", "is not", null)
        .where("accountTransaction.currency", "is not", null)
        .where("accountTransaction.occurredAt", "is not", null)
        .where("accountTransaction.kind", "is not", null)
        .orderBy("accountTransaction.occurredAt", "desc")
        .orderBy("accountTransaction.id", "desc")
        .limit(limit)
        .$narrowType<{
          kind: KyselyNotNull
          amount: KyselyNotNull
          currency: KyselyNotNull
          occurredAt: KyselyNotNull
        }>()
    )
)

/**
 * Everything recorded about one account transaction, for its detail screen:
 * the account it moved, the detail row of its kind (IBAN symbols, Spark
 * transfer, Lightning invoice, on-chain exit, Cashu operation), the
 * withdrawal it made, the payments it pays (`payments`, with what titles
 * them in the activity list) and who recorded it (`sources`, with the
 * device's name). A detail table's columns are `null` when the kind has none.
 */
export const accountTransactionDetailQuery = cacheQuery(
  (id: AccountTransactionId) =>
    createQuery((db) =>
      db
        .selectFrom("accountTransaction")
        .innerJoin("account", "account.id", "accountTransaction.accountId")
        .leftJoin("accountTransactionIban as iban", (join) =>
          join
            .onRef("iban.id", "=", "accountTransaction.id")
            .on("iban.isDeleted", "is not", sqliteTrue)
        )
        .leftJoin("accountTransactionSpark as spark", (join) =>
          join
            .onRef("spark.id", "=", "accountTransaction.id")
            .on("spark.isDeleted", "is not", sqliteTrue)
        )
        .leftJoin("accountTransactionSparkInvoice as sparkInvoice", (join) =>
          join
            .onRef("sparkInvoice.id", "=", "accountTransaction.id")
            .on("sparkInvoice.isDeleted", "is not", sqliteTrue)
        )
        .leftJoin("accountTransactionLightning as lightning", (join) =>
          join
            .onRef("lightning.id", "=", "accountTransaction.id")
            .on("lightning.isDeleted", "is not", sqliteTrue)
        )
        .leftJoin("accountTransactionOnchain as onchain", (join) =>
          join
            .onRef("onchain.id", "=", "accountTransaction.id")
            .on("onchain.isDeleted", "is not", sqliteTrue)
        )
        .leftJoin("accountTransactionCashu as cashu", (join) =>
          join
            .onRef("cashu.id", "=", "accountTransaction.id")
            .on("cashu.isDeleted", "is not", sqliteTrue)
        )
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
          "account.name as accountName",
          "account.kind as accountKind",
          "accountTransaction.kind",
          "accountTransaction.amount",
          "accountTransaction.currency",
          "accountTransaction.occurredAt",
          "accountTransaction.note",
          "accountTransaction.internalTransferGroupId",
          "iban.variableSymbol",
          "iban.constantSymbol",
          "iban.specificSymbol",
          "iban.bankReference",
          "spark.sparkTransferId",
          "sparkInvoice.sparkInvoice",
          "lightning.lnInvoice",
          "lightning.paymentHash",
          "lightning.preImage",
          "onchain.onchainAddress",
          "onchain.txid",
          "onchain.feeSats",
          "onchain.exitSpeed",
          "onchain.coopExitRequestId",
          "cashu.cashuOperationId",
          "cashu.quoteId as cashuQuoteId",
          "cashu.mintUrl as cashuMintUrl",
          "withdrawal.id as withdrawalId",
          "withdrawal.amountSats as withdrawalAmountSats",
        ])
        .select((eb) => [
          evoluJsonArrayFrom(
            eb
              .selectFrom("reconciliationClaim")
              .innerJoin(
                "payment",
                "payment.id",
                "reconciliationClaim.paymentId"
              )
              .leftJoin("bill", (join) =>
                join
                  .onRef("bill.id", "=", "payment.billId")
                  .on("bill.isDeleted", "is not", sqliteTrue)
              )
              .leftJoin("paymentNumber", (join) =>
                join
                  .onRef("paymentNumber.id", "=", "payment.id")
                  .on("paymentNumber.isDeleted", "is not", sqliteTrue)
              )
              .select([
                "payment.id as paymentId",
                "payment.amount",
                "payment.currency",
                "bill.label as billLabel",
                "bill.displayNumber as billDisplayNumber",
                "paymentNumber.serialNumber as paymentSerialNumber",
                "paymentNumber.codeIndex as paymentCodeIndex",
                "paymentNumber.date as paymentNumberDate",
                "reconciliationClaim.source",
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
              .$narrowType<{
                paymentId: KyselyNotNull
                amount: KyselyNotNull
                currency: KyselyNotNull
              }>()
          ).as("payments"),
          evoluJsonArrayFrom(
            eb
              .selectFrom("accountTransactionSource as source")
              .leftJoin("device", (join) =>
                join
                  .onRef("device.id", "=", "source.deviceId")
                  .on("device.isDeleted", "is not", sqliteTrue)
              )
              .select([
                "source.id",
                "source.source",
                "source.recordedAt",
                "device.name as deviceName",
              ])
              .whereRef(
                "source.accountTransactionId",
                "=",
                "accountTransaction.id"
              )
              .where("source.isDeleted", "is not", sqliteTrue)
              .orderBy("source.recordedAt")
          ).as("sources"),
        ])
        .where("accountTransaction.id", "=", id)
        .where("accountTransaction.isDeleted", "is not", sqliteTrue)
        .where("accountTransaction.amount", "is not", null)
        .where("accountTransaction.currency", "is not", null)
        .where("accountTransaction.occurredAt", "is not", null)
        .where("accountTransaction.kind", "is not", null)
        .where("account.kind", "is not", null)
        .limit(1)
        .$narrowType<{
          kind: KyselyNotNull
          amount: KyselyNotNull
          currency: KyselyNotNull
          occurredAt: KyselyNotNull
          accountKind: KyselyNotNull
        }>()
    )
)

/** Whether an account transaction exists, deleted or not. */
export const accountTransactionExistsQuery = cacheQuery(
  (id: AccountTransactionId) =>
    createQuery((db) =>
      db
        .selectFrom("accountTransaction")
        .select(["accountTransaction.id"])
        .where("accountTransaction.id", "=", id)
    )
)

/** Which of these Cashu operations already have their movement booked. */
export const bookedCashuOperationIdsQuery = cacheQuery(
  (cashuOperationIds: ReadonlyArray<CashuOperationId>) =>
    createQuery((db) =>
      db
        .selectFrom("accountTransactionCashu")
        .select(["cashuOperationId"])
        .where(
          "cashuOperationId",
          "in",
          cashuOperationIds.length === 0 ? [null] : cashuOperationIds
        )
        .where("isDeleted", "is not", sqliteTrue)
    )
)

/**
 * The account's IBAN transactions already recorded under one of
 * `bankReferences` — what a bank sync checks a downloaded statement against,
 * so a transfer is recorded once however often its window is read again.
 * `isClaimed` says whether a payment already holds it, so the sync re-checks
 * only the unclaimed ones for a payment that may have arrived since.
 */
export const ibanTransactionsByBankReferenceQuery = cacheQuery(
  ({
    accountId,
    bankReferences,
  }: {
    readonly accountId: AccountId
    readonly bankReferences: ReadonlyArray<NonEmptyString255>
  }) =>
    createQuery((db) =>
      db
        .selectFrom("accountTransactionIban")
        .innerJoin(
          "accountTransaction",
          "accountTransaction.id",
          "accountTransactionIban.id"
        )
        .select((eb) => [
          "accountTransactionIban.bankReference",
          "accountTransactionIban.id as accountTransactionId",
          eb
            .exists(
              eb
                .selectFrom("reconciliationClaim")
                .select("reconciliationClaim.id")
                .whereRef(
                  "reconciliationClaim.accountTransactionId",
                  "=",
                  "accountTransactionIban.id"
                )
                .where("reconciliationClaim.isDeleted", "is not", sqliteTrue)
            )
            .$castTo<0 | 1>()
            .as("isClaimed"),
        ])
        .where("accountTransaction.accountId", "=", accountId)
        .where("accountTransaction.isDeleted", "is not", sqliteTrue)
        .where("accountTransactionIban.isDeleted", "is not", sqliteTrue)
        .where("accountTransactionIban.bankReference", "in", bankReferences)
        .where("accountTransactionIban.bankReference", "is not", null)
        .$narrowType<{
          bankReference: KyselyNotNull
        }>()
    )
)
