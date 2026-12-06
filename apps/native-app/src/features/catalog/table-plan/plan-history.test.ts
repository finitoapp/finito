import { createIdFromString } from "@evolu/common"
import {
  NonEmptyString255,
  NonNegativeInteger,
} from "@payky/core/modules/shared/schema"
import { describe, expect, test } from "vitest"
import {
  changeOnRows,
  emptyPlanHistory,
  type PlanChange,
  planStep,
  recordPlanStep,
  redoPlanStep,
  undoPlanStep,
  withChanges,
} from "./plan-history.ts"

const t1 = createIdFromString<"Table">("t1")
const t2 = createIdFromString<"Table">("t2")
const zone = createIdFromString<"AreaElement">("zone")

const rows = {
  tables: [
    { id: t1, name: "Stůl 1", planX: 2, planY: 3 },
    { id: t2, name: "Stůl 2", planX: null, planY: null },
  ],
  elements: [{ id: zone, label: null, planX: 0 }],
}

const move: PlanChange = {
  tables: [
    { id: t1, planX: NonNegativeInteger(5), planY: NonNegativeInteger(6) },
    { id: t2, planX: NonNegativeInteger(0), planY: NonNegativeInteger(0) },
  ],
  elements: [{ id: zone, label: NonEmptyString255("Výčep") }],
}

describe("plan history", () => {
  test("undoes an edit by writing back the fields it changed as they were", () => {
    const step = planStep(move, rows)
    expect(step.redo).toEqual(move)
    expect(step.undo).toEqual({
      tables: [
        { id: t1, planX: 2, planY: 3 },
        { id: t2, planX: null, planY: null },
      ],
      elements: [{ id: zone, label: null }],
    })
  })

  test("writes a new shape with its default size, and undoes it to the size it had", () => {
    const sized = [{ id: t1, shape: "rect", planW: 6, planH: 2 }]
    const step = planStep(
      { tables: [{ id: t1, shape: "round" }], elements: [] },
      { tables: sized, elements: [] }
    )
    expect(step.redo.tables).toEqual([
      { id: t1, shape: "round", planW: null, planH: null },
    ])
    expect(step.undo.tables).toEqual([
      { id: t1, shape: "rect", planW: 6, planH: 2 },
    ])
  })

  test("leaves out a row deleted meanwhile", () => {
    expect(planStep(move, { tables: [], elements: [] }).undo).toEqual({
      tables: [],
      elements: [],
    })
  })

  test("undoes the last step, redoes it, and drops what was undone on a new step", () => {
    const first = planStep(move, rows)
    const second = planStep(
      { tables: [{ id: t1, name: NonEmptyString255("T1") }], elements: [] },
      rows
    )
    const history = recordPlanStep(
      recordPlanStep(emptyPlanHistory, first),
      second
    )

    const undone = undoPlanStep(history)
    expect(undone?.change).toBe(second.undo)
    expect(undone?.history).toEqual({ past: [first], future: [second] })

    const redone = redoPlanStep(undone?.history ?? emptyPlanHistory)
    expect(redone?.change).toBe(second.redo)
    expect(redone?.history).toEqual({ past: [first, second], future: [] })

    expect(
      recordPlanStep(undone?.history ?? emptyPlanHistory, second).future
    ).toEqual([])
    expect(undoPlanStep(emptyPlanHistory)).toBeNull()
    expect(redoPlanStep(history)).toBeNull()
  })

  test("keeps the last 50 steps", () => {
    const step = planStep(move, rows)
    const history = Array.from({ length: 60 }).reduce(
      (current: typeof emptyPlanHistory) => recordPlanStep(current, step),
      emptyPlanHistory
    )
    expect(history.past).toHaveLength(50)
  })

  test("reads the rows as the changes still being written leave them, the last over the first", () => {
    const seatsUp = (seatCount: number) => [{ id: t1, seatCount }]
    const shown = withChanges(
      [
        { id: t1, seatCount: 2, planX: 2 },
        { id: t2, seatCount: 4, planX: null },
      ],
      [seatsUp(3), seatsUp(4)]
    )
    expect(shown).toEqual([
      { id: t1, seatCount: 4, planX: 2 },
      { id: t2, seatCount: 4, planX: null },
    ])
    // So the next edit's undo restores what the last one wrote.
    expect(
      planStep(
        { tables: [{ id: t1, planX: NonNegativeInteger(9) }], elements: [] },
        { tables: withChanges(rows.tables, [move.tables]), elements: [] }
      ).undo.tables
    ).toEqual([{ id: t1, planX: 5 }])
    const stored = [{ id: t1 }]
    expect(withChanges(stored, [])).toBe(stored)
  })

  test("undoes or redoes nothing to a table that left the area, or a row deleted since", () => {
    expect(
      changeOnRows(move, {
        tables: [{ id: t2 }],
        elements: [],
      })
    ).toEqual({
      tables: [
        { id: t2, planX: NonNegativeInteger(0), planY: NonNegativeInteger(0) },
      ],
      elements: [],
    })
  })
})
