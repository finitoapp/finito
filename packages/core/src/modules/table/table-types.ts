import { id } from "@evolu/common"
import { z } from "zod"
import { standardSchemaToZod } from "../../zod-utils.ts"

export const TableIdRaw = id("Table")
export const TableId = standardSchemaToZod(TableIdRaw)
export type TableId = typeof TableIdRaw.Output

/** How a table is drawn on its area's plan; a `null` shape is `square`. */
export const TableShapeSchema = z.enum(["square", "round", "rect"])
export type TableShape = z.output<typeof TableShapeSchema>
