import {
  evoluJsonArrayFrom,
  type InferRow,
  type KyselyNotNull,
  kyselySql,
  sqliteTrue,
} from "@evolu/common"
import type { ExpressionBuilder, Kysely } from "kysely"

import { createQuery } from "../../evolu/schema.ts"
import { settingsId } from "../app-settings/app-settings-utils.ts"
import type { DeviceId } from "../device/device-types.ts"
import { legalEntityId } from "../legal-entity/legal-entity-utils.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import type { RefundId } from "../refund/refund-types.ts"
import { quotedAmountSatsSql } from "../shared/claimed-amount.ts"
import { cacheQuery } from "../shared/evolu-utils.ts"
import type { PositiveInteger } from "../shared/schema.ts"
import type { TaxDocumentId } from "./tax-document-types.ts"

type AppDatabase = Parameters<Parameters<typeof createQuery>[0]>[0]

type AppDb =
  AppDatabase extends Pick<Kysely<infer Db>, "selectFrom"> ? Db : never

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

export const largestSerialQuery = cacheQuery(
  (deviceId: DeviceId, year: PositiveInteger) =>
    createQuery((db) =>
      db
        .selectFrom("taxDocument")
        .select((expression) =>
          expression.fn.max("taxDocument.serial").as("largestSerial")
        )
        .where("deviceId", "=", deviceId)
        .where("year", "=", year)
    )
)

export const deviceSeriesCodesQuery = createQuery((db) =>
  db
    .selectFrom("device")
    .select(["id", "documentSeriesCode"])
    .where("isDeleted", "is not", sqliteTrue)
    .where("documentSeriesCode", "is not", null)
    .$narrowType<{ documentSeriesCode: KyselyNotNull }>()
)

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
      "payment.keypadTaxRateId",
      "payment.createdAt",
      "paymentCashRegister.receivedAmount as cashReceivedAmount",
      "taxDocumentInput.contentJson as inputJson",
    ])
    .select((expression) => [
      claimsOfPayment(expression).as("claims"),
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
          .selectFrom("taxDocument")
          .innerJoin(
            "payment as documentedPayment",
            "documentedPayment.id",
            "taxDocument.paymentId"
          )
          .select(["taxDocument.paymentId", "taxDocument.contentJson"])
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

export const undocumentedPaymentsFactsQuery = createQuery((db) =>
  paymentsWithDocumentFacts(db)
    .where("payment.currency", "=", "CZK")
    .where((expression) =>
      expression.not(
        expression.exists(
          expression
            .selectFrom("taxDocument")
            .select("taxDocument.id")
            .whereRef("taxDocument.paymentId", "=", "payment.id")
            .where("taxDocument.isDeleted", "is not", sqliteTrue)
            .where(isStandingDocument)
        )
      )
    )
    .where((expression) => {
      const documentsIssuedFrom = expression
        .selectFrom("legalEntity")
        .select("legalEntity.documentsIssuedFrom")
        .where("legalEntity.id", "=", legalEntityId)
        .where("legalEntity.isDeleted", "is not", sqliteTrue)
      return expression.or([
        expression("payment.confirmedPaidAt", ">=", documentsIssuedFrom),
        expression(
          "payment.id",
          "in",
          expression
            .selectFrom("reconciliationClaim")
            .select("reconciliationClaim.paymentId")
            .where("reconciliationClaim.isDeleted", "is not", sqliteTrue)
            .where("reconciliationClaim.claimedAt", ">=", documentsIssuedFrom)
        ),
      ])
    })
)

export const twiceDocumentedPaymentsQuery = createQuery((db) =>
  db
    .selectFrom("taxDocument")
    .select("paymentId")
    .where("isDeleted", "is not", sqliteTrue)
    .where("paymentId", "is not", null)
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
    .select([
      "legalEntity.country",
      "legalEntity.vatPayer",
      "legalEntity.publicName",
      "legalEntity.legalName",
      "legalEntity.legalNameAddition",
      "legalEntity.seatStreet",
      "legalEntity.seatTown",
      "legalEntity.seatPostalCode",
      "legalEntity.ico",
      "legalEntity.dic",
      "legalEntity.registerEntry",
      "legalEntity.establishmentAddress",
      "legalEntity.documentsIssuedFrom",
      kyselySql<
        string | null
      >`(select "fiatCurrency" from "appSettings" where "id" = ${settingsId})`.as(
        "fiatCurrency"
      ),
      kyselySql<
        number | null
      >`(select "taxDocumentsEnabled" from "appSettings" where "id" = ${settingsId})`.as(
        "taxDocumentsEnabled"
      ),
      kyselySql<number>`(select count(*) from "reconciliationClaim")`.as(
        "claimCount"
      ),
      kyselySql<
        string | null
      >`(select max("updatedAt") from "reconciliationClaim")`.as(
        "claimUpdatedAt"
      ),
      kyselySql<number>`(select count(*) from "taxDocument")`.as(
        "documentCount"
      ),
      kyselySql<number>`(select count(*) from "taxDocumentInput")`.as(
        "inputCount"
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
        expression("legalEntity.documentsIssuedFrom", "is not", null),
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

export const refundsToCorrectQuery = createQuery((db) =>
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
    .orderBy("refund.refundedAt")
    .orderBy("refund.id")
)

export const refundCorrectionFactsQuery = cacheQuery((refundId: RefundId) =>
  createQuery((db) =>
    refundsWithCorrectionFacts(db).where("refund.id", "=", refundId)
  )
)

export type RefundCorrectionFactsRow = InferRow<
  ReturnType<typeof refundCorrectionFactsQuery>
>
