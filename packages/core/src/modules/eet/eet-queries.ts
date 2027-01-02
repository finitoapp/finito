import {
  type KyselyNotNull,
  kyselySql,
  type SqliteBoolean,
  sqliteTrue,
} from "@evolu/common"

import { createQuery } from "../../evolu/schema.ts"
import type { AccountKind } from "../account/account-types.ts"
import type { BillId } from "../bill/bill-types.ts"
import { legalEntityId } from "../legal-entity/legal-entity-utils.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import type { RefundId } from "../refund/refund-types.ts"
import { quotedAmountSatsSql } from "../shared/claimed-amount.ts"
import { cacheQuery } from "../shared/evolu-utils.ts"
import {
  claimsOfPayment,
  documentedTransactionIdSql,
  hasStandingDocument,
  reservedCorrectionNumberSql,
  reservedSaleNumberSql,
} from "../tax-document/tax-document-queries.ts"
import type { EetDateTime, EetReversalId, EetSaleId } from "./eet-types.ts"
import { eetSettingsId } from "./eet-utils.ts"

/**
 * When every reported sale of the payment `paymentId` names was confirmed,
 * `null` while one is not, or while it has none: a reversal is sent only
 * after its sales were. A correlated subquery, so a query works it out for
 * the rows it keeps rather than grouping every sale ever recorded.
 */
const saleConfirmedAtSql = (
  paymentId: "refund.paymentId" | "eetReversal.paymentId"
) =>
  kyselySql<EetDateTime | null>`(select case when count("eetSaleConfirmation"."id") = count(*) then max("eetSaleConfirmation"."receivedAt") end from "eetSale" left join "eetSaleConfirmation" on "eetSaleConfirmation"."id" = "eetSale"."id" and "eetSaleConfirmation"."isDeleted" is not ${sqliteTrue} where "eetSale"."paymentId" = ${kyselySql.ref(paymentId)} and "eetSale"."isDeleted" is not ${sqliteTrue} and "eetSale"."unsupportedReason" is null)`

export const eetSettingsQuery = createQuery((db) =>
  db
    .selectFrom("eetSettings")
    .leftJoin("eetCertificate", (join) =>
      join
        .onRef("eetCertificate.id", "=", "eetSettings.certificateId")
        .on("eetCertificate.isDeleted", "is not", sqliteTrue)
    )
    .select([
      "eetSettings.enabledAt",
      "eetSettings.environment",
      "eetSettings.establishmentId",
      "eetSettings.certificateId",
      "eetSettings.tipOwner",
      "eetSettings.logSyncEnabled",
      "eetSettings.productionFrom",
      "eetCertificate.eic",
      "eetCertificate.description",
      "eetCertificate.validFrom",
      "eetCertificate.validTo",
      "eetCertificate.isTestCertificate",
    ])
    .where("eetSettings.id", "=", eetSettingsId)
    .where("eetSettings.isDeleted", "is not", sqliteTrue)
)

export const eetSigningCertificateQuery = createQuery((db) =>
  db
    .selectFrom("eetSettings")
    .innerJoin(
      "eetCertificate",
      "eetCertificate.id",
      "eetSettings.certificateId"
    )
    .select([
      "eetCertificate.id",
      "eetCertificate.eic",
      "eetCertificate.certificateDer",
      "eetCertificate.privateKeyPkcs8",
      "eetCertificate.isTestCertificate",
    ])
    .where("eetSettings.id", "=", eetSettingsId)
    .where("eetSettings.isDeleted", "is not", sqliteTrue)
    .where("eetCertificate.isDeleted", "is not", sqliteTrue)
    .where("eetCertificate.eic", "is not", null)
    .where("eetCertificate.certificateDer", "is not", null)
    .where("eetCertificate.privateKeyPkcs8", "is not", null)
    .$narrowType<{
      eic: KyselyNotNull
      certificateDer: KyselyNotNull
      privateKeyPkcs8: KyselyNotNull
    }>()
)

/**
 * Changes whenever an EET sale or reversal may have become due: a claim,
 * sale, sale confirmation, refund, document answer, document number
 * reservation (eet/0022) or policy change was written, or the EET settings
 * or the documents switch changed (eet/0019).
 * No row while EET is off.
 *
 * The reporting job subscribes to this instead of the queries that find
 * what is due (`eetPaymentsToReportQuery`, `eetRefundsToReverseQuery`). Those read every claim made since EET was
 * enabled, and Evolu re-runs every subscribed query after every write, on
 * the payment terminal on its UI thread. A count, deleted rows included,
 * changes with every row written; the latest `updatedAt` with every later
 * change. A change synced with an older timestamp than the newest row moves
 * neither, which the job's periodic check catches (eet/0013).
 */
export const eetCreationTriggerQuery = createQuery((db) =>
  db
    .selectFrom("eetSettings")
    .select([
      "eetSettings.enabledAt",
      "eetSettings.tipOwner",
      kyselySql<
        number | null
      >`(select "documentsIssuedFrom" from "legalEntityCz" where "id" = ${legalEntityId})`.as(
        "documentsIssuedFrom"
      ),
      kyselySql<number>`(select count(*) from "methodPolicyChange")`.as(
        "policyChangeCount"
      ),
      kyselySql<
        string | null
      >`(select max("updatedAt") from "methodPolicyChange")`.as(
        "policyChangeUpdatedAt"
      ),
      kyselySql<number>`(select count(*) from "taxDocumentInput")`.as(
        "inputCount"
      ),
      kyselySql<
        string | null
      >`(select max("updatedAt") from "taxDocumentInput")`.as("inputUpdatedAt"),
      kyselySql<number>`(select count(*) from "reconciliationClaim")`.as(
        "claimCount"
      ),
      kyselySql<
        string | null
      >`(select max("updatedAt") from "reconciliationClaim")`.as(
        "claimUpdatedAt"
      ),
      // A reservation is written once, so its latest `createdAt` moves with
      // every one written here; one synced with an older timestamp waits for
      // the periodic check (eet/0013).
      kyselySql<
        string | null
      >`(select max("createdAt") from "taxDocumentReservation")`.as(
        "reservationCreatedAt"
      ),
      kyselySql<number>`(select count(*) from "eetSale")`.as("saleCount"),
      kyselySql<string | null>`(select max("updatedAt") from "eetSale")`.as(
        "saleUpdatedAt"
      ),
      kyselySql<number>`(select count(*) from "eetSaleConfirmation")`.as(
        "saleConfirmationCount"
      ),
      kyselySql<number>`(select count(*) from "refund")`.as("refundCount"),
      kyselySql<string | null>`(select max("updatedAt") from "refund")`.as(
        "refundUpdatedAt"
      ),
    ])
    .where("eetSettings.id", "=", eetSettingsId)
    .where("eetSettings.isDeleted", "is not", sqliteTrue)
    .where("eetSettings.enabledAt", "is not", null)
)

/**
 * The payments EET may report a sale for: settled first at or after EET was
 * enabled, with no sale record yet. The job reports those that get a
 * document and that EET's policy reports (eet/0019, `eetReportsPayment`),
 * under the number reserved for the document (`documentNumber`, eet/0022)
 * once one is.
 *
 * Driven from the claims made since EET was enabled
 * (`reconciliationClaim_claimedAt`), so a payment settled before then, or
 * never, costs nothing. The job keeps this subscribed, and Evolu re-runs it
 * after every write (payment/0026's context).
 */
export const eetPaymentsToReportQuery = createQuery((db) =>
  db
    .selectFrom((eb) =>
      eb
        .selectFrom("eetSettings")
        .innerJoin("reconciliationClaim", (join) =>
          join.onRef(
            "reconciliationClaim.claimedAt",
            ">=",
            "eetSettings.enabledAt"
          )
        )
        .select((eb) => [
          "reconciliationClaim.paymentId",
          "eetSettings.enabledAt",
          // The first active claim decides when the payment counts as
          // settled and by what method.
          eb
            .selectFrom("reconciliationClaim as firstClaim")
            .innerJoin(
              "accountTransaction",
              "accountTransaction.id",
              "firstClaim.accountTransactionId"
            )
            .innerJoin("account", "account.id", "accountTransaction.accountId")
            .select("firstClaim.id")
            .whereRef(
              "firstClaim.paymentId",
              "=",
              "reconciliationClaim.paymentId"
            )
            .where("firstClaim.isDeleted", "is not", sqliteTrue)
            .where("accountTransaction.isDeleted", "is not", sqliteTrue)
            .where("firstClaim.claimedAt", "is not", null)
            .where("account.kind", "is not", null)
            .orderBy("firstClaim.claimedAt")
            .orderBy("firstClaim.id")
            .limit(1)
            .as("firstClaimId"),
        ])
        .distinct()
        .where("eetSettings.id", "=", eetSettingsId)
        .where("eetSettings.isDeleted", "is not", sqliteTrue)
        .where("eetSettings.enabledAt", "is not", null)
        .where("reconciliationClaim.isDeleted", "is not", sqliteTrue)
        .where((eb) =>
          eb.not(
            eb.exists(
              eb
                .selectFrom("eetSale")
                .select("eetSale.id")
                .whereRef(
                  "eetSale.paymentId",
                  "=",
                  "reconciliationClaim.paymentId"
                )
                .where("eetSale.extraFrom", "is", null)
            )
          )
        )
        .as("candidate")
    )
    .innerJoin("payment", "payment.id", "candidate.paymentId")
    .innerJoin(
      "reconciliationClaim",
      "reconciliationClaim.id",
      "candidate.firstClaimId"
    )
    .innerJoin(
      "accountTransaction",
      "accountTransaction.id",
      "reconciliationClaim.accountTransactionId"
    )
    .innerJoin("account", "account.id", "accountTransaction.accountId")
    .leftJoin("paymentCashRegister", (join) =>
      join
        .onRef("paymentCashRegister.id", "=", "payment.id")
        .on("paymentCashRegister.isDeleted", "is not", sqliteTrue)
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
    .leftJoin("taxDocumentInput", (join) =>
      join
        .onRef("taxDocumentInput.paymentId", "=", "payment.id")
        .on("taxDocumentInput.isDeleted", "is not", sqliteTrue)
    )
    .select((eb) => [
      // What decides whether the payment gets a document, which EET waits
      // for (eet/0019): its claims, staff's answers and a document it holds.
      claimsOfPayment(eb).as("claims"),
      "taxDocumentInput.contentJson as inputJson",
      hasStandingDocument(eb).$castTo<SqliteBoolean>().as("hasDocument"),
      reservedSaleNumberSql("payment.id").as("documentNumber"),
    ])
    .select([
      "payment.id",
      "payment.billId",
      "payment.amount",
      "payment.tipAmount",
      "payment.currency",
      "payment.canceledAt",
      "payment.confirmedPaidAt",
      "payment.deviceId as paymentDeviceId",
      "paymentCashRegister.receivedAmount as cashReceivedAmount",
      // The first claim's own method sets the rate (`quotedAmountSats`).
      quotedAmountSatsSql({
        kind: "accountTransaction.kind",
        btc: "paymentBtc.amountSats",
        cashu: "paymentCashu.amountSats",
        lightningAddress: "paymentLightningAddress.amountSats",
      }).as("paymentAmountSats"),
      "candidate.enabledAt",
      "reconciliationClaim.claimedAt as firstClaimedAt",
      "reconciliationClaim.deviceId as firstClaimDeviceId",
      "account.kind as method",
      documentedTransactionIdSql.as("firstClaimTransactionId"),
      "accountTransaction.amount as firstClaimAmount",
      "accountTransaction.currency as firstClaimCurrency",
    ])
    .where("payment.isDeleted", "is not", sqliteTrue)
    .where("payment.amount", "is not", null)
    .where("payment.tipAmount", "is not", null)
    .where("payment.currency", "is not", null)
    .whereRef("reconciliationClaim.claimedAt", ">=", "candidate.enabledAt")
    .$narrowType<{
      amount: KyselyNotNull
      tipAmount: KyselyNotNull
      currency: KyselyNotNull
      enabledAt: KyselyNotNull
      firstClaimedAt: KyselyNotNull
      method: KyselyNotNull
      firstClaimTransactionId: KyselyNotNull
      firstClaimAmount: KyselyNotNull
      firstClaimCurrency: KyselyNotNull
    }>()
)

export const eetSalesToDeliverQuery = createQuery((db) =>
  db
    .selectFrom("eetSale")
    .leftJoin("eetSaleConfirmation", (join) =>
      join
        .onRef("eetSaleConfirmation.id", "=", "eetSale.id")
        .on("eetSaleConfirmation.isDeleted", "is not", sqliteTrue)
    )
    .select(["eetSale.id", "eetSale.deviceId", "eetSale.saleAt"])
    .where("eetSale.isDeleted", "is not", sqliteTrue)
    .where("eetSale.deviceId", "is not", null)
    .where("eetSale.saleAt", "is not", null)
    .where("eetSale.unsupportedReason", "is", null)
    .where((eb) =>
      eb.or([
        eb("eetSale.lastAttemptResult", "is", null),
        eb("eetSale.lastAttemptResult", "=", "retry"),
      ])
    )
    .where("eetSale.confirmedAt", "is", null)
    .where("eetSaleConfirmation.id", "is", null)
    .orderBy("eetSale.createdAt")
    .$narrowType<{ deviceId: KyselyNotNull; saleAt: KyselyNotNull }>()
)

const eetSaleColumns = [
  "eetSale.id",
  "eetSale.paymentId",
  "eetSale.billId",
  "eetSale.deviceId",
  "eetSale.method",
  "eetSale.amount",
  "eetSale.reportedTipAmount",
  "eetSale.currency",
  "eetSale.environment",
  "eetSale.eic",
  "eetSale.establishmentId",
  "eetSale.cashRegisterId",
  "eetSale.sequenceNumber",
  "eetSale.saleAt",
  "eetSale.unsupportedReason",
  "eetSale.hadUnansweredAttempt",
  "eetSale.attemptStartedAt",
  "eetSale.lastAttemptAt",
  "eetSale.lastAttemptResult",
  "eetSale.lastErrorType",
  "eetSale.lastErrorCode",
  "eetSale.lastErrorMessage",
  "eetSale.lastGlobalTransactionId",
  "eetSale.extraFrom",
  "eetSale.accountTransactionId",
  "eetSaleConfirmation.pok",
  "eetSaleConfirmation.receivedAt",
  "eetSaleConfirmation.isTest",
  "eetSaleConfirmation.warningsJson",
  "eetSaleConfirmation.globalTransactionId",
] as const

type EetSaleRequiredColumns = {
  paymentId: KyselyNotNull
  deviceId: KyselyNotNull
  method: KyselyNotNull
  amount: KyselyNotNull
  currency: KyselyNotNull
  environment: KyselyNotNull
  eic: KyselyNotNull
  establishmentId: KyselyNotNull
  cashRegisterId: KyselyNotNull
  sequenceNumber: KyselyNotNull
  saleAt: KyselyNotNull
}

export const eetSaleByIdQuery = cacheQuery((saleId: EetSaleId) =>
  createQuery((db) =>
    db
      .selectFrom("eetSale")
      .leftJoin("eetSaleConfirmation", (join) =>
        join
          .onRef("eetSaleConfirmation.id", "=", "eetSale.id")
          .on("eetSaleConfirmation.isDeleted", "is not", sqliteTrue)
      )
      .select(eetSaleColumns)
      .where("eetSale.id", "=", saleId)
      .where("eetSale.isDeleted", "is not", sqliteTrue)
      .where("eetSale.paymentId", "is not", null)
      .where("eetSale.saleAt", "is not", null)
      .$narrowType<EetSaleRequiredColumns>()
  )
)

export const eetSalesByPaymentIdQuery = cacheQuery((paymentId: PaymentId) =>
  createQuery((db) =>
    db
      .selectFrom("eetSale")
      .leftJoin("eetSaleConfirmation", (join) =>
        join
          .onRef("eetSaleConfirmation.id", "=", "eetSale.id")
          .on("eetSaleConfirmation.isDeleted", "is not", sqliteTrue)
      )
      .select(eetSaleColumns)
      .where("eetSale.paymentId", "=", paymentId)
      .where("eetSale.isDeleted", "is not", sqliteTrue)
      .where("eetSale.saleAt", "is not", null)
      .orderBy("eetSale.extraFrom")
      .$narrowType<EetSaleRequiredColumns>()
  )
)

export const eetSalesByBillIdQuery = cacheQuery((billId: BillId) =>
  createQuery((db) =>
    db
      .selectFrom("eetSale")
      .leftJoin("eetSaleConfirmation", (join) =>
        join
          .onRef("eetSaleConfirmation.id", "=", "eetSale.id")
          .on("eetSaleConfirmation.isDeleted", "is not", sqliteTrue)
      )
      .select(eetSaleColumns)
      .where("eetSale.billId", "=", billId)
      .where("eetSale.isDeleted", "is not", sqliteTrue)
      .where("eetSale.extraFrom", "is", null)
      .where("eetSale.paymentId", "is not", null)
      .where("eetSale.saleAt", "is not", null)
      .$narrowType<EetSaleRequiredColumns>()
  )
)

export const unconfirmedEetSalesQuery = createQuery((db) =>
  db
    .selectFrom("eetSale")
    .leftJoin("eetSaleConfirmation", (join) =>
      join
        .onRef("eetSaleConfirmation.id", "=", "eetSale.id")
        .on("eetSaleConfirmation.isDeleted", "is not", sqliteTrue)
    )
    .select(eetSaleColumns)
    .where("eetSale.isDeleted", "is not", sqliteTrue)
    .where("eetSale.confirmedAt", "is", null)
    .where("eetSaleConfirmation.id", "is", null)
    .where("eetSale.paymentId", "is not", null)
    .where("eetSale.saleAt", "is not", null)
    .orderBy("eetSale.saleAt", "desc")
    .$narrowType<EetSaleRequiredColumns>()
)

export const eetRefundsToReverseQuery = createQuery((db) =>
  db
    .selectFrom("refund")
    .innerJoin("eetSale", "eetSale.paymentId", "refund.paymentId")
    // The cash a refund from the register handed out (refund/0012).
    .leftJoin("refundCashRegister", (join) =>
      join
        .onRef("refundCashRegister.id", "=", "refund.id")
        .on("refundCashRegister.isDeleted", "is not", sqliteTrue)
    )
    .select([
      "refund.id",
      "refund.paymentId",
      "refund.deviceId",
      "refund.amount",
      "refundCashRegister.handedAmount as cashHandedAmount",
      "refund.isTip",
      "refund.refundedAt",
      "eetSale.id as saleId",
      saleConfirmedAtSql("refund.paymentId").as("saleConfirmedAt"),
      // The pořadové číslo of the reversal: its corrective document's
      // reserved number, and whether the sale was numbered by a document
      // at all (eet/0022).
      reservedCorrectionNumberSql.as("documentNumber"),
      reservedSaleNumberSql("refund.paymentId").as("saleDocumentNumber"),
    ])
    .where("refund.deviceId", "is not", null)
    .where("refund.isDeleted", "is not", sqliteTrue)
    .where("refund.paymentId", "is not", null)
    .where("refund.amount", "is not", null)
    .where("refund.refundedAt", "is not", null)
    .where("eetSale.isDeleted", "is not", sqliteTrue)
    .where("eetSale.extraFrom", "is", null)
    .where("eetSale.unsupportedReason", "is", null)
    .where((eb) =>
      eb.not(
        eb.exists(
          eb
            .selectFrom("eetReversal")
            .select("eetReversal.id")
            .whereRef("eetReversal.refundId", "=", "refund.id")
        )
      )
    )
    .orderBy("refund.refundedAt")
    .$narrowType<{
      paymentId: KyselyNotNull
      deviceId: KyselyNotNull
      amount: KyselyNotNull
      refundedAt: KyselyNotNull
    }>()
)

export const eetReversalsToDeliverQuery = createQuery((db) =>
  db
    .selectFrom("eetReversal")
    .leftJoin("eetReversalConfirmation", (join) =>
      join
        .onRef("eetReversalConfirmation.id", "=", "eetReversal.id")
        .on("eetReversalConfirmation.isDeleted", "is not", sqliteTrue)
    )
    .select([
      "eetReversal.id",
      "eetReversal.deviceId",
      "eetReversal.saleAt",
      saleConfirmedAtSql("eetReversal.paymentId").as("saleConfirmedAt"),
    ])
    .where("eetReversal.isDeleted", "is not", sqliteTrue)
    .where("eetReversal.deviceId", "is not", null)
    .where("eetReversal.saleAt", "is not", null)
    .where("eetReversal.unsupportedReason", "is", null)
    .where((eb) =>
      eb.or([
        eb("eetReversal.lastAttemptResult", "is", null),
        eb("eetReversal.lastAttemptResult", "=", "retry"),
      ])
    )
    .where("eetReversal.confirmedAt", "is", null)
    .where("eetReversalConfirmation.id", "is", null)
    .where(saleConfirmedAtSql("eetReversal.paymentId"), "is not", null)
    .orderBy("eetReversal.createdAt")
    .$narrowType<{
      deviceId: KyselyNotNull
      saleAt: KyselyNotNull
      saleConfirmedAt: KyselyNotNull
    }>()
)

const eetReversalColumns = [
  "eetReversal.id",
  "eetReversal.refundId",
  "eetReversal.saleId",
  "eetReversal.paymentId",
  "eetReversal.deviceId",
  "eetReversal.amount",
  "eetReversal.currency",
  "eetReversal.environment",
  "eetReversal.eic",
  "eetReversal.establishmentId",
  "eetReversal.cashRegisterId",
  "eetReversal.sequenceNumber",
  "eetReversal.saleAt",
  "eetReversal.unsupportedReason",
  "eetReversal.hadUnansweredAttempt",
  "eetReversal.attemptStartedAt",
  "eetReversal.lastAttemptAt",
  "eetReversal.lastAttemptResult",
  "eetReversal.lastErrorType",
  "eetReversal.lastErrorCode",
  "eetReversal.lastErrorMessage",
  "eetReversal.lastGlobalTransactionId",
  "eetReversalConfirmation.pok",
  "eetReversalConfirmation.receivedAt",
  "eetReversalConfirmation.isTest",
  "eetReversalConfirmation.warningsJson",
  "eetReversalConfirmation.globalTransactionId",
] as const

type EetReversalRequiredColumns = {
  refundId: KyselyNotNull
  saleId: KyselyNotNull
  paymentId: KyselyNotNull
  deviceId: KyselyNotNull
  amount: KyselyNotNull
  currency: KyselyNotNull
  environment: KyselyNotNull
  eic: KyselyNotNull
  establishmentId: KyselyNotNull
  cashRegisterId: KyselyNotNull
  sequenceNumber: KyselyNotNull
  saleAt: KyselyNotNull
}

/**
 * Every reversal with its confirmation and whether its sale was confirmed:
 * the one row shape the queries below share, so a screen renders a reversal
 * however it found it.
 */
const selectEetReversals = (
  db: Parameters<Parameters<typeof createQuery>[0]>[0]
) =>
  db
    .selectFrom("eetReversal")
    .leftJoin("eetReversalConfirmation", (join) =>
      join
        .onRef("eetReversalConfirmation.id", "=", "eetReversal.id")
        .on("eetReversalConfirmation.isDeleted", "is not", sqliteTrue)
    )
    .select(eetReversalColumns)
    .select(saleConfirmedAtSql("eetReversal.paymentId").as("saleConfirmedAt"))
    .where("eetReversal.isDeleted", "is not", sqliteTrue)
    .where("eetReversal.refundId", "is not", null)
    .where("eetReversal.saleAt", "is not", null)
    .$narrowType<EetReversalRequiredColumns>()

export const eetReversalByIdQuery = cacheQuery((reversalId: EetReversalId) =>
  createQuery((db) =>
    selectEetReversals(db).where("eetReversal.id", "=", reversalId)
  )
)

export const eetReversalsByPaymentIdQuery = cacheQuery((paymentId: PaymentId) =>
  createQuery((db) =>
    selectEetReversals(db).where("eetReversal.paymentId", "=", paymentId)
  )
)

/**
 * A payment's refunds with what each handed back (refund/0012), for the
 * part of a refund that returns money no sale reported (eet/0024).
 */
export const eetRefundsOfPaymentQuery = cacheQuery((paymentId: PaymentId) =>
  createQuery((db) =>
    db
      .selectFrom("refund")
      .leftJoin("refundCashRegister", (join) =>
        join
          .onRef("refundCashRegister.id", "=", "refund.id")
          .on("refundCashRegister.isDeleted", "is not", sqliteTrue)
      )
      .select([
        "refund.id",
        "refund.amount",
        "refundCashRegister.handedAmount as cashHandedAmount",
        "refund.isTip",
      ])
      .where("refund.paymentId", "=", paymentId)
      .where("refund.isDeleted", "is not", sqliteTrue)
      .where("refund.amount", "is not", null)
      .$narrowType<{ amount: KyselyNotNull }>()
  )
)

/** The storno of one refund, for the refund's detail screen. */
export const eetReversalByRefundIdQuery = cacheQuery((refundId: RefundId) =>
  createQuery((db) =>
    selectEetReversals(db).where("eetReversal.refundId", "=", refundId)
  )
)

export const unconfirmedEetReversalsQuery = createQuery((db) =>
  selectEetReversals(db)
    .where("eetReversal.confirmedAt", "is", null)
    .where("eetReversalConfirmation.id", "is", null)
    .orderBy("eetReversal.saleAt", "desc")
)

/**
 * A page of every sale and reversal reported to EET, or to be, newest first,
 * whatever its state (eet/0033), `limit` of them for `useInfiniteEvoluQuery`.
 * One query over both, so a page is cut at one point in time; each half walks
 * its own `saleAt` index and the limit stops both, so a page costs its own
 * length whatever the history's. Its columns are what the list draws and
 * what `deriveEetSaleStatus` reads.
 */
export const eetReportsPageQuery = cacheQuery((limit: number) =>
  createQuery((db) =>
    db
      .selectFrom("eetSale")
      .leftJoin("eetSaleConfirmation", (join) =>
        join
          .onRef("eetSaleConfirmation.id", "=", "eetSale.id")
          .on("eetSaleConfirmation.isDeleted", "is not", sqliteTrue)
      )
      .select([
        kyselySql<"sale" | "reversal">`'sale'`.as("kind"),
        kyselySql<EetSaleId | EetReversalId>`"eetSale"."id"`.as("id"),
        kyselySql<AccountKind | null>`"eetSale"."method"`.as("method"),
        "eetSale.paymentId",
        "eetSale.amount",
        "eetSale.currency",
        "eetSale.environment",
        "eetSale.sequenceNumber",
        "eetSale.saleAt",
        "eetSale.unsupportedReason",
        "eetSale.attemptStartedAt",
        "eetSale.lastAttemptAt",
        "eetSale.lastAttemptResult",
        "eetSale.lastErrorMessage",
        "eetSaleConfirmation.pok",
        "eetSaleConfirmation.isTest",
      ])
      .where("eetSale.isDeleted", "is not", sqliteTrue)
      .where("eetSale.paymentId", "is not", null)
      .where("eetSale.saleAt", "is not", null)
      .where("eetSale.amount", "is not", null)
      .where("eetSale.currency", "is not", null)
      .where("eetSale.environment", "is not", null)
      .where("eetSale.sequenceNumber", "is not", null)
      .unionAll((eb) =>
        eb
          .selectFrom("eetReversal")
          .leftJoin("eetReversalConfirmation", (join) =>
            join
              .onRef("eetReversalConfirmation.id", "=", "eetReversal.id")
              .on("eetReversalConfirmation.isDeleted", "is not", sqliteTrue)
          )
          .select([
            kyselySql<"sale" | "reversal">`'reversal'`.as("kind"),
            kyselySql<EetSaleId | EetReversalId>`"eetReversal"."id"`.as("id"),
            kyselySql<AccountKind | null>`null`.as("method"),
            "eetReversal.paymentId",
            "eetReversal.amount",
            "eetReversal.currency",
            "eetReversal.environment",
            "eetReversal.sequenceNumber",
            "eetReversal.saleAt",
            "eetReversal.unsupportedReason",
            "eetReversal.attemptStartedAt",
            "eetReversal.lastAttemptAt",
            "eetReversal.lastAttemptResult",
            "eetReversal.lastErrorMessage",
            "eetReversalConfirmation.pok",
            "eetReversalConfirmation.isTest",
          ])
          .where("eetReversal.isDeleted", "is not", sqliteTrue)
          .where("eetReversal.paymentId", "is not", null)
          .where("eetReversal.saleAt", "is not", null)
          .where("eetReversal.amount", "is not", null)
          .where("eetReversal.currency", "is not", null)
          .where("eetReversal.environment", "is not", null)
          .where("eetReversal.sequenceNumber", "is not", null)
      )
      .orderBy("saleAt", "desc")
      .limit(limit)
      .$narrowType<{
        paymentId: KyselyNotNull
        saleAt: KyselyNotNull
        amount: KyselyNotNull
        currency: KyselyNotNull
        environment: KyselyNotNull
        sequenceNumber: KyselyNotNull
      }>()
  )
)
