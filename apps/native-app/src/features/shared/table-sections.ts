import type { AreaId } from "@payky/core/modules/area/area-types"
import type { TableId } from "@payky/core/modules/table/table-types"
import { foldDiacritics } from "@payky/core/utils/sql-text-search"

/** One area of Settings › Tables and areas and its tables, or the tables in none. */
export interface TableSection<Area, Table> {
  /** `null` for the tables in no area, or in one deleted on another device. */
  readonly area: Area | null
  readonly tables: ReadonlyArray<Table>
}

/**
 * The sections of Settings › Tables and areas (catalog/0013): every area in
 * its order, empty ones included, for a table is added to its area's
 * section, each with its tables in their order; then the tables in no area
 * (or in one another device deleted), shown while it has any or while there
 * are no areas, when it is the whole list. A search keeps the tables whose
 * name holds it, case and diacritics aside, and only the sections left with
 * any. Home's Sales mode groups its tiles the same way (`salesAreas`).
 */
export const tableSections = <
  Area extends { readonly id: AreaId },
  Table extends { readonly name: string; readonly areaId: AreaId | null },
>({
  areas,
  tables,
  search,
}: {
  readonly areas: ReadonlyArray<Area>
  readonly tables: ReadonlyArray<Table>
  readonly search: string
}): ReadonlyArray<TableSection<Area, Table>> => {
  const term = foldDiacritics(search.trim())
  const shown =
    term === ""
      ? tables
      : tables.filter((table) => foldDiacritics(table.name).includes(term))
  const known = new Set(areas.map((area) => area.id))
  const none = shown.filter(
    (table) => table.areaId === null || !known.has(table.areaId)
  )
  const all: ReadonlyArray<TableSection<Area, Table>> = [
    ...areas.map((area) => ({
      area,
      tables: shown.filter((table) => table.areaId === area.id),
    })),
    ...(none.length > 0 || areas.length === 0
      ? [{ area: null, tables: none }]
      : []),
  ]
  return term === "" ? all : all.filter((section) => section.tables.length > 0)
}

/**
 * The order `ids` with `id` and its neighbour `other` swapped, the rest
 * where they were: a move up or down, written whole by `reorderAreas` or
 * `reorderTables`. A table moved within its area swaps places with its
 * neighbour there in the order of every table, which the sales grid shows.
 */
export const swapped = <Id extends AreaId | TableId>(
  ids: ReadonlyArray<Id>,
  id: Id,
  other: Id
): ReadonlyArray<Id> =>
  ids.map((each) => (each === id ? other : each === other ? id : each))
