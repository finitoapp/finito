import {
  type PlanElement,
  type PlanPoint,
  type PlanRoom,
  type PlanTable,
  snapToRoom,
  tableSize,
} from "@payky/core/modules/area/area-plan-utils"
import type { AreaElementId } from "@payky/core/modules/area/area-types"
import {
  NonNegativeInteger,
  PositiveInteger,
} from "@payky/core/modules/shared/schema"
import type { TableId } from "@payky/core/modules/table/table-types"

/*
 * The plan editor's own geometry over `area-plan-utils.ts`, in plan cells
 * from the room's top left corner like it: what a tap hits, how a corner
 * handle resizes, how the selected tables align and spread, and the name a
 * new table takes.
 */

/** A table's or an element's box on the plan, in cells. */
export interface PlanBox {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}

/** What a tap or a drag on the plan is about. */
export type PlanItem =
  | { readonly kind: "table"; readonly id: TableId }
  | { readonly kind: "element"; readonly id: AreaElementId }

/** A placed table's box, `null` for one not placed. */
export const tableBox = (table: PlanTable): PlanBox | null =>
  table.planX === null || table.planY === null
    ? null
    : { x: table.planX, y: table.planY, ...tableSize(table) }

/** A box as the columns of a table or an element store it. */
export const boxValues = (box: PlanBox) => ({
  planX: NonNegativeInteger(box.x),
  planY: NonNegativeInteger(box.y),
  planW: PositiveInteger(box.w),
  planH: PositiveInteger(box.h),
})

export const elementBox = (element: PlanElement): PlanBox => ({
  x: element.planX,
  y: element.planY,
  w: element.planW,
  h: element.planH,
})

const contains = (box: PlanBox, { x, y }: PlanPoint): boolean =>
  x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h

/**
 * The topmost item under `point`: a table before an element, as tables are
 * drawn over elements, and the later of two of a kind, drawn over the
 * earlier. A round table is hit anywhere in its box, which is easier to tap.
 */
export const itemAt = (
  point: PlanPoint,
  tables: ReadonlyArray<PlanTable>,
  elements: ReadonlyArray<PlanElement>
): PlanItem | null => {
  const table = tables.findLast((candidate) => {
    const box = tableBox(candidate)
    return box !== null && contains(box, point)
  })
  if (table !== undefined) return { kind: "table", id: table.id }
  const element = elements.findLast((candidate) =>
    contains(elementBox(candidate), point)
  )
  return element === undefined ? null : { kind: "element", id: element.id }
}

export type PlanCorner = "topLeft" | "topRight" | "bottomLeft" | "bottomRight"

const cornerSigns = {
  topLeft: { x: -1, y: -1 },
  topRight: { x: 1, y: -1 },
  bottomLeft: { x: -1, y: 1 },
  bottomRight: { x: 1, y: 1 },
} as const satisfies Record<PlanCorner, PlanPoint>

/**
 * A box resized by dragging `corner` by `delta` cells, the opposite corner
 * held: whole cells, at least one a side, and grown no further than the
 * room's walls, though a box already past them is never cut to them.
 * `square` keeps width and depth equal (a square or round table), at the
 * mean of what the drag asks of each.
 */
export const resizeBox = ({
  box,
  corner,
  delta,
  square,
  room,
}: {
  readonly box: PlanBox
  readonly corner: PlanCorner
  readonly delta: PlanPoint
  readonly square: boolean
  readonly room: PlanRoom
}): PlanBox => {
  const sign = cornerSigns[corner]
  // The most each side may grow: up to the wall the dragged corner faces, or
  // as it is when it already reaches past that wall.
  const maxW = Math.max(
    box.w,
    sign.x < 0 ? box.x + box.w : room.planWidth - box.x
  )
  const maxH = Math.max(
    box.h,
    sign.y < 0 ? box.y + box.h : room.planHeight - box.y
  )
  const wanted = {
    w: box.w + sign.x * delta.x,
    h: box.h + sign.y * delta.y,
  }
  const side = (raw: number, max: number) =>
    Math.min(Math.max(1, Math.round(raw)), Math.max(1, max))
  const squareSide = side((wanted.w + wanted.h) / 2, Math.min(maxW, maxH))
  const size = square
    ? { w: squareSide, h: squareSide }
    : { w: side(wanted.w, maxW), h: side(wanted.h, maxH) }
  return {
    x: sign.x < 0 ? box.x + box.w - size.w : box.x,
    y: sign.y < 0 ? box.y + box.h - size.h : box.y,
    ...size,
  }
}

/**
 * A box one cell wider or deeper (`by`), as dragging its bottom right corner
 * makes it (`resizeBox`), so the inspector's steppers stop where a drag
 * does; a square one grows or shrinks on both sides.
 */
export const steppedBox = ({
  box,
  side,
  by,
  square,
  room,
}: {
  readonly box: PlanBox
  readonly side: "w" | "h"
  readonly by: -1 | 1
  readonly square: boolean
  readonly room: PlanRoom
}): PlanBox =>
  resizeBox({
    box,
    corner: "bottomRight",
    delta: square
      ? { x: by, y: by }
      : side === "w"
        ? { x: by, y: 0 }
        : { x: 0, y: by },
    square,
    room,
  })

/**
 * A placed table turned by 90°, width and depth swapped: about its centre
 * (rounded towards its old corner, so turning back undoes it), except that
 * an edge standing on a wall stays on that wall, then kept inside the room
 * as far as it fits (`snapToRoom`). Turning twice brings a table back where
 * it was, unless a wall pushed it on the way.
 */
export const turnBox = (box: PlanBox, room: PlanRoom): PlanBox => {
  const turned = { w: box.h, h: box.w }
  const along = (start: number, length: number, to: number, wall: number) =>
    start <= 0
      ? 0
      : start + length >= wall
        ? wall - to
        : start + Math.trunc((length - to) / 2)
  const at = snapToRoom(
    {
      x: along(box.x, box.w, turned.w, room.planWidth),
      y: along(box.y, box.h, turned.h, room.planHeight),
    },
    turned,
    room
  )
  return { ...at, ...turned }
}

export type PlanAlignment =
  | "left"
  | "centre"
  | "right"
  | "top"
  | "middle"
  | "bottom"

interface PlacedBox extends PlanBox {
  readonly id: TableId
}

const placedBoxes = (
  tables: ReadonlyArray<PlanTable>
): ReadonlyArray<PlacedBox> =>
  tables.flatMap((table) => {
    const box = tableBox(table)
    return box === null ? [] : [{ id: table.id, ...box }]
  })

/** A placed table's new place, as `updateTables` writes it. */
export interface PlanMove {
  readonly id: TableId
  readonly planX: NonNegativeInteger
  readonly planY: NonNegativeInteger
}

/** The moves of the boxes whose place changed, the rest left out. */
const movesOf = (
  boxes: ReadonlyArray<PlacedBox>,
  place: (box: PlacedBox) => PlanPoint
): ReadonlyArray<PlanMove> =>
  boxes.flatMap((box) => {
    const { x, y } = place(box)
    return x === box.x && y === box.y
      ? []
      : [
          {
            id: box.id,
            planX: NonNegativeInteger(Math.max(0, x)),
            planY: NonNegativeInteger(Math.max(0, y)),
          },
        ]
  })

/**
 * Lines the placed tables up on the edge or the centre line of the box
 * around them all: left, centre and right across, top, middle and bottom
 * down. A centre that falls between cells rounds to the grid.
 */
export const alignTables = (
  tables: ReadonlyArray<PlanTable>,
  alignment: PlanAlignment
): ReadonlyArray<PlanMove> => {
  const boxes = placedBoxes(tables)
  if (boxes.length < 2) return []
  const left = Math.min(...boxes.map((box) => box.x))
  const right = Math.max(...boxes.map((box) => box.x + box.w))
  const top = Math.min(...boxes.map((box) => box.y))
  const bottom = Math.max(...boxes.map((box) => box.y + box.h))
  const place = {
    left: (box: PlacedBox) => ({ x: left, y: box.y }),
    centre: (box: PlacedBox) => ({
      x: Math.round((left + right - box.w) / 2),
      y: box.y,
    }),
    right: (box: PlacedBox) => ({ x: right - box.w, y: box.y }),
    top: (box: PlacedBox) => ({ x: box.x, y: top }),
    middle: (box: PlacedBox) => ({
      x: box.x,
      y: Math.round((top + bottom - box.h) / 2),
    }),
    bottom: (box: PlacedBox) => ({ x: box.x, y: bottom - box.h }),
  } satisfies Record<PlanAlignment, (box: PlacedBox) => PlanPoint>
  return movesOf(boxes, place[alignment])
}

/**
 * Spreads the placed tables evenly between the first and the last along an
 * axis, which stay: the same gap between each two neighbours, rounded to
 * the grid. Fewer than three tables have nothing to spread.
 */
export const distributeTables = (
  tables: ReadonlyArray<PlanTable>,
  axis: "horizontal" | "vertical"
): ReadonlyArray<PlanMove> => {
  const along = axis === "horizontal" ? "x" : "y"
  const length = axis === "horizontal" ? "w" : "h"
  const boxes = placedBoxes(tables).toSorted(
    (a, b) => a[along] - b[along] || a.id.localeCompare(b.id)
  )
  const first = boxes[0]
  const last = boxes.at(-1)
  if (boxes.length < 3 || first === undefined || last === undefined) return []
  const span = last[along] + last[length] - first[along]
  const occupied = boxes.reduce((sum, box) => sum + box[length], 0)
  const gap = (span - occupied) / (boxes.length - 1)
  const starts = boxes.map(
    (_, index) =>
      first[along] +
      boxes.slice(0, index).reduce((sum, box) => sum + box[length], 0) +
      index * gap
  )
  const startOf = new Map(
    boxes.map((box, index) => [box.id, Math.round(starts[index] ?? box[along])])
  )
  return movesOf(boxes, (box) => {
    const start = startOf.get(box.id) ?? box[along]
    return axis === "horizontal"
      ? { x: start, y: box.y }
      : { x: box.x, y: start }
  })
}

/**
 * The name a new table takes: `prefix` and one more than the highest number
 * any table already carries after it (`Stůl 11` after `Stůl 10`), so it is
 * free across the venue, whose tables staff pick by name.
 */
export const nextTableName = (
  prefix: string,
  names: ReadonlyArray<string>
): string => {
  const wanted = prefix.trim().toLocaleLowerCase()
  const numbers = names.flatMap((name) => {
    const match = /^(.*?)\s*(\d+)$/u.exec(name.trim())
    return match?.[1]?.toLocaleLowerCase() === wanted ? [Number(match[2])] : []
  })
  return `${prefix.trim()} ${Math.max(0, ...numbers) + 1}`
}
