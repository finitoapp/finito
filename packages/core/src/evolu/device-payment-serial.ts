import { createIdFromString, type MutationOptions } from "@evolu/common"
import { cacheQuery } from "../modules/shared/evolu-utils.ts"
import type { NumberingCodeIndex } from "../modules/shared/numbering.ts"
import type { DateString, PositiveInteger } from "../modules/shared/schema.ts"
import {
  createDeviceQuery,
  type DeviceAccountId,
  type DeviceEvolu,
} from "./device-client.ts"

const serialId = (
  accountId: DeviceAccountId,
  codeIndex: NumberingCodeIndex,
  date: DateString
) =>
  createIdFromString<"PaymentSerial">(
    `payment-serial:${accountId}|${codeIndex}|${date}`
  )

export const lastPaymentSerialQuery = cacheQuery(
  (
    accountId: DeviceAccountId,
    codeIndex: NumberingCodeIndex,
    date: DateString
  ) =>
    createDeviceQuery((db) =>
      db
        .selectFrom("paymentSerial")
        .select("lastSerial")
        .where("id", "=", serialId(accountId, codeIndex, date))
    )
)

export const keepLastPaymentSerial = (
  deviceEvolu: DeviceEvolu,
  kept: {
    readonly accountId: DeviceAccountId
    readonly codeIndex: NumberingCodeIndex
    readonly date: DateString
    readonly lastSerial: PositiveInteger
  },
  options?: MutationOptions
): void => {
  deviceEvolu.upsert(
    "paymentSerial",
    {
      id: serialId(kept.accountId, kept.codeIndex, kept.date),
      ...kept,
    },
    options
  )
}
