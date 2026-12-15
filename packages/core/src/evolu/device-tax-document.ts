import { createIdFromString, type MutationOptions } from "@evolu/common"

import { cacheQuery } from "../modules/shared/evolu-utils.ts"
import type {
  NumberingCodeIndex,
  NumberingPeriod,
} from "../modules/shared/numbering.ts"
import type { PositiveInteger } from "../modules/shared/schema.ts"
import {
  createDeviceQuery,
  type DeviceAccountId,
  type DeviceEvolu,
  type TaxDocumentSerialId,
} from "./device-client.ts"

/** One row per account and series (tax-document/0026). */
const serialId = (
  accountId: DeviceAccountId,
  codeIndex: NumberingCodeIndex,
  period: NumberingPeriod
): TaxDocumentSerialId =>
  createIdFromString<"TaxDocumentSerial">(
    `tax-document-serial:${accountId}|${codeIndex}|${period}`
  )

export const lastTaxDocumentSerialQuery = cacheQuery(
  (
    accountId: DeviceAccountId,
    codeIndex: NumberingCodeIndex,
    period: NumberingPeriod
  ) =>
    createDeviceQuery((db) =>
      db
        .selectFrom("taxDocumentSerial")
        .select(["lastSerial"])
        .where("id", "=", serialId(accountId, codeIndex, period))
    )
)

export const keepLastTaxDocumentSerial = (
  deviceEvolu: DeviceEvolu,
  kept: {
    readonly accountId: DeviceAccountId
    readonly codeIndex: NumberingCodeIndex
    readonly period: NumberingPeriod
    readonly lastSerial: PositiveInteger
  },
  options?: MutationOptions
): void => {
  deviceEvolu.upsert(
    "taxDocumentSerial",
    { id: serialId(kept.accountId, kept.codeIndex, kept.period), ...kept },
    options
  )
}
