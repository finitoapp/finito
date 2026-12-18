import { id } from "@evolu/common"
import { standardSchemaToZod } from "../../zod-utils.ts"

export const BusinessActivityIdRaw = id("BusinessActivity")
export const BusinessActivityId = standardSchemaToZod(BusinessActivityIdRaw)
export type BusinessActivityId = typeof BusinessActivityIdRaw.Output
