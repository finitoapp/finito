import type {
  PlanRoom,
  PlanSize,
} from "@payky/core/modules/area/area-plan-utils"

/*
 * How home fits an area's plan into its box and zooms it (navigation/0018),
 * pure, so the maths is tested apart from the scroll views that pan it.
 */

/** The cells kept around the room for the chairs of a table at its wall. */
export const PLAN_MARGIN = 1

/** Home's zoom steps; 1 fits the room into the box. */
export const SALES_PLAN_ZOOMS = [1, 1.5, 2, 3] as const

/** Pixels to a plan cell that fit the room and its margin into `view`; 0 before it is measured. */
export const fitCell = (view: PlanSize, room: PlanRoom): number =>
  view.w <= 0 || view.h <= 0
    ? 0
    : Math.min(
        view.w / (room.planWidth + 2 * PLAN_MARGIN),
        view.h / (room.planHeight + 2 * PLAN_MARGIN)
      )

/**
 * The scroll offset along one axis that keeps the point in the middle of a
 * `view` px long box where it was as the content goes from `from` to `to`
 * px long. Content shorter than the box stands centred in it and scrolls
 * nowhere.
 */
export const zoomedOffset = ({
  offset,
  view,
  from,
  to,
}: {
  readonly offset: number
  readonly view: number
  readonly from: number
  readonly to: number
}): number => {
  if (from <= 0) return 0
  const middle = offset + view / 2 - Math.max(0, (view - from) / 2)
  return Math.min(
    Math.max(0, (middle * to) / from - view / 2),
    Math.max(0, to - view)
  )
}
