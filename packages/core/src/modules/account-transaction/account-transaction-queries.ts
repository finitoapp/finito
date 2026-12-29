import type { KyselyNotNull, NonEmptyReadonlyArray } from "@evolu/common"
import { evoluJsonArrayFrom, kyselySql, sqliteTrue } from "@evolu/common"
import type { ExpressionBuilder } from "kysely"

import { type AppDb, createQuery } from "../../evolu/schema.ts"
import type { AccountId } from "../account/account-types.ts"
import type { CashuOperationId } from "../cashu/cashu-types.ts"
import { cacheQuery } from "../shared/evolu-utils.ts"
import {
  Integer,
  type NonEmptyString,
  type NonEmptyString255,
} from "../shared/schema.ts"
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
          "accountTransaction.accountId",
          "accountTransaction.kind",
          "accountTransaction.amount",
          "accountTransaction.currency",
        ])
        .where("accountTransaction.id", "=", id)
        .where("accountTransaction.isDeleted", "is not", sqliteTrue)
        .where("accountTransaction.accountId", "is not", null)
        .where("accountTransaction.amount", "is not", null)
        .where("accountTransaction.currency", "is not", null)
        .where("accountTransaction.kind", "is not", null)
        .$narrowType<{
          accountId: KyselyNotNull
          kind: KyselyNotNull
          amount: KyselyNotNull
          currency: KyselyNotNull
        }>()
    )
)

/**
 * What Activity's Transactions tab narrows its list to (navigation/0020):
 * every movement, the unpaired ones (`isUnpaired`), or the money in or out.
 */
export type AccountTransactionsFilter =
  | "all"
  | "unpaired"
  | "incoming"
  | "outgoing"

const claimOf = (eb: ExpressionBuilder<AppDb, "accountTransaction">) =>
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

/**
 * Incoming money that pays nothing and is not marked as something else than
 * a sale: what staff pair by hand (navigation/0020, account/0014). A transfer
 * between the account's own wallets pays nothing and is no sale either.
 */
const isUnpaired = (eb: ExpressionBuilder<AppDb, "accountTransaction">) =>
  eb.and([
    eb("accountTransaction.amount", ">", Integer(0)),
    // Unary `+` keeps SQLite off `accountTransaction_internalTransferGroupId`,
    // which nearly every movement matches, so a window seeks its time.
    eb(kyselySql`+"accountTransaction"."internalTransferGroupId"`, "is", null),
    eb.not(eb.exists(claimOf(eb))),
    eb.not(
      eb.exists(
        eb
          .selectFrom("accountTransactionPurpose")
          .select("accountTransactionPurpose.id")
          .whereRef(
            "accountTransactionPurpose.id",
            "=",
            "accountTransaction.id"
          )
          .where("accountTransactionPurpose.isDeleted", "is not", sqliteTrue)
          .where("accountTransactionPurpose.purpose", "is not", null)
      )
    ),
    eb.not(
      eb.exists(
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
    ),
  ])

/**
 * A transfer staff confirmed by hand that the bank's record replaced
 * (payment/0047): the list shows the bank's. One that another device was
 * correcting to cash meanwhile is cash, which must not disappear.
 */
const isReplaced = (eb: ExpressionBuilder<AppDb, "accountTransaction">) =>
  eb.and([
    eb("accountTransaction.kind", "=", "iban"),
    eb.exists(
      eb
        .selectFrom("reconciliationClaim")
        .select("reconciliationClaim.id")
        .whereRef(
          "reconciliationClaim.accountTransactionId",
          "=",
          "accountTransaction.id"
        )
        .where(
          "reconciliationClaim.replacedByAccountTransactionId",
          "is not",
          null
        )
    ),
  ])

/**
 * Account transactions newest first, a page of `limit` at a time: Activity's
 * Transactions tab in Finito (navigation/0020), and web's read-only Spark
 * list. Each row says what it was for: the payments it pays (`claims`, with
 * their numbers and whether a person paired them), the withdrawal it made,
 * or what it is when it is no sale (`purpose`); and its IBAN symbols.
 */
export const accountTransactionsQuery = cacheQuery(
  (
    accountId: AccountId | null,
    filter: AccountTransactionsFilter,
    limit: number
  ) =>
    createQuery((db) => {
      const listed = db
        .selectFrom("accountTransaction")
        .innerJoin("account", "account.id", "accountTransaction.accountId")
        .leftJoin("accountTransactionIban", (join) =>
          join
            .onRef("accountTransactionIban.id", "=", "accountTransaction.id")
            .on("accountTransactionIban.isDeleted", "is not", sqliteTrue)
        )
        .leftJoin("accountTransactionPurpose", (join) =>
          join
            .onRef("accountTransactionPurpose.id", "=", "accountTransaction.id")
            .on("accountTransactionPurpose.isDeleted", "is not", sqliteTrue)
        )
        // The refund that took the money out (refund/0016): one at most.
        .leftJoin("refund", (join) =>
          join
            .onRef("refund.accountTransactionId", "=", "accountTransaction.id")
            .on("refund.isDeleted", "is not", sqliteTrue)
        )
        .leftJoin("paymentNumber as refundPaymentNumber", (join) =>
          join
            .onRef("refundPaymentNumber.id", "=", "refund.paymentId")
            .on("refundPaymentNumber.isDeleted", "is not", sqliteTrue)
        )
        .select([
          "accountTransaction.id",
          "accountTransaction.accountId",
          "account.name as accountName",
          "refund.id as refundId",
          "refundPaymentNumber.serialNumber as refundPaymentSerialNumber",
          "refundPaymentNumber.codeIndex as refundPaymentCodeIndex",
          "refundPaymentNumber.date as refundPaymentNumberDate",
          "accountTransaction.kind",
          "accountTransaction.amount",
          "accountTransaction.currency",
          "accountTransaction.occurredAt",
          "accountTransaction.note",
          "accountTransaction.internalTransferGroupId",
          "accountTransactionIban.variableSymbol",
          "accountTransactionIban.specificSymbol",
          "accountTransactionPurpose.purpose",
        ])
        .select((eb) => [
          eb.exists(claimOf(eb)).$castTo<0 | 1>().as("isClaimed"),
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
          evoluJsonArrayFrom(
            eb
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
              .select([
                "reconciliationClaim.paymentId",
                "reconciliationClaim.source",
                "paymentNumber.serialNumber as paymentSerialNumber",
                "paymentNumber.codeIndex as paymentCodeIndex",
                "paymentNumber.date as paymentNumberDate",
              ])
              .whereRef(
                "reconciliationClaim.accountTransactionId",
                "=",
                "accountTransaction.id"
              )
              .where("reconciliationClaim.isDeleted", "is not", sqliteTrue)
              .where("payment.isDeleted", "is not", sqliteTrue)
              .$narrowType<{ paymentId: KyselyNotNull }>()
          ).as("claims"),
        ])
        .where("accountTransaction.isDeleted", "is not", sqliteTrue)
        .where("accountTransaction.amount", "is not", null)
        .where("accountTransaction.currency", "is not", null)
        .where("accountTransaction.occurredAt", "is not", null)
        .where("accountTransaction.kind", "is not", null)
        .where((eb) => eb.not(isReplaced(eb)))
      const ofAccount =
        accountId === null
          ? listed
          : listed.where("accountTransaction.accountId", "=", accountId)
      const shown =
        filter === "unpaired"
          ? ofAccount.where(isUnpaired)
          : filter === "incoming"
            ? ofAccount.where("accountTransaction.amount", ">", Integer(0))
            : filter === "outgoing"
              ? ofAccount.where("accountTransaction.amount", "<", Integer(0))
              : ofAccount
      return shown
        .orderBy("accountTransaction.occurredAt", "desc")
        .orderBy("accountTransaction.id", "desc")
        .limit(limit)
        .$narrowType<{
          kind: KyselyNotNull
          amount: KyselyNotNull
          currency: KyselyNotNull
          occurredAt: KyselyNotNull
        }>()
    })
)

/** One account's transactions, newest first: `accountTransactionsQuery` of it. */
export const accountTransactionsByAccountQuery = (
  accountId: AccountId,
  limit: number
) => accountTransactionsQuery(accountId, "all", limit)

/**
 * The accounts with at least one transaction, by name: the accounts
 * Accounting's Transactions tab narrows its list by (navigation/0020),
 * counting nothing (navigation/0023).
 */
export const transactionAccountsQuery = createQuery((db) =>
  db
    .selectFrom("account")
    .select(["account.id", "account.name", "account.kind"])
    .where("account.isDeleted", "is not", sqliteTrue)
    .where("account.kind", "is not", null)
    .where(({ exists, selectFrom }) =>
      exists(
        selectFrom("accountTransaction")
          .select("accountTransaction.id")
          .whereRef("accountTransaction.accountId", "=", "account.id")
          .where("accountTransaction.isDeleted", "is not", sqliteTrue)
      )
    )
    .orderBy("account.name")
    .orderBy("account.id")
    .$narrowType<{ kind: KyselyNotNull }>()
)

/**
 * One account transaction, if any: whether the business has money moving
 * through its accounts, so Accounting's menu entry shows (navigation/0023),
 * without reading the accounts as `transactionAccountsQuery` does.
 */
export const anyAccountTransactionQuery = createQuery((db) =>
  db
    .selectFrom("accountTransaction")
    .select("id")
    .where("isDeleted", "is not", sqliteTrue)
    .limit(1)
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
        .leftJoin("accountTransactionPurpose as purpose", (join) =>
          join
            .onRef("purpose.id", "=", "accountTransaction.id")
            .on("purpose.isDeleted", "is not", sqliteTrue)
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
          "purpose.purpose",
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
          // The refund that took the money out (refund/0016).
          evoluJsonArrayFrom(
            eb
              .selectFrom("refund")
              .innerJoin("payment", "payment.id", "refund.paymentId")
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
                "refund.id as refundId",
                "refund.paymentId",
                "refund.amount",
                "refund.currency",
                "refund.isTip",
                "bill.label as billLabel",
                "bill.displayNumber as billDisplayNumber",
                "paymentNumber.serialNumber as paymentSerialNumber",
                "paymentNumber.codeIndex as paymentCodeIndex",
                "paymentNumber.date as paymentNumberDate",
              ])
              .whereRef(
                "refund.accountTransactionId",
                "=",
                "accountTransaction.id"
              )
              .where("refund.isDeleted", "is not", sqliteTrue)
              .where("refund.paymentId", "is not", null)
              .where("refund.amount", "is not", null)
              .where("refund.currency", "is not", null)
              .$narrowType<{
                paymentId: KyselyNotNull
                amount: KyselyNotNull
                currency: KyselyNotNull
              }>()
          ).as("refunds"),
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
        // Unary `+` keeps SQLite on `accountTransactionIban_bankReference`
        // rather than the account's whole history.
        .where(kyselySql`+"accountTransaction"."accountId"`, "=", accountId)
        .where("accountTransaction.isDeleted", "is not", sqliteTrue)
        .where("accountTransactionIban.isDeleted", "is not", sqliteTrue)
        .where("accountTransactionIban.bankReference", "in", bankReferences)
        .where("accountTransactionIban.bankReference", "is not", null)
        .$narrowType<{
          bankReference: KyselyNotNull
        }>()
    )
)
