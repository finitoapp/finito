/**
 * The geometry of a grid of equal bricks laid out by hand, so one of them
 * can be dragged to another's place (`use-grid-drag.ts`): where a brick
 * stands, where a dragged one lands, and the order that makes.
 */

import { GRID_GAP } from "./item-grid-rows.ts"

export interface GridPoint {
  readonly x: number
  readonly y: number
}

export interface BrickGrid {
  readonly columns: number
  readonly brickWidth: number
  readonly brickHeight: number
}

/** The grid of `columns` bricks that fills `width`. */
export const brickGrid = ({
  width,
  columns,
  aspectRatio,
}: {
  readonly width: number
  readonly columns: number
  /** A brick's width over its height. */
  readonly aspectRatio: number
}): BrickGrid => {
  const brickWidth = (width - GRID_GAP * (columns - 1)) / columns
  return { columns, brickWidth, brickHeight: brickWidth / aspectRatio }
}

/** The top left corner of the brick at `index`. */
export const slotPosition = (
  { columns, brickWidth, brickHeight }: BrickGrid,
  index: number
): GridPoint => ({
  x: (index % columns) * (brickWidth + GRID_GAP),
  y: Math.floor(index / columns) * (brickHeight + GRID_GAP),
})

/** The height `count` bricks take. */
export const gridHeight = (grid: BrickGrid, count: number): number =>
  count === 0 ? 0 : slotPosition(grid, count - 1).y + grid.brickHeight

const clamp = (value: number, max: number): number =>
  Math.min(max, Math.max(0, value))

/**
 * The index a brick lands on with its top left corner at `corner`: the slot
 * nearest to it, the last of `count` bricks past the end.
 */
export const landingIndex = (
  { columns, brickWidth, brickHeight }: BrickGrid,
  corner: GridPoint,
  count: number
): number => {
  const column = clamp(
    Math.round(corner.x / (brickWidth + GRID_GAP)),
    columns - 1
  )
  const row = Math.max(0, Math.round(corner.y / (brickHeight + GRID_GAP)))
  return clamp(row * columns + column, count - 1)
}

/** `order` with `id` at `index`, the others closing up behind it. */
export const movedOrder = <Id>(
  order: ReadonlyArray<Id>,
  id: Id,
  index: number
): ReadonlyArray<Id> => {
  const others = order.filter((other) => other !== id)
  return [...others.slice(0, index), id, ...others.slice(index)]
}

/**
 * The ids stored now, in the `wanted` order: one gone meanwhile leaves it,
 * one added meanwhile, from another device, goes to its end.
 */
export const followOrder = <Id>(
  wanted: ReadonlyArray<Id>,
  stored: ReadonlyArray<Id>
): ReadonlyArray<Id> => [
  ...wanted.filter((id) => stored.includes(id)),
  ...stored.filter((id) => !wanted.includes(id)),
]
