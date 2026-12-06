import type { UpdateValues } from "@evolu/common"
import type { AreaElement } from "@payky/core/modules/area/area"
import type { Table } from "@payky/core/modules/table/table"
import { completeTableUpdate } from "@payky/core/modules/table/table-utils"

/*
 * Undo and redo for one session of the plan editor. Every edit is written at
 * once (catalog/0014), so a step is not kept unsaved changes but two writes:
 * the fields an edit changed as they were before it, and as it set them.
 * Undo writes the first back, redo the second again. Creating and deleting
 * rows are not steps: Evolu soft-deletes a row with `isDeleted`, and a row
 * once deleted cannot be read as live again, so the editor records a new
 * table as its placing (undo takes it off the plan) and leaves deletions
 * out.
 */

/** What one edit writes: the tables in one batch (`updateTables`), each element on its own. */
export interface PlanChange {
  readonly tables: ReadonlyArray<UpdateValues<Table>>
  readonly elements: ReadonlyArray<UpdateValues<AreaElement>>
}

export interface PlanStep {
  readonly undo: PlanChange
  readonly redo: PlanChange
}

export interface PlanHistory {
  readonly past: ReadonlyArray<PlanStep>
  readonly future: ReadonlyArray<PlanStep>
}

export const emptyPlanHistory: PlanHistory = { past: [], future: [] }

/** How many steps back an editor goes, as the design says. */
const HISTORY_LIMIT = 50

interface Identified {
  readonly id: string
}

/**
 * Each update's fields as `rows` hold them now, `null` for one a row lacks;
 * an update whose row is not there (deleted meanwhile) has nothing to undo.
 */
const previousValues = <Update extends Identified>(
  rows: ReadonlyArray<Identified>,
  updates: ReadonlyArray<Update>
): ReadonlyArray<Update> => {
  const byId = new Map<string, ReadonlyMap<string, unknown>>(
    rows.map((row) => [row.id, new Map(Object.entries(row))])
  )
  return updates.flatMap((update) => {
    const row = byId.get(update.id)
    if (row === undefined) return []
    const before = Object.fromEntries(
      Object.keys(update).map((key) => [
        key,
        key === "id" ? update.id : (row.get(key) ?? null),
      ])
    )
    // The same keys as `update`, each holding what the row holds there,
    // which its column's schema let in.
    return [before as unknown as Update]
  })
}

/**
 * The step an edit makes over the rows as they are before it is written. Its
 * redo is the change as written, each table's with what it implies (a new
 * shape drops the size, `completeTableUpdate`), so the undo restores that
 * too.
 */
export const planStep = (
  intended: PlanChange,
  rows: {
    readonly tables: ReadonlyArray<Identified>
    readonly elements: ReadonlyArray<Identified>
  }
): PlanStep => {
  const change = {
    ...intended,
    tables: intended.tables.map(completeTableUpdate),
  }
  return {
    undo: {
      tables: previousValues(rows.tables, change.tables),
      elements: previousValues(rows.elements, change.elements),
    },
    redo: change,
  }
}

/**
 * The rows as the changes still being written will leave them: each change's
 * fields over the row it names, in order. An edit made before Evolu reads the
 * last one back then steps from it (a second quick tap on Seats + adds a
 * second seat), and its undo restores what the last one wrote.
 */
export const withChanges = <Row extends Identified>(
  rows: ReadonlyArray<Row>,
  changes: ReadonlyArray<ReadonlyArray<Identified>>
): ReadonlyArray<Row> => {
  if (changes.length === 0) return rows
  const byId = Map.groupBy(changes.flat(), (update) => update.id)
  return rows.map((row) => {
    const updates = byId.get(row.id)
    if (updates === undefined) return row
    const fields = updates.flatMap((update) =>
      Object.entries(update).filter(([, value]) => value !== undefined)
    )
    // Each update's fields are the row's own columns, as their schema let in.
    return { ...row, ...Object.fromEntries(fields) } as Row
  })
}

/**
 * The change kept to the rows still there: an undo or a redo writes nothing
 * to a table that left the area meanwhile, so it never lands on another
 * area's plan at this one's coordinates, nor to a row deleted since.
 */
export const changeOnRows = (
  change: PlanChange,
  rows: {
    readonly tables: ReadonlyArray<Identified>
    readonly elements: ReadonlyArray<Identified>
  }
): PlanChange => {
  const tableIds = new Set(rows.tables.map((row) => row.id))
  const elementIds = new Set(rows.elements.map((row) => row.id))
  return {
    tables: change.tables.filter((update) => tableIds.has(update.id)),
    elements: change.elements.filter((update) => elementIds.has(update.id)),
  }
}

/** A new step ends whatever was undone before it. */
export const recordPlanStep = (
  history: PlanHistory,
  step: PlanStep
): PlanHistory => ({
  past: [...history.past, step].slice(-HISTORY_LIMIT),
  future: [],
})

/** The change that undoes the last step, and the history once it is written. */
export const undoPlanStep = (
  history: PlanHistory
): { readonly history: PlanHistory; readonly change: PlanChange } | null => {
  const step = history.past.at(-1)
  if (step === undefined) return null
  return {
    history: {
      past: history.past.slice(0, -1),
      future: [step, ...history.future],
    },
    change: step.undo,
  }
}

/** The change that redoes the last undone step, and the history once it is written. */
export const redoPlanStep = (
  history: PlanHistory
): { readonly history: PlanHistory; readonly change: PlanChange } | null => {
  const [step, ...future] = history.future
  if (step === undefined) return null
  return {
    history: { past: [...history.past, step], future },
    change: step.redo,
  }
}
