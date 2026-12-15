import { createIdFromString, type MutationOptions } from "@evolu/common"

import type { DeviceId } from "../modules/device/device-types.ts"
import { cacheQuery } from "../modules/shared/evolu-utils.ts"
import type { NumberingCodeIndex } from "../modules/shared/numbering.ts"
import {
  createDeviceQuery,
  type DeviceAccountId,
  type DeviceEvolu,
  type DeviceNumberingCodeId,
} from "./device-client.ts"

/** One row per account and device (device/0001). */
const keptCodeId = (
  accountId: DeviceAccountId,
  deviceId: DeviceId
): DeviceNumberingCodeId =>
  createIdFromString<"DeviceNumberingCode">(
    `device-numbering-code:${accountId}|${deviceId}`
  )

/**
 * The code `deviceId` last numbered under in `accountId`, kept on the
 * device. Read inside the numbering lock only.
 */
export const keptNumberingCodeQuery = cacheQuery(
  (accountId: DeviceAccountId, deviceId: DeviceId) =>
    createDeviceQuery((db) =>
      db
        .selectFrom("deviceNumberingCode")
        .select(["codeIndex"])
        .where("id", "=", keptCodeId(accountId, deviceId))
    )
)

/**
 * Keeps the code `deviceId` numbers under in `accountId`, so a device whose
 * app database was emptied goes on with it (device/0001).
 */
export const keepNumberingCode = (
  deviceEvolu: DeviceEvolu,
  kept: {
    readonly accountId: DeviceAccountId
    readonly deviceId: DeviceId
    readonly codeIndex: NumberingCodeIndex
  },
  options?: MutationOptions
): void => {
  deviceEvolu.upsert(
    "deviceNumberingCode",
    { id: keptCodeId(kept.accountId, kept.deviceId), ...kept },
    options
  )
}
