import { AreaId } from "../area/area-types.ts"
import { DeviceId } from "../device/device-types.ts"
import {
  type InferTable,
  NonEmptyString255Schema,
  NonNegativeIntegerSchema,
  PositiveIntegerSchema,
} from "../shared/schema.ts"
import { TableId, TableShapeSchema } from "./table-types.ts"

export const table = {
  id: TableId,
  deviceId: DeviceId.nullable(),
  name: NonEmptyString255Schema,
  /**
   * How many people the table seats, or null when the merchant has not said
   * (catalog/0008): a count nobody knows is not shown at all.
   */
  seatCount: PositiveIntegerSchema.nullable(),
  // Not read or written by any feature yet — reserved for a future QR code
  // sticker on the physical table that resolves straight to it.
  code: NonEmptyString255Schema,
  sortOrder: NonNegativeIntegerSchema,
  /**
   * The area the table belongs to, or null for one in none (catalog/0013).
   * Read only through `area-plan-utils.ts`, the area screens and Finito's
   * home, which groups its tables by area (navigation/0016).
   */
  areaId: AreaId.nullable(),
  /** Null is `square` (catalog/0014). */
  shape: TableShapeSchema.nullable(),
  /**
   * Its place on its area's plan in plan cells of `PLAN_CELL_CM` from the
   * room's top left corner; null on either is a table not placed, which
   * still sells from the grid (catalog/0014).
   */
  planX: NonNegativeIntegerSchema.nullable(),
  planY: NonNegativeIntegerSchema.nullable(),
  /**
   * Its width and depth in plan cells, null for the default of its shape and
   * seat count (`defaultTableSize`). Turning a table swaps the two.
   */
  planW: PositiveIntegerSchema.nullable(),
  planH: PositiveIntegerSchema.nullable(),
} as const

export type Table = typeof table
export type TableRow = InferTable<typeof table>
