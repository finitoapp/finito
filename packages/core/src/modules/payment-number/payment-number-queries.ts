import type { KyselyNotNull } from "@evolu/common"

import { createQuery } from "../../evolu/schema.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import { cacheQuery } from "../shared/evolu-utils.ts"
import type { NumberingCodeIndex } from "../shared/numbering.ts"
import type { DateString } from "../shared/schema.ts"

export const paymentNumberByPaymentIdQuery = cacheQuery(
  (paymentId: PaymentId) =>
    createQuery((db) =>
      db
        .selectFrom("paymentNumber")
        .selectAll()
        .where("id", "=", paymentId)
        .where("serialNumber", "is not", null)
        .$narrowType<{
          serialNumber: KyselyNotNull
        }>()
    )
)

/**
 * The largest serial of one code and day, deleted rows included
 * (payment/0039); `null` is the code-less series of the CLI. Read inside
 * the payment number lock only and by no screen, so no tab answers it from
 * a cache a screen keeps loaded (tax-document/0004).
 */
export const largestPaymentSerialQuery = cacheQuery(
  (codeIndex: NumberingCodeIndex | null, date: DateString) =>
    createQuery((db) =>
      db
        .selectFrom("paymentNumber")
        .select((expression) =>
          expression.fn.max("serialNumber").as("largestSerialNumber")
        )
        .where("codeIndex", codeIndex === null ? "is" : "=", codeIndex)
        .where("date", "=", date)
    )
)
