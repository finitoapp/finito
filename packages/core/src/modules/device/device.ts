import type { IndexesConfig } from "@evolu/common/local-first"
import { z } from "zod"
import { DeviceRoleSchema } from "../access/access-types.ts"
import {
  type InferTable,
  NonEmptyString255Schema,
  TimestampMsSchema,
} from "../shared/schema.ts"
import { DeviceId } from "./device-types.ts"

export const device = {
  id: DeviceId,
  name: NonEmptyString255Schema,
  deviceType: NonEmptyString255Schema.nullable(),
  browserName: NonEmptyString255Schema.nullable(),
  osName: NonEmptyString255Schema.nullable(),
  /**
   * What the device may do without the PIN, as `PermissionsJson`; `null` is
   * nothing (access/0004). Written only by whoever holds the PIN, never by
   * the device's own start-up upsert.
   */
  defaultPermissions: z.string().max(1000).nullable(),
  /**
   * What the device is for (access/0015); `null` on a row no one gave a
   * role, which then shows the role its permissions match. Written only by
   * whoever holds the PIN, together with `defaultPermissions`, never by the
   * device's own start-up upsert.
   */
  role: DeviceRoleSchema.nullable(),
  /** Set by the device itself when its PIN entry blocks (access/0006). */
  pinBlockedAt: TimestampMsSchema.nullable(),
  /** Written by an unblock from another device (access/0006). */
  pinUnblockToken: NonEmptyString255Schema.nullable(),
} as const

export const deviceIndexes = ((create) => [
  create("device_name").on("device").column("name"),
]) satisfies IndexesConfig

export type DeviceRow = InferTable<typeof device>
