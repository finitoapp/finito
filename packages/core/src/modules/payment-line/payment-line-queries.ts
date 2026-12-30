import type { KyselyNotNull } from "@evolu/common"
import { sqliteTrue } from "@evolu/common"

import { createQuery } from "../../evolu/schema.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import { cacheQuery } from "../shared/evolu-utils.ts"

/**
 * The bill-line snapshot frozen for a payment at the moment it was created
 * (see `snapshotBillLinesForPayment` in `payment-line-actions.ts`). Empty
 * for a payment created before this snapshot existed, or one with no bill —
 * callers should treat an empty result as "no snapshot available", not "the
 * bill was empty". See docs/bill-payment-states.md.
 */
export const paymentLinesByPaymentIdQuery = cacheQuery((paymentId: PaymentId) =>
  createQuery((db) =>
    db
      .selectFrom("paymentLine")
      .selectAll()
      .where("paymentId", "=", paymentId)
      .where("isDeleted", "is not", sqliteTrue)
      .where("billId", "is not", null)
      .where("itemId", "is not", null)
      .where("type", "is not", null)
      .where("quantity", "is not", null)
      .where("totalAmount", "is not", null)
      .$narrowType<{
        billId: KyselyNotNull
        itemId: KyselyNotNull
        type: KyselyNotNull
        quantity: KyselyNotNull
        totalAmount: KyselyNotNull
      }>()
  )
)

/**
 * Every line frozen for a payment, of a bill or of a keypad sale, for
 * copying them to the payment that replaces it (payment/0049).
 */
export const paymentLinesToCopyQuery = cacheQuery((paymentId: PaymentId) =>
  createQuery((db) =>
    db
      .selectFrom("paymentLine")
      .select([
        "billId",
        "catalogItemId",
        "itemId",
        "type",
        "quantity",
        "totalAmount",
        "discountShare",
      ])
      .where("paymentId", "=", paymentId)
      .where("isDeleted", "is not", sqliteTrue)
      .where("itemId", "is not", null)
      .where("type", "is not", null)
      .where("quantity", "is not", null)
      .where("totalAmount", "is not", null)
      .$narrowType<{
        itemId: KyselyNotNull
        type: KyselyNotNull
        quantity: KyselyNotNull
        totalAmount: KyselyNotNull
      }>()
  )
)

/**
 * What a keypad sale sold (payment/0040): its payment lines without a bill,
 * each with its item's name, currency and VAT rate. Empty for a payment of a
 * bill, and for a keypad sale that kept no lines.
 */
export const keypadSaleLinesByPaymentIdQuery = cacheQuery(
  (paymentId: PaymentId) =>
    createQuery((db) =>
      db
        .selectFrom("paymentLine")
        .innerJoin("item", "item.id", "paymentLine.itemId")
        .select([
          "paymentLine.id as id",
          "item.name as name",
          "item.currency as currency",
          "item.unit as unit",
          "item.unitAmount as unitAmount",
          "item.taxRateId as taxRateId",
          "paymentLine.quantity as quantity",
          "paymentLine.totalAmount as totalAmount",
          "paymentLine.discountShare as discountShare",
        ])
        .where("paymentLine.paymentId", "=", paymentId)
        .where("paymentLine.isDeleted", "is not", sqliteTrue)
        .where("paymentLine.billId", "is", null)
        .where("paymentLine.quantity", "is not", null)
        .where("paymentLine.totalAmount", "is not", null)
        .where("item.name", "is not", null)
        .where("item.currency", "is not", null)
        .where("item.unitAmount", "is not", null)
        .orderBy("item.name")
        .$narrowType<{
          name: KyselyNotNull
          currency: KyselyNotNull
          unitAmount: KyselyNotNull
          quantity: KyselyNotNull
          totalAmount: KyselyNotNull
        }>()
    )
)
