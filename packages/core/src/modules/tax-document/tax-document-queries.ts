import {
  type DateIso,
  evoluJsonArrayFrom,
  type InferRow,
  type KyselyNotNull,
  kyselySql,
  ok,
  type SqliteBoolean,
  sqliteTrue,
  type Task,
} from "@evolu/common"
import type { ExpressionBuilder, SqlBool } from "kysely"

import { type AppDb, createQuery } from "../../evolu/schema.ts"
import type { AccountTransactionId } from "../account-transaction/account-transaction-types.ts"
import { settingsQuery } from "../app-settings/app-settings-queries.ts"
import { settingsId } from "../app-settings/app-settings-utils.ts"
import { establishmentQuery } from "../establishment/establishment-queries.ts"
import { establishmentId } from "../establishment/establishment-utils.ts"
import { legalEntityQuery } from "../legal-entity/legal-entity-queries.ts"
import { legalEntityId } from "../legal-entity/legal-entity-utils.ts"
import { methodPolicyChangesQuery } from "../method-policy/method-policy-queries.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import type { RefundId } from "../refund/refund-types.ts"
import { quotedAmountSatsSql } from "../shared/claimed-amount.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import { cacheQuery, sqlIdsIn } from "../shared/evolu-utils.ts"
import type {
  NumberingCodeIndex,
  NumberingPeriod,
} from "../shared/numbering.ts"
import { taxRatesQuery } from "../tax-rate/tax-rate-queries.ts"
import {
  defaultTaxDocumentNumberFormat,
  taxDocumentNumberSeriesId,
} from "./tax-document-number-utils.ts"
import type { TaxDocumentId } from "./tax-document-types.ts"
import {
  type AccountDocumentFacts,
  derivePaymentDocumentState,
  issuesDocumentInApp,
  type PaymentDocumentFacts,
  toPaymentDocumentFacts,
} from "./tax-document-utils.ts"

type AppDatabase = Parameters<Parameters<typeof createQuery>[0]>[0]

const isStandingDocument = (
  expression: ExpressionBuilder<AppDb, "taxDocument">
) =>
  expression.and([
    expression("taxDocument.originalDocumentId", "is", null),
    expression.not(
      expression.exists(
        expression
          .selectFrom("taxDocument as cancel")
          .select("cancel.id")
          .whereRef("cancel.originalDocumentId", "=", "taxDocument.id")
          .where("cancel.refundId", "is", null)
          .where("cancel.isDeleted", "is not", sqliteTrue)
      )
    ),
    expression.not(
      expression.exists(
        expression
          .selectFrom("taxDocument as replacement")
          .select("replacement.id")
          .whereRef("replacement.replacedDocumentId", "=", "taxDocument.id")
          .where("replacement.isDeleted", "is not", sqliteTrue)
      )
    ),
  ])

/**
 * One tax document, if any: whether the business has ever issued one, even
 * with documents switched off since, without reading them all.
 */
export const anyTaxDocumentQuery = createQuery((db) =>
  db
    .selectFrom("taxDocument")
    .select("id")
    .where("isDeleted", "is not", sqliteTrue)
    .limit(1)
)

export const taxDocumentsByPaymentIdQuery = cacheQuery((paymentId: PaymentId) =>
  createQuery((db) =>
    db
      .selectFrom("taxDocument")
      .select([
        "id",
        "paymentId",
        "deviceId",
        "year",
        "serial",
        "contentJson",
        "refundId",
        "originalDocumentId",
        "replacedDocumentId",
        "createdAt",
      ])
      .where("paymentId", "=", paymentId)
      .where("isDeleted", "is not", sqliteTrue)
      .where("deviceId", "is not", null)
      .where("year", "is not", null)
      .where("serial", "is not", null)
      .where("contentJson", "is not", null)
      .orderBy("year")
      .orderBy("serial")
      .orderBy("id")
      .$narrowType<{
        paymentId: KyselyNotNull
        deviceId: KyselyNotNull
        year: KyselyNotNull
        serial: KyselyNotNull
        contentJson: KyselyNotNull
      }>()
  )
)

/**
 * Every document issued from `from` up to before `to`, newest first:
 * Activity's Documents tab, a month at a time (navigation/0020), which sums
 * the month's VAT from their content and checks each series for gaps by
 * `codeIndex`, `period` and `serial`. The payment's number comes along,
 * which the row names its payment by.
 */
export const taxDocumentsInPeriodQuery = cacheQuery(
  (from: DateIso, to: DateIso) =>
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
          "taxDocument.paymentId",
          "taxDocument.deviceId",
          "taxDocument.contentJson",
          "taxDocument.refundId",
          "taxDocument.originalDocumentId",
          "taxDocument.replacedDocumentId",
          "taxDocument.createdAt",
          "taxDocument.year",
          "taxDocument.codeIndex",
          "taxDocument.period",
          "taxDocument.serial",
          "paymentNumber.serialNumber as paymentSerialNumber",
          "paymentNumber.codeIndex as paymentCodeIndex",
          "paymentNumber.date as paymentNumberDate",
        ])
        .where("taxDocument.isDeleted", "is not", sqliteTrue)
        .where("taxDocument.createdAt", ">=", from)
        .where("taxDocument.createdAt", "<", to)
        .where("taxDocument.paymentId", "is not", null)
        .where("taxDocument.deviceId", "is not", null)
        .where("taxDocument.contentJson", "is not", null)
        .orderBy("taxDocument.createdAt", "desc")
        .orderBy("taxDocument.id", "desc")
        .$narrowType<{
          paymentId: KyselyNotNull
          deviceId: KyselyNotNull
          contentJson: KyselyNotNull
          createdAt: KyselyNotNull
        }>()
    )
)
export type TaxDocumentInPeriodRow = InferRow<
  ReturnType<typeof taxDocumentsInPeriodQuery>
>

export const standingDocumentIdsOfPaymentQuery = cacheQuery(
  (paymentId: PaymentId) =>
    createQuery((db) =>
      db
        .selectFrom("taxDocument")
        .select("id")
        .where("paymentId", "=", paymentId)
        .where("isDeleted", "is not", sqliteTrue)
        .where(isStandingDocument)
    )
)

/**
 * The largest serial a series took, `0` when none, deleted rows included
 * (tax-document/0026): of its documents and of its reservations
 * (tax-document/0031), so a reserved serial is never given again before its
 * document is issued. Read inside the issuing lock only and by no screen
 * (tax-document/0004).
 */
export const largestSerialQuery = cacheQuery(
  (codeIndex: NumberingCodeIndex, period: NumberingPeriod) =>
    createQuery((db) =>
      db
        .selectFrom("taxDocument")
        .select(
          kyselySql<number>`max(coalesce(max("taxDocument"."serial"), 0), coalesce((select max("serial") from "taxDocumentReservation" where "codeIndex" = ${codeIndex} and "period" = ${period}), 0))`.as(
            "largestSerial"
          )
        )
        .where("codeIndex", "=", codeIndex)
        .where("period", "=", period)
    )
)

/**
 * The first document issued under a reservation, by its number: a
 * document's id is its issuing device's (tax-document/0032), so two devices
 * can each issue one under it.
 */
const documentIssuedUnderSql = kyselySql<TaxDocumentId | null>`(select "id" from "taxDocument" where "codeIndex" = "taxDocumentReservation"."codeIndex" and "period" = "taxDocumentReservation"."period" and "serial" = "taxDocumentReservation"."serial" and "paymentId" = "taxDocumentReservation"."paymentId" and "isDeleted" is not ${sqliteTrue} order by "createdAt", "id" limit 1)`

/**
 * Whether the payment's sale went to EET under the reservation's number:
 * a document is issued under that one first (tax-document/0032).
 */
const saleCarriesNumberSql = kyselySql<SqliteBoolean>`exists (select 1 from "eetSale" where "eetSale"."paymentId" = "taxDocumentReservation"."paymentId" and "eetSale"."sequenceNumber" = "taxDocumentReservation"."number" and "eetSale"."isDeleted" is not ${sqliteTrue})`

const reservationsOf = (db: AppDatabase) =>
  db
    .selectFrom("taxDocumentReservation")
    .select([
      "taxDocumentReservation.id",
      "taxDocumentReservation.deviceId",
      "taxDocumentReservation.codeIndex",
      "taxDocumentReservation.period",
      "taxDocumentReservation.serial",
      "taxDocumentReservation.number",
      "taxDocumentReservation.reservedAt",
      documentIssuedUnderSql.as("documentId"),
    ])
    .where("taxDocumentReservation.isDeleted", "is not", sqliteTrue)
    .where("taxDocumentReservation.deviceId", "is not", null)
    .where("taxDocumentReservation.codeIndex", "is not", null)
    .where("taxDocumentReservation.period", "is not", null)
    .where("taxDocumentReservation.serial", "is not", null)
    .where("taxDocumentReservation.number", "is not", null)
    .where("taxDocumentReservation.reservedAt", "is not", null)
    .$narrowType<{
      deviceId: KyselyNotNull
      codeIndex: KyselyNotNull
      period: KyselyNotNull
      serial: KyselyNotNull
      number: KyselyNotNull
      reservedAt: KyselyNotNull
    }>()

/**
 * The numbers reserved for a payment's sale document, each with the first
 * document issued under it (tax-document/0031): the one its EET sale
 * carries first, then the earliest (tax-document/0032), so a document
 * takes the number EET already reported. Read inside the issuing lock, so
 * no screen reads it (tax-document/0026).
 */
export const paymentReservationsQuery = cacheQuery((paymentId: PaymentId) =>
  createQuery((db) =>
    reservationsOf(db)
      .where("taxDocumentReservation.paymentId", "=", paymentId)
      .where("taxDocumentReservation.refundId", "is", null)
      .orderBy(saleCarriesNumberSql, "desc")
      .orderBy("taxDocumentReservation.reservedAt")
      .orderBy("taxDocumentReservation.id")
  )
)

/** The numbers reserved for a refund's corrective document, as above. */
export const refundReservationsQuery = cacheQuery((refundId: RefundId) =>
  createQuery((db) =>
    reservationsOf(db)
      .where("taxDocumentReservation.refundId", "=", refundId)
      .orderBy("taxDocumentReservation.reservedAt")
      .orderBy("taxDocumentReservation.id")
  )
)

/**
 * The number a payment's sale document is to carry, for its payment detail:
 * one the app does not issue is issued outside it under this number, which
 * EET reports (tax-document/0032). As `paymentReservationsQuery` orders them.
 */
export const paymentReservedNumberQuery = cacheQuery((paymentId: PaymentId) =>
  createQuery((db) =>
    db
      .selectFrom("taxDocumentReservation")
      .select("taxDocumentReservation.number")
      .where("taxDocumentReservation.paymentId", "=", paymentId)
      .where("taxDocumentReservation.refundId", "is", null)
      .where("taxDocumentReservation.isDeleted", "is not", sqliteTrue)
      .where("taxDocumentReservation.number", "is not", null)
      .orderBy(saleCarriesNumberSql, "desc")
      .orderBy("taxDocumentReservation.reservedAt")
      .orderBy("taxDocumentReservation.id")
      .limit(1)
      .$narrowType<{ number: KyselyNotNull }>()
  )
)

/**
 * The number of a payment's sale document: the pořadové číslo EET reports
 * its sale under (eet/0022), `null` while none is. The number reserved
 * first (tax-document/0031), or for a document issued before reservations,
 * the number of the first sale document issued for the payment.
 */
export const reservedSaleNumberSql = (
  paymentId: "payment.id" | "refund.paymentId"
) =>
  kyselySql<
    string | null
  >`coalesce((select "number" from "taxDocumentReservation" where "paymentId" = ${kyselySql.ref(paymentId)} and "refundId" is null and "isDeleted" is not ${sqliteTrue} and "number" is not null order by "reservedAt", "id" limit 1), (select json_extract("contentJson", '$.number') from "taxDocument" where "paymentId" = ${kyselySql.ref(paymentId)} and "refundId" is null and "originalDocumentId" is null and "replacedDocumentId" is null and "isDeleted" is not ${sqliteTrue} order by "createdAt", "id" limit 1))`

/** The number of a refund's corrective document, as above. */
export const reservedCorrectionNumberSql = kyselySql<
  string | null
>`coalesce((select "number" from "taxDocumentReservation" where "refundId" = "refund"."id" and "isDeleted" is not ${sqliteTrue} and "number" is not null order by "reservedAt", "id" limit 1), (select json_extract("contentJson", '$.number') from "taxDocument" where "refundId" = "refund"."id" and "isDeleted" is not ${sqliteTrue} order by "createdAt", "id" limit 1))`

/**
 * The last serial each live numbering code took in one period, null for a
 * code that took none, for the numbering screen: of its documents and of
 * its reservations (tax-document/0031). Apart from
 * `largestSerialQuery`, which no screen reads (tax-document/0004); each
 * code seeks its series by the index alone.
 */
export const lastSerialsInPeriodQuery = cacheQuery((period: NumberingPeriod) =>
  createQuery((db) =>
    db
      .selectFrom("numberingCode")
      .select([
        "numberingCode.codeIndex",
        // A reserved serial is taken (tax-document/0031), so the screen
        // shows it as the last one before its document is issued.
        kyselySql<
          number | null
        >`nullif(max(coalesce((select max("serial") from "taxDocument" where "codeIndex" = "numberingCode"."codeIndex" and "period" = ${period}), 0), coalesce((select max("serial") from "taxDocumentReservation" where "codeIndex" = "numberingCode"."codeIndex" and "period" = ${period}), 0)), 0)`.as(
          "lastSerial"
        ),
      ])
      .where("numberingCode.isDeleted", "is not", sqliteTrue)
      .where("numberingCode.codeIndex", "is not", null)
      .$narrowType<{ codeIndex: KyselyNotNull }>()
  )
)

/** The document number format, when the merchant set one. */
export const taxDocumentNumberSeriesQuery = createQuery((db) =>
  db
    .selectFrom("taxDocumentNumberSeries")
    // Each control writes only its column, including on the first edit.
    .select(({ fn, val }) => [
      fn
        .coalesce(
          "serialNumberDigits",
          val(defaultTaxDocumentNumberFormat.serialNumberDigits)
        )
        .as("serialNumberDigits"),
      fn
        .coalesce("yearFormat", val(defaultTaxDocumentNumberFormat.yearFormat))
        .as("yearFormat"),
      fn
        .coalesce("reset", val(defaultTaxDocumentNumberFormat.reset))
        .as("reset"),
    ])
    .where("id", "=", taxDocumentNumberSeriesId)
    .where("isDeleted", "is not", sqliteTrue)
)

/**
 * The transaction that documents and EET name a claim's money by: the one
 * staff confirmed by hand, when the bank's record replaced it (payment/0047).
 */
export const documentedTransactionIdSql = kyselySql<AccountTransactionId | null>`coalesce((
    select "replaced"."accountTransactionId" from "reconciliationClaim" as "replaced"
    where "replaced"."paymentId" = "reconciliationClaim"."paymentId"
      and "replaced"."replacedByAccountTransactionId" = "reconciliationClaim"."accountTransactionId"
    limit 1
  ), "reconciliationClaim"."accountTransactionId")`

/** A payment's active claims, for `settlementClaimsOf`; EET reads them too (eet/0019). */
export const claimsOfPayment = (
  expression: ExpressionBuilder<AppDb, "payment">
) =>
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
        documentedTransactionIdSql.as("accountTransactionId"),
        "reconciliationClaim.accountTransactionId as recordedTransactionId",
        "reconciliationClaim.deviceId",
        "reconciliationClaim.claimedAt",
        "reconciliationClaim.correctedToCashAt",
        "reconciliationClaim.correctedToCashFromKind",
        "accountTransaction.kind",
        "accountTransaction.amount",
        "accountTransaction.currency",
        quotedAmountSatsSql({
          kind: "accountTransaction.kind",
          btc: "paymentBtc.amountSats",
          cashu: "paymentCashu.amountSats",
          lightningAddress: "paymentLightningAddress.amountSats",
        }).as("paymentAmountSats"),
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
        recordedTransactionId: KyselyNotNull
        claimedAt: KyselyNotNull
        kind: KyselyNotNull
        amount: KyselyNotNull
        currency: KyselyNotNull
      }>()
  )

const paymentsWithDocumentFacts = (db: AppDatabase) =>
  db
    .selectFrom("payment")
    .leftJoin("paymentCashRegister", (join) =>
      join
        .onRef("paymentCashRegister.id", "=", "payment.id")
        .on("paymentCashRegister.isDeleted", "is not", sqliteTrue)
    )
    .leftJoin("taxDocumentInput", (join) =>
      join
        .onRef("taxDocumentInput.paymentId", "=", "payment.id")
        .on("taxDocumentInput.isDeleted", "is not", sqliteTrue)
    )
    .select([
      "payment.id",
      "payment.deviceId",
      "payment.billId",
      "payment.amount",
      "payment.tipAmount",
      "payment.currency",
      "payment.canceledAt",
      "payment.confirmedPaidAt",
      "payment.createdAt",
      "paymentCashRegister.receivedAmount as cashReceivedAmount",
      "taxDocumentInput.contentJson as inputJson",
    ])
    .select((expression) => [
      claimsOfPayment(expression).as("claims"),
      // A sale EET reported for it, which commits it to a document
      // (`paymentDocumentDecision`, tax-document/0029): an index seek per payment.
      expression
        .exists(
          expression
            .selectFrom("eetSale")
            .select("eetSale.id")
            .whereRef("eetSale.paymentId", "=", "payment.id")
            .where("eetSale.extraFrom", "is", null)
        )
        .$castTo<SqliteBoolean>()
        .as("eetReported"),
      evoluJsonArrayFrom(
        expression
          .selectFrom("paymentLine")
          .innerJoin("item", "item.id", "paymentLine.itemId")
          .select([
            "paymentLine.itemId",
            "paymentLine.catalogItemId",
            "paymentLine.type",
            "paymentLine.quantity",
            "paymentLine.totalAmount",
            "paymentLine.discountShare",
            "item.name",
            "item.unit",
            "item.unitAmount",
            "item.taxRateId",
          ])
          .whereRef("paymentLine.paymentId", "=", "payment.id")
          .where("paymentLine.isDeleted", "is not", sqliteTrue)
          .where("paymentLine.itemId", "is not", null)
          .where("paymentLine.type", "is not", null)
          .where("paymentLine.quantity", "is not", null)
          .where("paymentLine.totalAmount", "is not", null)
          .where("item.name", "is not", null)
          .where("item.unitAmount", "is not", null)
          .orderBy("paymentLine.createdAt")
          .orderBy("paymentLine.id")
          .$narrowType<{
            itemId: KyselyNotNull
            type: KyselyNotNull
            quantity: KyselyNotNull
            totalAmount: KyselyNotNull
            name: KyselyNotNull
            unitAmount: KyselyNotNull
          }>()
      ).as("frozenLines"),
      evoluJsonArrayFrom(
        expression
          // The bill's payments first, then their documents: SQLite keeps a
          // CROSS JOIN's order, and would otherwise walk every original
          // document (`originalDocumentId IS NULL`) for each payment.
          .selectFrom("payment as documentedPayment")
          .crossJoin("taxDocument")
          .select(["taxDocument.paymentId", "taxDocument.contentJson"])
          .whereRef("taxDocument.paymentId", "=", "documentedPayment.id")
          .whereRef("documentedPayment.billId", "=", "payment.billId")
          .where("taxDocument.isDeleted", "is not", sqliteTrue)
          .where(isStandingDocument)
          .where("taxDocument.paymentId", "is not", null)
          .where("taxDocument.contentJson", "is not", null)
          .$narrowType<{
            paymentId: KyselyNotNull
            contentJson: KyselyNotNull
          }>()
      ).as("documentsOfBill"),
      evoluJsonArrayFrom(
        expression
          .selectFrom("taxDocumentInput")
          .innerJoin(
            "payment as givenPayment",
            "givenPayment.id",
            "taxDocumentInput.paymentId"
          )
          .select([
            "taxDocumentInput.paymentId",
            "taxDocumentInput.contentJson",
          ])
          .whereRef("givenPayment.billId", "=", "payment.billId")
          .where("taxDocumentInput.isDeleted", "is not", sqliteTrue)
          .where("taxDocumentInput.paymentId", "is not", null)
          .where("taxDocumentInput.contentJson", "is not", null)
          .where((input) =>
            input.not(
              input.exists(
                input
                  .selectFrom("taxDocument")
                  .select("taxDocument.id")
                  .whereRef(
                    "taxDocument.paymentId",
                    "=",
                    "taxDocumentInput.paymentId"
                  )
                  .where("taxDocument.isDeleted", "is not", sqliteTrue)
                  .where(isStandingDocument)
              )
            )
          )
          .$narrowType<{
            paymentId: KyselyNotNull
            contentJson: KyselyNotNull
          }>()
      ).as("inputsOfBill"),
    ])
    .where("payment.isDeleted", "is not", sqliteTrue)
    .where("payment.amount", "is not", null)
    .where("payment.tipAmount", "is not", null)
    .where("payment.currency", "is not", null)
    .where("payment.createdAt", "is not", null)
    .orderBy("payment.createdAt")
    .orderBy("payment.id")
    .$narrowType<{
      amount: KyselyNotNull
      tipAmount: KyselyNotNull
      currency: KyselyNotNull
      createdAt: KyselyNotNull
    }>()

export const paymentDocumentFactsQuery = cacheQuery((paymentId: PaymentId) =>
  createQuery((db) =>
    paymentsWithDocumentFacts(db).where("payment.id", "=", paymentId)
  )
)

/** The given payments' document facts: a closing's candidates (closing/0009). */
export const paymentsDocumentFactsQuery = cacheQuery(
  (paymentIds: ReadonlyArray<PaymentId>) =>
    createQuery((db) =>
      paymentsWithDocumentFacts(db)
        .clearOrderBy()
        .where(kyselySql<SqlBool>`"payment"."id" in ${sqlIdsIn(paymentIds)}`)
    )
)

export const paymentOfDocumentFactsQuery = cacheQuery(
  (documentId: TaxDocumentId) =>
    createQuery((db) =>
      paymentsWithDocumentFacts(db).where(
        "payment.id",
        "=",
        db
          .selectFrom("taxDocument as chosen")
          .select("chosen.paymentId")
          .where("chosen.id", "=", documentId)
      )
    )
)

const documentsIssuedFromOf = (
  expression: ExpressionBuilder<AppDb, "payment">
) =>
  expression
    .selectFrom("legalEntityCz")
    .select("legalEntityCz.documentsIssuedFrom")
    .where("legalEntityCz.id", "=", legalEntityId)
    .where("legalEntityCz.isDeleted", "is not", sqliteTrue)

/** Whether the payment holds a standing document: an index seek per payment. */
export const hasStandingDocument = (
  expression: ExpressionBuilder<AppDb, "payment">
) =>
  expression.exists(
    expression
      .selectFrom("taxDocument")
      .select("taxDocument.id")
      .whereRef("taxDocument.paymentId", "=", "payment.id")
      .where("taxDocument.isDeleted", "is not", sqliteTrue)
      .where(isStandingDocument)
  )

const undocumentedPaymentsFacts = (db: AppDatabase) =>
  paymentsWithDocumentFacts(db)
    .where("payment.currency", "=", "CZK")
    .where((expression) => expression.not(hasStandingDocument(expression)))
    .where((expression) => {
      const documentsIssuedFrom = documentsIssuedFromOf(expression)
      return expression.or([
        expression("payment.confirmedPaidAt", ">=", documentsIssuedFrom),
        // Per payment, so one payment's read seeks its own claims.
        expression.exists(
          expression
            .selectFrom("reconciliationClaim")
            .select("reconciliationClaim.id")
            .whereRef("reconciliationClaim.paymentId", "=", "payment.id")
            .where("reconciliationClaim.isDeleted", "is not", sqliteTrue)
            .where("reconciliationClaim.claimedAt", ">=", documentsIssuedFrom)
        ),
      ])
    })

/**
 * The payments that may wait for a document, by the hints
 * (tax-document/0024): a superset the documents narrow. A claim or a
 * confirmation from the documents moment on that names no document, and a
 * claim or payment whose hint names a document that no longer stands
 * (cancelled or replaced, which are few). Each is an index seek.
 */
const documentCandidateIds = (
  expression: ExpressionBuilder<AppDb, "payment">
) => {
  const documentsIssuedFrom = documentsIssuedFromOf(expression)
  const unstoodDocumentIds = expression
    .selectFrom("taxDocument as cancel")
    .select("cancel.originalDocumentId as documentId")
    .where("cancel.refundId", "is", null)
    .where("cancel.originalDocumentId", "is not", null)
    .where("cancel.isDeleted", "is not", sqliteTrue)
    .unionAll(
      expression
        .selectFrom("taxDocument as replacement")
        .select("replacement.replacedDocumentId as documentId")
        .where("replacement.replacedDocumentId", "is not", null)
        .where("replacement.isDeleted", "is not", sqliteTrue)
    )
  return expression
    .selectFrom("reconciliationClaim as unhintedClaim")
    .select("unhintedClaim.paymentId as id")
    .where("unhintedClaim.taxDocumentId", "is", null)
    .where("unhintedClaim.claimedAt", ">=", documentsIssuedFrom)
    .where("unhintedClaim.isDeleted", "is not", sqliteTrue)
    .unionAll(
      expression
        .selectFrom("payment as unhintedPayment")
        .select("unhintedPayment.id")
        .where("unhintedPayment.taxDocumentId", "is", null)
        .where("unhintedPayment.confirmedPaidAt", ">=", documentsIssuedFrom)
        .where("unhintedPayment.isDeleted", "is not", sqliteTrue)
    )
    .unionAll(
      expression
        .selectFrom("reconciliationClaim as staleClaim")
        .select("staleClaim.paymentId as id")
        .where("staleClaim.taxDocumentId", "in", unstoodDocumentIds)
        .where("staleClaim.isDeleted", "is not", sqliteTrue)
    )
    .unionAll(
      expression
        .selectFrom("payment as stalePayment")
        .select("stalePayment.id")
        .where("stalePayment.taxDocumentId", "in", unstoodDocumentIds)
        .where("stalePayment.isDeleted", "is not", sqliteTrue)
    )
}

export const undocumentedPaymentsFactsQuery = createQuery((db) =>
  undocumentedPaymentsFacts(db).where("payment.id", "in", documentCandidateIds)
)

/** `undocumentedPaymentsFactsQuery` of one payment, read by the documents alone: issuing it seeks, never walks the history. */
export const undocumentedPaymentFactsQuery = cacheQuery(
  (paymentId: PaymentId) =>
    createQuery((db) =>
      undocumentedPaymentsFacts(db).where("payment.id", "=", paymentId)
    )
)

/**
 * The candidates of `undocumentedPaymentsFactsQuery` that hold a standing
 * document after all: a claim that came after its document, a document
 * that came before the hints, a hint naming a document that no longer
 * stands. The device that issued the document names it on them
 * (tax-document/0024), and they stop being candidates.
 */
export const documentHintsToWriteQuery = createQuery((db) =>
  db
    .selectFrom("payment")
    .select(["payment.id", "payment.taxDocumentId"])
    .select((expression) => {
      const standing = expression
        .selectFrom("taxDocument")
        .whereRef("taxDocument.paymentId", "=", "payment.id")
        .where("taxDocument.isDeleted", "is not", sqliteTrue)
        .where(isStandingDocument)
        .orderBy("taxDocument.id")
        .limit(1)
      return [
        standing.select("taxDocument.id").as("documentId"),
        standing.select("taxDocument.deviceId").as("documentDeviceId"),
        evoluJsonArrayFrom(
          expression
            .selectFrom("reconciliationClaim")
            .select([
              "reconciliationClaim.id",
              "reconciliationClaim.taxDocumentId",
            ])
            .whereRef("reconciliationClaim.paymentId", "=", "payment.id")
            .where("reconciliationClaim.isDeleted", "is not", sqliteTrue)
        ).as("claims"),
      ]
    })
    .where("payment.id", "in", documentCandidateIds)
    .where("payment.isDeleted", "is not", sqliteTrue)
    .where(hasStandingDocument)
)

export const twiceDocumentedPaymentsQuery = createQuery((db) =>
  db
    .selectFrom("taxDocument")
    .select("paymentId")
    .where("isDeleted", "is not", sqliteTrue)
    // Only the payments with two original documents are checked for
    // standing ones. They are counted from the index alone: a filter on
    // `originalDocumentId IS NULL` would walk every original document.
    .where("paymentId", "in", (expression) =>
      expression
        .selectFrom("taxDocument as original")
        .select("original.paymentId")
        .where("original.paymentId", "is not", null)
        .groupBy("original.paymentId")
        .having((having) =>
          having(
            having.fn.countAll(),
            ">",
            having(having.fn.count("original.originalDocumentId"), "+", 1)
          )
        )
    )
    .where(isStandingDocument)
    .groupBy("paymentId")
    .having((expression) => expression.fn.countAll(), ">", 1)
    .$narrowType<{ paymentId: KyselyNotNull }>()
)

export const twiceCorrectedDocumentsQuery = createQuery((db) =>
  db
    .selectFrom("taxDocument")
    .select([
      "id",
      "paymentId",
      "deviceId",
      "contentJson",
      "refundId",
      "originalDocumentId",
      "replacedDocumentId",
      "createdAt",
    ])
    .where("isDeleted", "is not", sqliteTrue)
    .where("paymentId", "is not", null)
    .where("deviceId", "is not", null)
    .where("contentJson", "is not", null)
    .where((expression) => {
      const correctedTwice = expression
        .selectFrom("taxDocument as correction")
        .select("correction.originalDocumentId")
        .where("correction.originalDocumentId", "is not", null)
        .where("correction.isDeleted", "is not", sqliteTrue)
        .groupBy("correction.originalDocumentId")
        .having((having) => having.fn.countAll(), ">", 1)
      return expression.or([
        expression("id", "in", correctedTwice),
        expression("originalDocumentId", "in", correctedTwice),
      ])
    })
    .$narrowType<{
      paymentId: KyselyNotNull
      deviceId: KyselyNotNull
      contentJson: KyselyNotNull
    }>()
)

export type PaymentDocumentFactsRow = InferRow<
  ReturnType<typeof paymentDocumentFactsQuery>
>

export const taxDocumentTriggerQuery = createQuery((db) =>
  db
    .selectFrom("legalEntity")
    .leftJoin("legalEntityCz", "legalEntityCz.id", "legalEntity.id")
    .leftJoin("establishment", (join) =>
      join.on("establishment.id", "=", establishmentId)
    )
    .select([
      "legalEntity.country",
      "legalEntity.vatPayer",
      "legalEntity.publicName",
      "legalEntity.legalName",
      "legalEntity.legalNameAddition",
      "legalEntity.addressLine",
      "legalEntity.city",
      "legalEntity.postalCode",
      "legalEntity.vatNumber",
      "legalEntity.registerEntry",
      "legalEntityCz.registrationNumber",
      "legalEntityCz.documentsIssuedFrom",
      "establishment.addressLine as establishmentAddressLine",
      "establishment.city as establishmentCity",
      "establishment.postalCode as establishmentPostalCode",
      "establishment.printOnDocuments as establishmentPrintOnDocuments",
      kyselySql<
        string | null
      >`(select "fiatCurrency" from "appSettings" where "id" = ${settingsId})`.as(
        "fiatCurrency"
      ),
      kyselySql<number>`(select count(*) from "reconciliationClaim")`.as(
        "claimCount"
      ),
      kyselySql<
        string | null
      >`(select max("updatedAt") from "reconciliationClaim")`.as(
        "claimUpdatedAt"
      ),
      // A synced sale can change the decision without a new claim or answer.
      kyselySql<number>`(select count(*) from "eetSale")`.as("eetSaleCount"),
      kyselySql<number>`(select count(*) from "taxDocument")`.as(
        "documentCount"
      ),
      kyselySql<number>`(select count(*) from "taxDocumentInput")`.as(
        "inputCount"
      ),
      kyselySql<number>`(select count(*) from "methodPolicyChange")`.as(
        "policyChangeCount"
      ),
      kyselySql<
        string | null
      >`(select max("updatedAt") from "methodPolicyChange")`.as(
        "policyChangeUpdatedAt"
      ),
      kyselySql<number>`(select count(*) from "refund")`.as("refundCount"),
      kyselySql<string | null>`(select max("updatedAt") from "refund")`.as(
        "refundUpdatedAt"
      ),
      kyselySql<
        string | null
      >`(select max("updatedAt") from "taxDocumentInput")`.as("inputUpdatedAt"),
      kyselySql<
        number | null
      >`(select max("confirmedPaidAt") from "payment")`.as(
        "latestConfirmedPaidAt"
      ),
      kyselySql<number>`(select count(*) from "payment" where "confirmedPaidAt" is not null)`.as(
        "confirmedPaidCount"
      ),
    ])
    .where("legalEntity.id", "=", legalEntityId)
    .where("legalEntity.isDeleted", "is not", sqliteTrue)
    .where((expression) =>
      expression.or([
        expression("legalEntityCz.documentsIssuedFrom", "is not", null),
        expression.exists(
          expression.selectFrom("taxDocument").select("taxDocument.id")
        ),
      ])
    )
)

export const documentsBesideDocumentQuery = cacheQuery(
  (documentId: TaxDocumentId) =>
    createQuery((db) =>
      db
        .selectFrom("taxDocument")
        .select([
          "id",
          "paymentId",
          "deviceId",
          "contentJson",
          "refundId",
          "originalDocumentId",
          "replacedDocumentId",
          "createdAt",
        ])
        .where(
          "paymentId",
          "=",
          db
            .selectFrom("taxDocument as chosen")
            .select("chosen.paymentId")
            .where("chosen.id", "=", documentId)
        )
        .where("isDeleted", "is not", sqliteTrue)
        .where("deviceId", "is not", null)
        .where("contentJson", "is not", null)
        .$narrowType<{
          paymentId: KyselyNotNull
          deviceId: KyselyNotNull
          contentJson: KyselyNotNull
        }>()
    )
)

export const documentIdsOfRefundQuery = cacheQuery((refundId: RefundId) =>
  createQuery((db) =>
    db
      .selectFrom("taxDocument")
      .select("id")
      .where("refundId", "=", refundId)
      .where("isDeleted", "is not", sqliteTrue)
  )
)

const refundsWithCorrectionFacts = (db: AppDatabase) =>
  db
    .selectFrom("refund")
    .innerJoin("payment", "payment.id", "refund.paymentId")
    .select([
      "refund.id",
      "refund.paymentId",
      "refund.deviceId",
      "refund.amount",
      "refund.method",
      "refund.refundedAt",
      "refund.isTip",
      "refund.issuesCorrection",
      "payment.amount as paymentAmount",
      "payment.currency as paymentCurrency",
    ])
    .select((expression) => [
      claimsOfPayment(expression).as("claims"),
      evoluJsonArrayFrom(
        expression
          .selectFrom("refundLine")
          .innerJoin(
            "paymentLine",
            "paymentLine.id",
            "refundLine.paymentLineId"
          )
          .select([
            "paymentLine.itemId",
            "refundLine.quantity",
            "refundLine.amount",
          ])
          .whereRef("refundLine.refundId", "=", "refund.id")
          .where("refundLine.isDeleted", "is not", sqliteTrue)
          .where("paymentLine.itemId", "is not", null)
          .where("refundLine.quantity", "is not", null)
          .where("refundLine.amount", "is not", null)
          .orderBy("refundLine.id")
          .$narrowType<{
            itemId: KyselyNotNull
            quantity: KyselyNotNull
            amount: KyselyNotNull
          }>()
      ).as("lines"),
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
            "taxDocument.createdAt",
          ])
          .whereRef("taxDocument.paymentId", "=", "refund.paymentId")
          .where("taxDocument.isDeleted", "is not", sqliteTrue)
          .where("taxDocument.deviceId", "is not", null)
          .where("taxDocument.contentJson", "is not", null)
          .orderBy("taxDocument.id")
          .$narrowType<{
            deviceId: KyselyNotNull
            contentJson: KyselyNotNull
          }>()
      ).as("documentsOfPayment"),
      evoluJsonArrayFrom(
        expression
          .selectFrom("refund as refundOfPayment")
          .select([
            "refundOfPayment.id",
            "refundOfPayment.amount",
            "refundOfPayment.refundedAt",
            "refundOfPayment.isTip",
          ])
          .select((refundOfPayment) => [
            evoluJsonArrayFrom(
              refundOfPayment
                .selectFrom("refundLine as returnedLine")
                .innerJoin(
                  "paymentLine as returnedPaymentLine",
                  "returnedPaymentLine.id",
                  "returnedLine.paymentLineId"
                )
                .select([
                  "returnedPaymentLine.itemId",
                  "returnedLine.quantity",
                  "returnedLine.amount",
                ])
                .whereRef("returnedLine.refundId", "=", "refundOfPayment.id")
                .where("returnedLine.isDeleted", "is not", sqliteTrue)
                .where("returnedPaymentLine.itemId", "is not", null)
                .where("returnedLine.quantity", "is not", null)
                .where("returnedLine.amount", "is not", null)
                .orderBy("returnedLine.id")
                .$narrowType<{
                  itemId: KyselyNotNull
                  quantity: KyselyNotNull
                  amount: KyselyNotNull
                }>()
            ).as("lines"),
          ])
          .whereRef("refundOfPayment.paymentId", "=", "refund.paymentId")
          .where("refundOfPayment.isDeleted", "is not", sqliteTrue)
          .where("refundOfPayment.amount", "is not", null)
          .where("refundOfPayment.refundedAt", "is not", null)
          .$narrowType<{ amount: KyselyNotNull; refundedAt: KyselyNotNull }>()
      ).as("refundsOfPayment"),
    ])
    .where("refund.isDeleted", "is not", sqliteTrue)
    .where("refund.paymentId", "is not", null)
    .where("refund.amount", "is not", null)
    .where("refund.method", "is not", null)
    .where("refund.refundedAt", "is not", null)
    .where("payment.amount", "is not", null)
    .where("payment.currency", "is not", null)
    .$narrowType<{
      paymentId: KyselyNotNull
      amount: KyselyNotNull
      method: KyselyNotNull
      refundedAt: KyselyNotNull
      paymentAmount: KyselyNotNull
      paymentCurrency: KyselyNotNull
    }>()

const refundsToCorrect = (db: AppDatabase) =>
  refundsWithCorrectionFacts(db)
    .where("refund.isTip", "is", null)
    .where((expression) =>
      expression.and([
        expression.exists(
          expression
            .selectFrom("taxDocument")
            .select("taxDocument.id")
            .whereRef("taxDocument.paymentId", "=", "refund.paymentId")
            .where("taxDocument.isDeleted", "is not", sqliteTrue)
        ),
        expression.not(
          expression.exists(
            expression
              .selectFrom("taxDocument")
              .select("taxDocument.id")
              .whereRef("taxDocument.refundId", "=", "refund.id")
              .where("taxDocument.isDeleted", "is not", sqliteTrue)
          )
        ),
      ])
    )

export const refundsToCorrectQuery = createQuery((db) =>
  refundsToCorrect(db).orderBy("refund.refundedAt").orderBy("refund.id")
)

/** Which of the given refunds still wait for a corrective document: a closing's (closing/0009). */
export const refundsToCorrectAmongQuery = cacheQuery(
  (refundIds: ReadonlyArray<RefundId>) =>
    createQuery((db) =>
      refundsToCorrect(db).where(
        kyselySql<SqlBool>`"refund"."id" in ${sqlIdsIn(refundIds)}`
      )
    )
)

export const refundCorrectionFactsQuery = cacheQuery((refundId: RefundId) =>
  createQuery((db) =>
    refundsWithCorrectionFacts(db).where("refund.id", "=", refundId)
  )
)

export type RefundCorrectionFactsRow = InferRow<
  ReturnType<typeof refundCorrectionFactsQuery>
>

/** What a payment's document reads of the account (`toPaymentDocumentFacts`). */
export const loadAccountDocumentFacts =
  (): Task<AccountDocumentFacts, never, EvoluDep> => async (run) => {
    const { evolu } = run.deps
    const [
      [legalEntity],
      documentPolicies,
      [establishment],
      [settings],
      taxRates,
    ] = await Promise.all([
      evolu.loadQuery(legalEntityQuery),
      evolu.loadQuery(methodPolicyChangesQuery("document")),
      evolu.loadQuery(establishmentQuery),
      evolu.loadQuery(settingsQuery),
      evolu.loadQuery(taxRatesQuery),
    ])
    return ok({
      legalEntity,
      documentPolicies,
      establishment,
      settings,
      taxRates,
    })
  }

/** A payment's document facts, `null` once a document of it stands. */
export const loadUndocumentedPayment =
  (paymentId: PaymentId): Task<PaymentDocumentFacts | null, never, EvoluDep> =>
  async (run) => {
    const { evolu } = run.deps
    const [documents, [payment], account] = await Promise.all([
      evolu.loadQuery(standingDocumentIdsOfPaymentQuery(paymentId)),
      evolu.loadQuery(undocumentedPaymentFactsQuery(paymentId)),
      run.ok(loadAccountDocumentFacts()),
    ])
    if (documents.length > 0 || payment === undefined) return ok(null)
    return ok(toPaymentDocumentFacts(payment, account))
  }

/**
 * Whether the app will still issue a payment's document that is not issued
 * yet (`issuesDocumentInApp`); `false` once one stands. A refund's reversal
 * waits for it (eet/0022): only the issued document says whether the refund
 * corrects anything.
 */
export const paymentDocumentFollowsInApp =
  (paymentId: PaymentId): Task<boolean, never, EvoluDep> =>
  async (run) => {
    const facts = await run.ok(loadUndocumentedPayment(paymentId))
    return ok(
      facts !== null && issuesDocumentInApp(derivePaymentDocumentState(facts))
    )
  }
