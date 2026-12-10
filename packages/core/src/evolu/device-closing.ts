import {
  createIdFromString,
  kyselySql,
  type MutationOptions,
} from "@evolu/common"

import type { ClosingReadFor } from "../modules/closing/closing-queries.ts"
import type { ClosingId } from "../modules/closing/closing-types.ts"
import { cacheQuery } from "../modules/shared/evolu-utils.ts"
import {
  NonEmptyString255,
  type PositiveInteger,
} from "../modules/shared/schema.ts"
import {
  type ClosingDeviceStateId,
  createDeviceQuery,
  type DeviceAccountId,
  type DeviceEvolu,
} from "./device-client.ts"

const stateId = (accountId: DeviceAccountId): ClosingDeviceStateId =>
  createIdFromString<"ClosingDeviceState">(`closing-device-state:${accountId}`)

/**
 * The last closing this device made for the account (closing/0001), read
 * by a screen or by the press, which no screen's cache answers.
 */
export const closingDeviceStateQuery = cacheQuery(
  (accountId: DeviceAccountId, readFor: ClosingReadFor) =>
    createDeviceQuery((db) =>
      db
        .selectFrom("closingDeviceState")
        .select([
          "lastClosingId",
          "year",
          "lastSerial",
          kyselySql<ClosingReadFor>`${readFor}`.as("readFor"),
        ])
        .where("id", "=", stateId(accountId))
    )
)

export const keepClosingDeviceState = (
  deviceEvolu: DeviceEvolu,
  kept: {
    readonly accountId: DeviceAccountId
    readonly lastClosingId: ClosingId
    readonly year: PositiveInteger
    readonly lastSerial: PositiveInteger
  },
  options?: MutationOptions
): void => {
  deviceEvolu.upsert(
    "closingDeviceState",
    {
      ...kept,
      id: stateId(kept.accountId),
      lastClosingId: NonEmptyString255(kept.lastClosingId),
    },
    options
  )
}
