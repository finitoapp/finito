import { type InferRow, type KyselyNotNull, sqliteTrue } from "@evolu/common"

import { createQuery } from "../../evolu/schema.ts"
import { cacheQuery } from "../shared/evolu-utils.ts"
import type { DeviceId } from "./device-types.ts"

const deviceColumns = [
  "id",
  "name",
  "deviceType",
  "browserName",
  "osName",
  "defaultPermissions",
  "role",
  "pinBlockedAt",
  "pinUnblockToken",
] as const

/** Every device of the account that has synced its row (access/0004). */
export const devicesQuery = createQuery((db) =>
  db
    .selectFrom("device")
    .select(deviceColumns)
    .where("isDeleted", "is not", sqliteTrue)
    .where("name", "is not", null)
    .orderBy("name")
    .$narrowType<{ name: KyselyNotNull }>()
)

export type DeviceListRow = InferRow<typeof devicesQuery>

/** A device row, a removed one included. */
export const deviceByIdQuery = cacheQuery((id: DeviceId) =>
  createQuery((db) =>
    db
      .selectFrom("device")
      .select([...deviceColumns, "isDeleted"])
      .where("id", "=", id)
  )
)
