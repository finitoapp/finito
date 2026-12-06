import { NonEmptyString255 } from "../shared/schema.ts"
import type { TableId, TableShape } from "../table/table-types.ts"
import type { AreaElementId } from "./area-types.ts"

/*
 * The floor plan's geometry (catalog/0014). Every length and position is in
 * plan cells, measured from the room's top left corner, x to the right and
 * y down; stored values are whole cells, and only the chairs and the checks'
 * distances come out in fractions. The inputs take the rows' own field
 * names, so a row of `areaByIdQuery`, `areaElementsQuery` or
 * `tablesByAreaIdQuery` passes as it is.
 */

/** One plan cell is a square this many centimetres a side. */
export const PLAN_CELL_CM = 50

/** Two tables closer than this are a narrow passage (catalog/0014). */
const NARROW_PASSAGE_CM = 60

/** How far a chair's centre stands out from its table's edge, in cells. */
const CHAIR_OFFSET = 0.5

/** The space `arrangeTables` keeps clear around a table for its chairs, in cells. */
const ARRANGE_MARGIN = 1

/** Below this, a float difference is rounding, not a gap or an overlap. */
const EPSILON = 1e-9

export interface PlanSize {
  readonly w: number
  readonly h: number
}

export interface PlanPoint {
  readonly x: number
  readonly y: number
}

/** The room of an area's plan; an area row is one. */
export interface PlanRoom {
  readonly planWidth: number
  readonly planHeight: number
}

/** What the plan reads of a table; a row of `tablesByAreaIdQuery` is one. */
export interface PlanTable {
  readonly id: TableId
  readonly name: string
  readonly shape: TableShape | null
  readonly seatCount: number | null
  /** Null on either is a table not placed. */
  readonly planX: number | null
  readonly planY: number | null
  /** Null for the default of its shape and seat count. */
  readonly planW: number | null
  readonly planH: number | null
}

/** What the plan reads of an element; a row of `areaElementsQuery` is one. */
export interface PlanElement {
  readonly id: AreaElementId
  readonly planX: number
  readonly planY: number
  readonly planW: number
  readonly planH: number
}

/**
 * A table's size before anyone sets one, from its shape and seat count: a
 * square table 2 × 2 for up to two seats, else 3 × 3; a round one 2, 3, 4
 * and from seven seats 5 across; a rect one 2 deep and 4 long for up to
 * four seats, 2 longer for each two more. A table without a seat count
 * sizes as one for four.
 */
export const defaultTableSize = (
  shape: TableShape | null,
  seatCount: number | null
): PlanSize => {
  const seats = seatCount ?? 4
  switch (shape ?? "square") {
    case "square":
      return seats <= 2 ? { w: 2, h: 2 } : { w: 3, h: 3 }
    case "round": {
      const diameter = seats <= 2 ? 2 : seats <= 4 ? 3 : seats <= 6 ? 4 : 5
      return { w: diameter, h: diameter }
    }
    case "rect":
      return { w: Math.max(4, 2 * Math.ceil(seats / 2)), h: 2 }
  }
}

/** The size a table is drawn at: its own, or the default for whichever side has none. */
export const tableSize = (
  table: Pick<PlanTable, "shape" | "seatCount" | "planW" | "planH">
): PlanSize => {
  const fallback = defaultTableSize(table.shape, table.seatCount)
  return { w: table.planW ?? fallback.w, h: table.planH ?? fallback.h }
}

/** A table turned by 90°: width and depth swapped. There is no angle to store. */
export const turnedTableSize = (
  table: Pick<PlanTable, "shape" | "seatCount" | "planW" | "planH">
): PlanSize => {
  const { w, h } = tableSize(table)
  return { w: h, h: w }
}

/**
 * The centres of a table's chairs, in cells from the top left corner of its
 * box (so fractions), each half a cell out from its edge. Round: evenly
 * around, clockwise from the top. Square: in turn top, bottom, left, right.
 * Rect: the long sides first, split as evenly as possible, and from six
 * seats one chair at each end. A table without a seat count has none.
 */
export const chairPositions = (
  shape: TableShape | null,
  { w, h }: PlanSize,
  seatCount: number | null
): ReadonlyArray<PlanPoint> => {
  const seats = seatCount ?? 0
  if (shape === "round") {
    const radius = Math.min(w, h) / 2 + CHAIR_OFFSET
    return Array.from({ length: seats }, (_, index) => {
      const angle = (index / seats) * 2 * Math.PI - Math.PI / 2
      return {
        x: w / 2 + radius * Math.cos(angle),
        y: h / 2 + radius * Math.sin(angle),
      }
    })
  }

  const counts = sideCounts(shape === "rect", w >= h, seats)
  const along = (count: number) =>
    Array.from({ length: count }, (_, index) => (index + 1) / (count + 1))
  return [
    ...along(counts.top).map((f) => ({ x: f * w, y: -CHAIR_OFFSET })),
    ...along(counts.bottom).map((f) => ({ x: f * w, y: h + CHAIR_OFFSET })),
    ...along(counts.left).map((f) => ({ x: -CHAIR_OFFSET, y: f * h })),
    ...along(counts.right).map((f) => ({ x: w + CHAIR_OFFSET, y: f * h })),
  ]
}

const sideCounts = (
  rect: boolean,
  wide: boolean,
  seats: number
): {
  readonly top: number
  readonly bottom: number
  readonly left: number
  readonly right: number
} => {
  if (!rect) {
    // Seat i goes to side i % 4, so side k gets ceil((seats - k) / 4).
    const on = (side: number) => Math.floor((seats + 3 - side) / 4)
    return { top: on(0), bottom: on(1), left: on(2), right: on(3) }
  }
  const ends = seats >= 6 ? 1 : 0
  const sides = seats - 2 * ends
  const first = Math.ceil(sides / 2)
  const second = Math.floor(sides / 2)
  return wide
    ? { top: first, bottom: second, left: ends, right: ends }
    : { top: ends, bottom: ends, left: first, right: second }
}

/**
 * A shape on the plan as a box grown by a radius: a rect or square table and
 * an element are their box with radius 0, a round table its centre with
 * the radius of the circle its box holds. Distances between any two then
 * come from their boxes alone.
 */
interface Outline {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
  readonly radius: number
}

const outlineAt = (table: PlanTable, { x, y }: PlanPoint): Outline => {
  const { w, h } = tableSize(table)
  return table.shape === "round"
    ? { x: x + w / 2, y: y + h / 2, w: 0, h: 0, radius: Math.min(w, h) / 2 }
    : { x, y, w, h, radius: 0 }
}

const tableOutline = (table: PlanTable): Outline | null =>
  table.planX === null || table.planY === null
    ? null
    : outlineAt(table, { x: table.planX, y: table.planY })

const elementOutline = (element: PlanElement): Outline => ({
  x: element.planX,
  y: element.planY,
  w: element.planW,
  h: element.planH,
  radius: 0,
})

const grown = (outline: Outline, by: number): Outline => ({
  ...outline,
  radius: outline.radius + by,
})

/** The gap between two boxes on each axis, 0 where they meet or cross. */
const axisGaps = (a: Outline, b: Outline): PlanPoint => ({
  x: Math.max(0, b.x - (a.x + a.w), a.x - (b.x + b.w)),
  y: Math.max(0, b.y - (a.y + a.h), a.y - (b.y + b.h)),
})

/** The shortest distance between two outlines, 0 when they touch or overlap. */
const distanceBetween = (a: Outline, b: Outline): number => {
  const gaps = axisGaps(a, b)
  return Math.max(0, Math.hypot(gaps.x, gaps.y) - a.radius - b.radius)
}

/** Whether two outlines share more than an edge or a point. */
const overlap = (a: Outline, b: Outline): boolean => {
  const gaps = axisGaps(a, b)
  if (Math.hypot(gaps.x, gaps.y) + EPSILON < a.radius + b.radius) return true
  const crossX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)
  const crossY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)
  return crossX > EPSILON && crossY > EPSILON
}

/** How far an outline reaches past the room's walls, 0 inside it. */
const overflowOf = (outline: Outline, room: PlanRoom): number =>
  Math.max(
    0,
    outline.radius - outline.x,
    outline.radius - outline.y,
    outline.x + outline.w + outline.radius - room.planWidth,
    outline.y + outline.h + outline.radius - room.planHeight
  )

/**
 * Something wrong with a plan. Issues are shown, never block saving
 * (catalog/0014). Distances are in centimetres, rounded.
 */
export type PlanIssue =
  | {
      readonly type: "tablesOverlap"
      readonly tableIds: readonly [TableId, TableId]
    }
  | {
      readonly type: "tableOverlapsElement"
      readonly tableId: TableId
      readonly elementId: AreaElementId
    }
  | {
      readonly type: "tableOutsideRoom"
      readonly tableId: TableId
      readonly overflowCm: number
    }
  | {
      readonly type: "duplicateTableName"
      readonly tableIds: ReadonlyArray<TableId>
      /** As the first of them spells it, trimmed. */
      readonly name: string
    }
  | {
      readonly type: "narrowPassage"
      readonly tableIds: readonly [TableId, TableId]
      readonly gapCm: number
    }

export const planIssueLevels = {
  tablesOverlap: "error",
  tableOverlapsElement: "error",
  tableOutsideRoom: "error",
  duplicateTableName: "error",
  narrowPassage: "warning",
} as const satisfies Record<PlanIssue["type"], "error" | "warning">

/**
 * Checks an area's plan: placed tables that overlap each other or an
 * element (a round table as its circle), reach past the walls, or stand
 * closer than 60 cm to another without touching it (touching tables are
 * joined on purpose), and tables of the area, placed or not, that share a
 * name, case and surrounding spaces aside.
 */
export const checkAreaPlan = ({
  room,
  tables,
  elements,
}: {
  readonly room: PlanRoom
  readonly tables: ReadonlyArray<PlanTable>
  readonly elements: ReadonlyArray<PlanElement>
}): ReadonlyArray<PlanIssue> => {
  const placed = tables.flatMap((table) => {
    const outline = tableOutline(table)
    return outline === null ? [] : [{ id: table.id, outline }]
  })
  const issues: PlanIssue[] = []

  placed.forEach((a, index) => {
    const overflow = overflowOf(a.outline, room)
    if (overflow > EPSILON) {
      issues.push({
        type: "tableOutsideRoom",
        tableId: a.id,
        overflowCm: Math.round(overflow * PLAN_CELL_CM),
      })
    }
    for (const element of elements) {
      if (overlap(a.outline, elementOutline(element))) {
        issues.push({
          type: "tableOverlapsElement",
          tableId: a.id,
          elementId: element.id,
        })
      }
    }
    for (const b of placed.slice(index + 1)) {
      if (overlap(a.outline, b.outline)) {
        issues.push({ type: "tablesOverlap", tableIds: [a.id, b.id] })
        continue
      }
      const gapCm = distanceBetween(a.outline, b.outline) * PLAN_CELL_CM
      if (gapCm > EPSILON && gapCm < NARROW_PASSAGE_CM) {
        issues.push({
          type: "narrowPassage",
          tableIds: [a.id, b.id],
          gapCm: Math.round(gapCm),
        })
      }
    }
  })

  const byName = Map.groupBy(tables, (table) =>
    table.name.trim().toLocaleLowerCase()
  )
  for (const same of byName.values()) {
    const [first] = same
    if (first === undefined || same.length < 2) continue
    issues.push({
      type: "duplicateTableName",
      tableIds: same.map((table) => table.id),
      name: first.name.trim(),
    })
  }
  return issues
}

export interface PlanPlacement {
  readonly id: TableId
  readonly planX: number
  readonly planY: number
}

/**
 * Places `tables` in the order given into the room's first free spot, row by
 * row from the top left: each with a cell kept clear around it for its
 * chairs, inside the walls and clear of `placedTables` (and their chairs)
 * and `elements`. A table also in `placedTables` moves and leaves its old
 * spot free. Returns where each went and the ids that did not fit.
 */
export const arrangeTables = ({
  room,
  tables,
  placedTables,
  elements,
}: {
  readonly room: PlanRoom
  readonly tables: ReadonlyArray<PlanTable>
  readonly placedTables: ReadonlyArray<PlanTable>
  readonly elements: ReadonlyArray<PlanElement>
}): {
  readonly placements: ReadonlyArray<PlanPlacement>
  readonly unplaced: ReadonlyArray<TableId>
} => {
  const moving = new Set(tables.map((table) => table.id))
  const taken: Outline[] = [
    ...placedTables.flatMap((table) => {
      const outline = moving.has(table.id) ? null : tableOutline(table)
      return outline === null ? [] : [grown(outline, ARRANGE_MARGIN)]
    }),
    ...elements.map(elementOutline),
  ]
  const placements: PlanPlacement[] = []
  const unplaced: TableId[] = []

  // ponytail: tries every cell for every table, O(cells × tables²); fine for
  // dozens of tables in a room of a few hundred cells.
  for (const table of tables) {
    const spot = firstFreeSpot(table, room, taken)
    if (spot === null) {
      unplaced.push(table.id)
      continue
    }
    placements.push({ id: table.id, planX: spot.x, planY: spot.y })
    taken.push(spot.outline)
  }
  return { placements, unplaced }
}

const firstFreeSpot = (
  table: PlanTable,
  room: PlanRoom,
  taken: ReadonlyArray<Outline>
): (PlanPoint & { readonly outline: Outline }) | null => {
  for (let y = 0; y < room.planHeight; y++) {
    for (let x = 0; x < room.planWidth; x++) {
      const cleared = grown(outlineAt(table, { x, y }), ARRANGE_MARGIN)
      if (overflowOf(cleared, room) > EPSILON) continue
      if (taken.some((other) => overlap(cleared, other))) continue
      return { x, y, outline: cleared }
    }
  }
  return null
}

/**
 * The names numbering gives tables in the order they were tapped: the prefix
 * (empty for numbers alone) followed by `start`, `start + 1`, …
 * (catalog/0015). The result writes as it is with `updateTables`. The
 * prefix is the user's, so its field keeps it short enough for a name.
 */
export const numberTableNames = ({
  ids,
  prefix,
  start,
}: {
  readonly ids: ReadonlyArray<TableId>
  readonly prefix: string
  readonly start: number
}): ReadonlyArray<{ readonly id: TableId; readonly name: NonEmptyString255 }> =>
  ids.map((id, index) => ({
    id,
    name: NonEmptyString255(`${prefix}${start + index}`),
  }))

/**
 * The placed tables as a page is read, for numbering them automatically:
 * rows from the top, each left to right. A table whose centre lies within
 * the depth of a row's topmost table belongs to that row.
 */
export const tablesInReadingOrder = (
  tables: ReadonlyArray<PlanTable>
): ReadonlyArray<TableId> => {
  const boxes = tables
    .flatMap((table) => {
      if (table.planX === null || table.planY === null) return []
      const { w, h } = tableSize(table)
      return [
        {
          id: table.id,
          bottom: table.planY + h,
          centreX: table.planX + w / 2,
          centreY: table.planY + h / 2,
        },
      ]
    })
    .toSorted((a, b) => a.centreY - b.centreY || a.centreX - b.centreX)

  const rows: Array<typeof boxes> = []
  for (const box of boxes) {
    const row = rows.at(-1)
    const anchor = row?.[0]
    if (
      row !== undefined &&
      anchor !== undefined &&
      box.centreY < anchor.bottom
    ) {
      row.push(box)
    } else {
      rows.push([box])
    }
  }
  return rows.flatMap((row) =>
    row.toSorted((a, b) => a.centreX - b.centreX).map((box) => box.id)
  )
}

/**
 * A dragged table's or element's top left corner from raw cells: rounded to
 * the grid and kept inside the room, as far as something of `size` fits.
 */
export const snapToRoom = (
  raw: PlanPoint,
  size: PlanSize,
  room: PlanRoom
): PlanPoint => ({
  x: clamp(Math.round(raw.x), 0, Math.max(0, room.planWidth - size.w)),
  y: clamp(Math.round(raw.y), 0, Math.max(0, room.planHeight - size.h)),
})

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max)
