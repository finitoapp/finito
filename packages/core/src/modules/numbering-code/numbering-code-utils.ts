import { createIdFromString } from "@evolu/common"

import type { DeviceId } from "../device/device-types.ts"
import type { NumberingCodeIndex } from "../shared/numbering.ts"
import type {
  NumberingCodeId,
  UsedNumberingCodeId,
} from "./numbering-code-types.ts"

/** One assignment per device in the account database (device/0001). */
export const createNumberingCodeId = (deviceId: DeviceId): NumberingCodeId =>
  createIdFromString<"NumberingCode">(`numberingCode:${deviceId}`)

export const usedNumberingCodeId = (
  codeIndex: NumberingCodeIndex
): UsedNumberingCodeId =>
  createIdFromString<"UsedNumberingCode">(`usedNumberingCode:${codeIndex}`)

/** Live assignments are ordered by code, so duplicates are adjacent. */
export const sharedCodes = (
  rows: ReadonlyArray<{ readonly codeIndex: NumberingCodeIndex }>
) => {
  const shared = new Set<NumberingCodeIndex>()
  for (const [index, row] of rows.entries()) {
    if (rows[index - 1]?.codeIndex === row.codeIndex) shared.add(row.codeIndex)
  }
  return shared
}
