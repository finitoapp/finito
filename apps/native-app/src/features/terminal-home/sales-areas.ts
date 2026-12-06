import {
  type PlanRoom,
  type PlanTable,
  tableSize,
} from "@payky/core/modules/area/area-plan-utils"
import { type AreaId, AreaIdRaw } from "@payky/core/modules/area/area-types"
import { z } from "zod"
import { type TableSection, tableSections } from "../shared/table-sections.ts"

/**
 * Which part of the venue home shows: everything, the bills on no table, or
 * one area. The area's id is checked, not transformed as `AreaId` is, so the
 * device's choice can be written back (`viewStateAtom` encodes it).
 */
export const AreaFilterSchema = z.union([
  z.enum(["all", "noTable"]),
  z.custom<AreaId>((value) => AreaIdRaw.is(value)),
])
export type AreaFilter = z.output<typeof AreaFilterSchema>

/**
 * How home's Sales mode splits the venue (navigation/0016): every area that
 * has tables, in its order, then the tables in none (or in one another
 * device deleted). Chips show while at least one such area does; the
 * filter a device keeps falls back to everything once its chip is gone, or
 * when there are no chips at all. `sections` are the ones the filter shows:
 * none for the bills on no table.
 */
export const salesAreas = <
  Area extends { readonly id: AreaId },
  Table extends { readonly name: string; readonly areaId: AreaId | null },
>({
  areas,
  tables,
  stored,
}: {
  readonly areas: ReadonlyArray<Area>
  readonly tables: ReadonlyArray<Table>
  readonly stored: AreaFilter
}): {
  readonly sections: ReadonlyArray<TableSection<Area, Table>>
  /** The areas a chip each. */
  readonly areaSections: ReadonlyArray<TableSection<Area, Table>>
  readonly filter: AreaFilter
  readonly showChips: boolean
} => {
  // An area without tables has nothing to sell from: no chip, no section.
  const all = tableSections({ areas, tables, search: "" }).filter(
    (section) => section.tables.length > 0
  )
  const areaSections = all.filter((section) => section.area !== null)
  const showChips = areaSections.length > 0
  const filter: AreaFilter =
    showChips &&
    (stored === "all" ||
      stored === "noTable" ||
      areaSections.some((section) => section.area?.id === stored))
      ? stored
      : "all"
  return {
    sections:
      filter === "noTable"
        ? []
        : all.filter(
            (section) => filter === "all" || section.area?.id === filter
          ),
    areaSections,
    filter,
    showChips,
  }
}

/** Whether home shows an area's tables as a grid or as its plan (navigation/0018). */
export const TablesViewSchema = z.enum(["grid", "plan"])
export type TablesView = z.output<typeof TablesViewSchema>

type Placeable = Pick<
  PlanTable,
  "shape" | "seatCount" | "planX" | "planY" | "planW" | "planH"
>

/**
 * Whether a table stands on `room`, its area's plan (catalog/0014): placed,
 * its box within the walls. One placed past the walls of a room made smaller
 * since (the plan's checks never block a save) stands off it, listed with
 * the unplaced tables so it still sells (navigation/0018).
 */
export const standsOnPlan =
  (room: PlanRoom) =>
  <Table extends Placeable>(
    table: Table
  ): table is Table & { readonly planX: number; readonly planY: number } => {
    if (table.planX === null || table.planY === null) return false
    const { w, h } = tableSize(table)
    return (
      table.planX + w <= room.planWidth && table.planY + h <= room.planHeight
    )
  }

/**
 * The area whose plan may stand in for its grid (navigation/0018): the one
 * area a chip shows, while at least one of its tables stands on the plan.
 * Everything and No table offer none, nor does an area none of whose tables
 * does.
 */
export const planSection = <Area extends PlanRoom, Table extends Placeable>({
  filter,
  sections,
}: {
  readonly filter: AreaFilter
  readonly sections: ReadonlyArray<TableSection<Area, Table>>
}):
  | { readonly area: Area; readonly tables: ReadonlyArray<Table> }
  | undefined => {
  if (filter === "all" || filter === "noTable") return undefined
  const [section] = sections
  if (section === undefined || section.area === null) return undefined
  return section.tables.some(standsOnPlan(section.area))
    ? { area: section.area, tables: section.tables }
    : undefined
}
