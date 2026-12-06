import { id } from "@evolu/common"
import { z } from "zod"
import { standardSchemaToZod } from "../../zod-utils.ts"

export const AreaIdRaw = id("Area")
export const AreaId = standardSchemaToZod(AreaIdRaw)
export type AreaId = typeof AreaIdRaw.Output

export const AreaElementIdRaw = id("AreaElement")
export const AreaElementId = standardSchemaToZod(AreaElementIdRaw)
export type AreaElementId = typeof AreaElementIdRaw.Output

/**
 * What an element of a floor plan is. A `zone` is a labelled rectangle such
 * as a bar counter or the kitchen. Doors, windows and columns are to join
 * it as kinds of their own.
 */
export const AreaElementKindSchema = z.enum(["zone"])
export type AreaElementKind = z.output<typeof AreaElementKindSchema>
