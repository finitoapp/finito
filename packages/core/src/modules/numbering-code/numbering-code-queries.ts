import { type InferRow, type KyselyNotNull, sqliteTrue } from "@evolu/common"
import { createQuery } from "../../evolu/schema.ts"
import type { DeviceId } from "../device/device-types.ts"
import { cacheQuery } from "../shared/evolu-utils.ts"
import type { NumberingCodeIndex } from "../shared/numbering.ts"
import {
  createNumberingCodeId,
  usedNumberingCodeId,
} from "./numbering-code-utils.ts"

/**
 * The live code of one device. Read inside the numbering lock only and by
 * no screen, so no tab answers it from a cache a screen keeps loaded
 * (tax-document/0004); a screen reads `numberingCodesQuery` instead.
 */
export const numberingCodeOfDeviceQuery = cacheQuery((deviceId: DeviceId) =>
  createQuery((db) =>
    db
      .selectFrom("numberingCode")
      .select(["id", "codeIndex"])
      .where("id", "=", createNumberingCodeId(deviceId))
      .where("isDeleted", "is not", sqliteTrue)
      .where("codeIndex", "is not", null)
      .$narrowType<{ codeIndex: KyselyNotNull }>()
  )
)

/** A live assignment can sync ahead of its reservation. Seek both indexes. */
export const largestNumberingCodeIndexQuery = createQuery((db) =>
  db
    .selectFrom("usedNumberingCode")
    .select((eb) => eb.fn.max("codeIndex").as("largestCodeIndex"))
    .unionAll(
      db
        .selectFrom("numberingCode")
        .select((eb) => eb.fn.max("codeIndex").as("largestCodeIndex"))
    )
)

export const numberingCodeHistoryQuery = cacheQuery(
  (codeIndex: NumberingCodeIndex) =>
    createQuery((db) =>
      db
        .selectFrom("usedNumberingCode")
        .select("id")
        .where("id", "=", usedNumberingCodeId(codeIndex))
    )
)

/** The live rows of one code. Read inside the numbering lock only. */
export const numberingCodeHoldersQuery = cacheQuery(
  (codeIndex: NumberingCodeIndex) =>
    createQuery((db) =>
      db
        .selectFrom("numberingCode")
        .select("deviceId")
        .where("codeIndex", "=", codeIndex)
        .where("isDeleted", "is not", sqliteTrue)
    )
)

/** Every live code, with the name of the device that numbers under it. */
const listCodes = cacheQuery((deviceId?: DeviceId) =>
  createQuery((db) =>
    db
      .selectFrom("numberingCode")
      .leftJoin("device", "device.id", "numberingCode.deviceId")
      .select([
        "numberingCode.id",
        "numberingCode.deviceId",
        "numberingCode.codeIndex",
        "device.name as deviceName",
      ])
      .where("numberingCode.isDeleted", "is not", sqliteTrue)
      .where("numberingCode.deviceId", "is not", null)
      .where("numberingCode.codeIndex", "is not", null)
      .where((eb) =>
        deviceId === undefined
          ? eb.and([])
          : eb("numberingCode.codeIndex", "in", (eb) =>
              eb
                .selectFrom("numberingCode as own")
                .select("own.codeIndex")
                .where("own.id", "=", createNumberingCodeId(deviceId))
                .where("own.isDeleted", "is not", sqliteTrue)
            )
      )
      .orderBy("numberingCode.codeIndex")
      .orderBy("numberingCode.deviceId")
      .$narrowType<{ deviceId: KyselyNotNull; codeIndex: KyselyNotNull }>()
  )
)

export const numberingCodesQuery = listCodes()
/** Home needs only devices holding this device's code. */
export const numberingPeersQuery = (deviceId: DeviceId) => listCodes(deviceId)

export type NumberingCodeListRow = InferRow<typeof numberingCodesQuery>
