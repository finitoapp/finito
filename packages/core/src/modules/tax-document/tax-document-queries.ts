import {
  evoluJsonArrayFrom,
  type InferRow,
  type KyselyNotNull,
  kyselySql,
  sqliteTrue,
} from "@evolu/common"

import { createQuery } from "../../evolu/schema.ts"
import { settingsId } from "../app-settings/app-settings-utils.ts"
import type { DeviceId } from "../device/device-types.ts"
import { legalEntityId } from "../legal-entity/legal-entity-utils.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import { quotedAmountSatsSql } from "../shared/claimed-amount.ts"
import { cacheQuery } from "../shared/evolu-utils.ts"
import type { PositiveInteger } from "../shared/schema.ts"

export const taxDocumentsByPaymentIdQuery = cacheQuery((paymentId: PaymentId) =>
  createQuery((db) =>
    db
      .selectFrom("taxDocument")
      .select(["id", "paymentId", "deviceId", "year", "serial", "contentJson"])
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

export const documentIdsOfPaymentQuery = cacheQuery((paymentId: PaymentId) =>
  createQuery((db) =>
    db
      .selectFrom("taxDocument")
      .select("id")
      .where("paymentId", "=", paymentId)
      .where("isDeleted", "is not", sqliteTrue)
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

type AppDatabase = Parameters<Parameters<typeof createQuery>[0]>[0]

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
      ).as("claims"),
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
          .where("taxDocument.paymentId", "is not", null)
          .where("taxDocument.contentJson", "is not", null)
          .$narrowType<{
            paymentId: KyselyNotNull
            contentJson: KyselyNotNull
          }>()
      ).as("documentsOfBill"),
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
    .groupBy("paymentId")
    .having((expression) => expression.fn.countAll(), ">", 1)
    .$narrowType<{ paymentId: KyselyNotNull }>()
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
