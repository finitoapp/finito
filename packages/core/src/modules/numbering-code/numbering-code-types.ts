import { id } from "@evolu/common"
import { standardSchemaToZod } from "../../zod-utils.ts"

export const NumberingCodeIdRaw = id("NumberingCode")
export const NumberingCodeId = standardSchemaToZod(NumberingCodeIdRaw)
export type NumberingCodeId = typeof NumberingCodeIdRaw.Output

export const UsedNumberingCodeIdRaw = id("UsedNumberingCode")
export const UsedNumberingCodeId = standardSchemaToZod(UsedNumberingCodeIdRaw)
export type UsedNumberingCodeId = typeof UsedNumberingCodeIdRaw.Output
