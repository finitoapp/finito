import {
  type InferTable,
  NonEmptyString255Schema,
  NonNegativeIntegerSchema,
  PositiveIntegerSchema,
} from "../shared/schema.ts"
import { AreaElementId, AreaElementKindSchema, AreaId } from "./area-types.ts"

/*
 * Unindexed, like `table`: a venue has a few areas and dozens of elements,
 * and an index would cost every write to earn a scan nobody notices.
 */

/**
 * A part of the venue its tables are grouped into (Sál, Terasa, Bar), with
 * the rectangular room of its floor plan (catalog/0013, catalog/0014).
 */
export const area = {
  id: AreaId,
  name: NonEmptyString255Schema,
  sortOrder: NonNegativeIntegerSchema,
  /** The room's width and depth in plan cells of `PLAN_CELL_CM`. */
  planWidth: PositiveIntegerSchema,
  planHeight: PositiveIntegerSchema,
} as const

/** Something drawn on an area's plan that is not a table, such as a bar counter. */
export const areaElement = {
  id: AreaElementId,
  areaId: AreaId,
  kind: AreaElementKindSchema,
  label: NonEmptyString255Schema.nullable(),
  /** Plan cells from the room's top left corner, as a table's `planX`. */
  planX: NonNegativeIntegerSchema,
  planY: NonNegativeIntegerSchema,
  planW: PositiveIntegerSchema,
  planH: PositiveIntegerSchema,
} as const

export type Area = typeof area
export type AreaRow = InferTable<typeof area>
export type AreaElement = typeof areaElement
export type AreaElementRow = InferTable<typeof areaElement>
