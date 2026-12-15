import type { IndexesConfig } from "@evolu/common/local-first"

import { DeviceId } from "../device/device-types.ts"
import { NumberingCodeIndexSchema } from "../shared/numbering.ts"
import { NumberingCodeId, UsedNumberingCodeId } from "./numbering-code-types.ts"

/** The device's current assignment. */
export const numberingCode = {
  id: NumberingCodeId,
  deviceId: DeviceId,
  codeIndex: NumberingCodeIndexSchema,
} as const

/** One permanent reservation per code, independent of its current holder. */
export const usedNumberingCode = {
  id: UsedNumberingCodeId,
  codeIndex: NumberingCodeIndexSchema,
} as const

export const numberingCodeIndexes = ((create) => [
  create("usedNumberingCode_codeIndex")
    .on("usedNumberingCode")
    .column("codeIndex"),
  create("numberingCode_codeIndex").on("numberingCode").column("codeIndex"),
]) satisfies IndexesConfig
