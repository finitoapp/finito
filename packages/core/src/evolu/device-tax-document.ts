import { createIdFromString, type MutationOptions } from "@evolu/common"

import { cacheQuery } from "../modules/shared/evolu-utils.ts"
import type { PositiveInteger } from "../modules/shared/schema.ts"
import {
  createDeviceQuery,
  type DeviceAccountId,
  type DeviceEvolu,
  type TaxDocumentSerialId,
} from "./device-client.ts"

const serialId = (
  accountId: DeviceAccountId,
  year: number
): TaxDocumentSerialId =>
  createIdFromString<"TaxDocumentSerial">(
    `tax-document-serial:${accountId}|${year}`
  )

export const lastTaxDocumentSerialQuery = cacheQuery(
  (accountId: DeviceAccountId, year: number) =>
    createDeviceQuery((db) =>
      db
        .selectFrom("taxDocumentSerial")
        .select(["lastSerial"])
        .where("id", "=", serialId(accountId, year))
    )
)

export const keepLastTaxDocumentSerial = (
  deviceEvolu: DeviceEvolu,
  kept: {
    readonly accountId: DeviceAccountId
    readonly year: PositiveInteger
    readonly lastSerial: PositiveInteger
  },
  options?: MutationOptions
): void => {
  deviceEvolu.upsert(
    "taxDocumentSerial",
    { id: serialId(kept.accountId, kept.year), ...kept },
    options
  )
}
