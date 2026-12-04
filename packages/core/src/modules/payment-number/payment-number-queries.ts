import type { KyselyNotNull } from "@evolu/common"

import { createQuery } from "../../evolu/schema.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import { cacheQuery } from "../shared/evolu-utils.ts"
import { paymentLastNumberId } from "./payment-number-utils.ts"

export const paymentNumbersByNewestQuery = createQuery((db) =>
  db
    .selectFrom("paymentNumber")
    .selectAll()
    .where("serialNumber", "is not", null)
    .where("date", "is not", null)
    .orderBy("date", "desc")
    .orderBy("serialNumber", "desc")
    .$narrowType<{
      serialNumber: KyselyNotNull
      date: KyselyNotNull
    }>()
)

export const paymentNumberByPaymentIdQuery = cacheQuery(
  (paymentId: PaymentId) =>
    createQuery((db) =>
      db
        .selectFrom("paymentNumber")
        .selectAll()
        .where("id", "=", paymentId)
        .where("serialNumber", "is not", null)
        .where("date", "is not", null)
        .$narrowType<{
          serialNumber: KyselyNotNull
          date: KyselyNotNull
        }>()
    )
)

export const paymentLastNumberQuery = createQuery((db) =>
  db
    .selectFrom("paymentLastNumber")
    .selectAll()
    .where("id", "=", paymentLastNumberId)
    .where("serialNumber", "is not", null)
    .$narrowType<{
      serialNumber: KyselyNotNull
    }>()
)
