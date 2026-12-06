import { createIdFromString } from "@evolu/common"
import {
  createAreaElement,
  deleteAreaElement,
  updateAreaElement,
} from "@payky/core/modules/area/area-actions"
import {
  arrangeTables,
  checkAreaPlan,
  numberTableNames,
  type PlanPlacement,
  type PlanPoint,
  type PlanRoom,
  type PlanTable,
  planIssueLevels,
  tablesInReadingOrder,
} from "@payky/core/modules/area/area-plan-utils"
import {
  areaByIdQuery,
  areaElementsQuery,
} from "@payky/core/modules/area/area-queries"
import { type AreaElementId, AreaId } from "@payky/core/modules/area/area-types"
import {
  NonEmptyString255,
  NonNegativeInteger,
  PositiveInteger,
} from "@payky/core/modules/shared/schema"
import {
  createTableAtEnd,
  updateTables,
} from "@payky/core/modules/table/table-actions"
import {
  tablesByAreaIdQuery,
  tablesQuery,
} from "@payky/core/modules/table/table-queries"
import { TableId, type TableShape } from "@payky/core/modules/table/table-types"
import { router, useLocalSearchParams } from "expo-router"
import Ellipsis from "lucide-react-native/icons/ellipsis"
import Eraser from "lucide-react-native/icons/eraser"
import LayoutGrid from "lucide-react-native/icons/layout-grid"
import ListOrdered from "lucide-react-native/icons/list-ordered"
import Plus from "lucide-react-native/icons/plus"
import Redo2 from "lucide-react-native/icons/redo-2"
import Ruler from "lucide-react-native/icons/ruler"
import Undo2 from "lucide-react-native/icons/undo-2"
import WandSparkles from "lucide-react-native/icons/wand-sparkles"
import { useRef, useState } from "react"
import { ScrollView } from "react-native"
import { Text, View, XStack, YStack } from "tamagui"
import { EmptyState } from "../../../components/empty-state.tsx"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { NotFoundCard } from "../../../components/not-found-card.tsx"
import { SafeAreaView } from "../../../components/safe-area-view.tsx"
import { Screen, screenPaddingX } from "../../../components/screen.tsx"
import { Button } from "../../../components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../../../components/ui/dialog.tsx"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../../components/ui/dropdown-menu.tsx"
import { useConfirm } from "../../../hooks/use-confirm.ts"
import { useConfirmedRun } from "../../../hooks/use-confirmed-run.ts"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../../hooks/use-evolu-query.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useToast } from "../../../hooks/use-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { hapticButtonPress } from "../../../platform/haptics.ts"
import { edge, fontSize, shape } from "../../../theme/tokens.ts"
import { useMetres } from "../tables/form-fields.tsx"
import { useDeleteTable } from "../tables/use-delete-table.ts"
import { PlanCanvas, type PlanCanvasElement } from "./plan-canvas.tsx"
import {
  alignTables,
  boxValues,
  distributeTables,
  nextTableName,
  type PlanBox,
  type PlanItem,
} from "./plan-editing.ts"
import {
  changeOnRows,
  emptyPlanHistory,
  type PlanChange,
  type PlanStep,
  planStep,
  recordPlanStep,
  redoPlanStep,
  undoPlanStep,
  withChanges,
} from "./plan-history.ts"
import {
  AddToPlan,
  IssuesDialog,
  IssuesStatus,
  issueItemIds,
  type Numbering,
  NumberingBar,
  SelectionPanel,
  TablePanel,
  type TableValues,
  ZonePanel,
  type ZoneValues,
} from "./plan-panels.tsx"

/** From this width of the screen the palette and the inspector stand beside the plan. */
const WIDE_MIN_WIDTH = 900
const PALETTE_WIDTH = 260
const INSPECTOR_WIDTH = 300
/** The phone's controls over the plan: the checks on top, Add at the bottom. */
const PHONE_INSETS = { top: 48, bottom: 64 } as const
const NO_INSETS = { top: 0, bottom: 0 } as const

/** Stands in for a table not created yet while `arrangeTables` finds it a spot. */
const newTableProbe = createIdFromString<"Table">("table-plan-new-table")

type Selection =
  | { readonly kind: "tables"; readonly ids: ReadonlyArray<TableId> }
  | { readonly kind: "element"; readonly id: AreaElementId }
  | null

const selectionOf = (item: PlanItem): Selection =>
  item.kind === "table"
    ? { kind: "tables", ids: [item.id] }
    : { kind: "element", id: item.id }

/** A table the editor adds: its shape, seats and size; its name and place come from the plan. */
interface NewTableValues {
  readonly shape: TableShape | null
  readonly seatCount: PositiveInteger | null
  readonly planW: PositiveInteger | null
  readonly planH: PositiveInteger | null
}

const isPlaced = (table: PlanTable): boolean =>
  table.planX !== null && table.planY !== null

const moveOf = (placement: PlanPlacement) => ({
  id: placement.id,
  planX: NonNegativeInteger(placement.planX),
  planY: NonNegativeInteger(placement.planY),
})

/**
 * The plan editor of one area, Finito only (catalog/0014), at
 * `/settings/tables/plan/:areaId`, `?tableId=` selecting a table on
 * opening. On a wide window it takes the window beside the rail
 * (navigation/0015), with the palette of what can be added on the left and
 * the inspector of the selection on the right; on a phone the plan takes
 * the screen, a sheet docked under it holds the selection's essentials and
 * a sheet opens what can be added. Every change is written as it is made,
 * a drag on release, the tables of one change in one batch, and undone or
 * redone through this session's history (`plan-history.ts`). The checks
 * (`checkAreaPlan`) mark the tables and zones at fault and list the
 * issues, and never stop a change.
 */
export function TablePlanPage() {
  const { areaId, tableId } = useLocalSearchParams<{
    areaId: string
    tableId?: string
  }>()
  const parsed = AreaId.safeParse(areaId)
  const preselected = TableId.safeParse(tableId)
  return parsed.success ? (
    <PlanLoader
      id={parsed.data}
      preselected={preselected.success ? preselected.data : null}
    />
  ) : (
    <PlanNotFound />
  )
}

function PlanNotFound() {
  const { t } = useTranslation()
  return (
    <Screen>
      <FadeHeader title={t("catalog.tablePlan.title")} />
      <NotFoundCard messageKey="catalog.areas.form.notFound" />
    </Screen>
  )
}

function PlanLoader({
  id,
  preselected,
}: {
  readonly id: AreaId
  readonly preselected: TableId | null
}) {
  const areaQuery = areaByIdQuery(id)
  const elementsQuery = areaElementsQuery(id)
  const areaTablesQuery = tablesByAreaIdQuery(id)
  // Every table's name too, so a new table takes one no other table has.
  usePreloadEvoluQueries([
    areaQuery,
    elementsQuery,
    areaTablesQuery,
    tablesQuery,
  ])
  const [area] = useEvoluQuery(areaQuery).data
  const elements = useEvoluQuery(elementsQuery).data
  const tables = useEvoluQuery(areaTablesQuery).data
  const allTables = useEvoluQuery(tablesQuery).data
  return area === undefined ? (
    <PlanNotFound />
  ) : (
    <PlanEditor
      area={area}
      tables={tables}
      elements={elements}
      tableNames={allTables.map((table) => table.name)}
      preselected={preselected}
    />
  )
}

function PlanEditor({
  area,
  tables: storedTables,
  elements: storedElements,
  tableNames,
  preselected,
}: {
  readonly area: PlanRoom & { readonly id: AreaId; readonly name: string }
  readonly tables: ReadonlyArray<PlanTable>
  readonly elements: ReadonlyArray<PlanCanvasElement>
  readonly tableNames: ReadonlyArray<string>
  readonly preselected: TableId | null
}) {
  const { t } = useTranslation()
  const metres = useMetres()
  const runToast = useRunToast()
  const confirm = useConfirm()
  const confirmedRun = useConfirmedRun()
  const deleteTable = useDeleteTable()
  const toast = useToast()
  const [width, setWidth] = useState(0)
  const wide = width >= WIDE_MIN_WIDTH
  const [selection, setSelection] = useState<Selection>(() =>
    preselected !== null &&
    storedTables.some((table) => table.id === preselected)
      ? { kind: "tables", ids: [preselected] }
      : null
  )
  // Picking several tables, from a long press until the selection is empty.
  const [multi, setMulti] = useState(false)
  const [numbering, setNumbering] = useState<Numbering | null>(null)
  const [history, setHistory] = useState(emptyPlanHistory)
  const [sheet, setSheet] = useState<"add" | "issues" | null>(null)
  // The changes being written, each until Evolu has it (`apply`); the plan,
  // the panels and the next edit's undo read the rows as they will leave them.
  const [inFlight, setInFlight] = useState<
    ReadonlyArray<{ readonly seq: number; readonly change: PlanChange }>
  >([])
  const writeCount = useRef(0)
  // A double tap on a preset adds one table, not two in one cell.
  const adding = useRef(false)
  const tables = withChanges(
    storedTables,
    inFlight.map((write) => write.change.tables)
  )
  const elements = withChanges(
    storedElements,
    inFlight.map((write) => write.change.elements)
  )

  const placed = tables.filter(isPlaced)
  const unplaced = tables.filter((table) => !isPlaced(table))
  const selectedTables =
    selection?.kind === "tables"
      ? tables.filter((table) => selection.ids.includes(table.id))
      : []
  const selectedElement =
    selection?.kind === "element"
      ? elements.find((element) => element.id === selection.id)
      : undefined
  const [onlyTable] = selectedTables.length === 1 ? selectedTables : []
  const issues = checkAreaPlan({ room: area, tables, elements })
  const issueLevels = new Map<string, "error" | "warning">()
  for (const issue of issues) {
    for (const id of issueItemIds(issue)) {
      if (issueLevels.get(id) !== "error")
        issueLevels.set(id, planIssueLevels[issue.type])
    }
  }
  const handlesFor: PlanItem | null =
    numbering !== null || multi
      ? null
      : onlyTable !== undefined && isPlaced(onlyTable)
        ? { kind: "table", id: onlyTable.id }
        : selectedElement === undefined
          ? null
          : { kind: "element", id: selectedElement.id }
  const labels =
    numbering === null
      ? null
      : new Map(numberTableNames(numbering).map((row) => [row.id, row.name]))

  const apply = async (change: PlanChange): Promise<boolean> => {
    writeCount.current += 1
    const seq = writeCount.current
    setInFlight((current) => [...current, { seq, change }])
    const written = await runToast(async (run) => {
      if (change.tables.length > 0) await run.ok(updateTables(change.tables))
      for (const element of change.elements)
        await run.ok(updateAreaElement(element))
    })
    setInFlight((current) => current.filter((write) => write.seq !== seq))
    return written
  }
  // Writes a change, as `planStep` completes it, and remembers how to undo
  // it; `true` once written.
  const write = async (change: PlanChange): Promise<boolean> => {
    if (change.tables.length === 0 && change.elements.length === 0) return true
    const step = planStep(change, { tables, elements })
    const written = await apply(step.redo)
    if (written) setHistory((current) => recordPlanStep(current, step))
    return written
  }
  const record = (step: PlanStep) =>
    setHistory((current) => recordPlanStep(current, step))
  // The history moves before the write, so a second tap meanwhile takes the
  // next step rather than this one again; rows gone from the area since are
  // left alone (`changeOnRows`).
  const travel = (next: ReturnType<typeof undoPlanStep>) => {
    if (next === null) return
    setHistory(next.history)
    void apply(changeOnRows(next.change, { tables, elements }))
  }
  const oneAtATime = async (add: () => Promise<void>) => {
    if (adding.current) return
    adding.current = true
    try {
      await add()
    } finally {
      adding.current = false
    }
  }
  const writeTables = (updates: PlanChange["tables"]) =>
    write({ tables: updates, elements: [] })
  const writeTable = (id: TableId) => (values: TableValues) =>
    writeTables([{ id, ...values }])
  const writeZone = (id: AreaElementId) => (values: ZoneValues) =>
    write({ tables: [], elements: [{ id, ...values }] })

  const select = (next: Selection) => {
    setSelection(next)
    if (next === null) setMulti(false)
  }

  /** Places tables at the first free spots, each clear of the rest. */
  const placeTables = async (ids: ReadonlyArray<TableId>) => {
    const { placements, unplaced: left } = arrangeTables({
      room: area,
      tables: tables.filter((table) => ids.includes(table.id)),
      placedTables: placed,
      elements,
    })
    if (left.length > 0) toast.error(t("catalog.tablePlan.noRoom"))
    await writeTables(placements.map(moveOf))
  }

  const createPlacedTable = async (values: NewTableValues) => {
    const name = nextTableName(t("catalog.tablePlan.namePrefix"), tableNames)
    const [spot] = arrangeTables({
      room: area,
      tables: [
        { id: newTableProbe, name, planX: null, planY: null, ...values },
      ],
      placedTables: placed,
      elements,
    }).placements
    const created: { id: TableId | null } = { id: null }
    const written = await runToast(async (run) => {
      created.id = await run.ok(
        createTableAtEnd({
          ...values,
          name: NonEmptyString255(name),
          areaId: area.id,
          planX: spot === undefined ? null : NonNegativeInteger(spot.planX),
          planY: spot === undefined ? null : NonNegativeInteger(spot.planY),
        })
      )
    })
    const id = created.id
    if (!written || id === null) return
    if (spot === undefined) toast.error(t("catalog.tablePlan.noRoom"))
    // Undoing a new table takes it off the plan; it stays in the area.
    else
      record({
        undo: { tables: [{ id, planX: null, planY: null }], elements: [] },
        redo: { tables: [moveOf({ ...spot, id })], elements: [] },
      })
    select({ kind: "tables", ids: [id] })
    setSheet(null)
  }
  /** A new table of this area at the first free spot, named after the last. */
  const addTable = (values: NewTableValues) =>
    oneAtATime(() => createPlacedTable(values))

  const createZone = async () => {
    const w = Math.min(4, area.planWidth)
    const h = Math.min(2, area.planHeight)
    const [spot] = arrangeTables({
      room: area,
      tables: [
        {
          id: newTableProbe,
          name: "",
          shape: "rect",
          seatCount: null,
          planX: null,
          planY: null,
          planW: w,
          planH: h,
        },
      ],
      placedTables: placed,
      elements,
    }).placements
    const created: { id: AreaElementId | null } = { id: null }
    const written = await runToast(async (run) => {
      created.id = await run.ok(
        createAreaElement({
          areaId: area.id,
          kind: "zone",
          label: null,
          planX: NonNegativeInteger(
            spot?.planX ?? Math.floor((area.planWidth - w) / 2)
          ),
          planY: NonNegativeInteger(
            spot?.planY ?? Math.floor((area.planHeight - h) / 2)
          ),
          planW: PositiveInteger(w),
          planH: PositiveInteger(h),
        })
      )
    })
    if (written && created.id !== null)
      select({ kind: "element", id: created.id })
    setSheet(null)
  }
  /** A 2 × 1 m zone at the first spot free of tables, else the room's middle. */
  const addZone = () => oneAtATime(createZone)

  const removeTable = async (table: PlanTable) => {
    if (await deleteTable(table)) select(null)
  }

  const removeZone = async (id: AreaElementId) => {
    const deleted = await confirmedRun(
      {
        title: t("catalog.tablePlan.zone.delete.confirm.title"),
        description: t("catalog.tablePlan.zone.delete.confirm.description"),
        confirmLabel: t("catalog.tablePlan.zone.delete"),
        cancelLabel: t("catalog.tables.delete.confirm.cancel"),
        variant: "destructive",
      },
      deleteAreaElement(id)
    )
    if (deleted) select(null)
  }

  const clearPlan = async () => {
    const confirmed = await confirm({
      title: t("catalog.tablePlan.clear.confirm.title"),
      description: t("catalog.tablePlan.clear.confirm.description"),
      confirmLabel: t("catalog.tablePlan.clear"),
      cancelLabel: t("catalog.tables.delete.confirm.cancel"),
      variant: "destructive",
    })
    if (!confirmed) return
    select(null)
    await writeTables(
      placed.map((table) => ({ id: table.id, planX: null, planY: null }))
    )
  }

  const arrange = () => void placeTables(unplaced.map((table) => table.id))

  const toggled = (
    ids: ReadonlyArray<TableId>,
    id: TableId
  ): ReadonlyArray<TableId> =>
    ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]

  const onTap = (item: PlanItem | null) => {
    if (numbering !== null) {
      if (item?.kind === "table")
        setNumbering({ ...numbering, ids: toggled(numbering.ids, item.id) })
      return
    }
    if (item === null) return select(null)
    if (!multi) return select(selectionOf(item))
    if (item.kind !== "table") return
    const ids = toggled(
      selection?.kind === "tables" ? selection.ids : [],
      item.id
    )
    select(ids.length === 0 ? null : { kind: "tables", ids })
  }

  const onLongPress = (item: PlanItem) => {
    if (numbering !== null) return
    hapticButtonPress()
    if (item.kind === "element") return select(selectionOf(item))
    const current = selection?.kind === "tables" ? selection.ids : []
    // The hold that starts picking several adds its table, a selected one
    // too; once picking, a hold toggles a table as a tap does.
    const ids = multi
      ? toggled(current, item.id)
      : current.includes(item.id)
        ? current
        : [...current, item.id]
    setMulti(true)
    select(ids.length === 0 ? null : { kind: "tables", ids })
  }

  const onMove = (item: PlanItem, to: PlanPoint) =>
    item.kind === "table"
      ? writeTables([
          {
            id: item.id,
            planX: NonNegativeInteger(to.x),
            planY: NonNegativeInteger(to.y),
          },
        ])
      : write({
          tables: [],
          elements: [
            {
              id: item.id,
              planX: NonNegativeInteger(to.x),
              planY: NonNegativeInteger(to.y),
            },
          ],
        })

  const onResize = (item: PlanItem, box: PlanBox) =>
    item.kind === "table"
      ? writeTables([{ id: item.id, ...boxValues(box) }])
      : write({ tables: [], elements: [{ id: item.id, ...boxValues(box) }] })

  const onDropOff = async (id: TableId) => {
    select(null)
    await writeTables([{ id, planX: null, planY: null }])
  }

  const tablePanel = (table: PlanTable, compact: boolean) => (
    <TablePanel
      table={table}
      room={area}
      compact={compact}
      onWrite={writeTable(table.id)}
      onPlace={() => void placeTables([table.id])}
      onDuplicate={() =>
        void addTable({
          shape: table.shape,
          seatCount:
            table.seatCount === null ? null : PositiveInteger(table.seatCount),
          planW: table.planW === null ? null : PositiveInteger(table.planW),
          planH: table.planH === null ? null : PositiveInteger(table.planH),
        })
      }
      onDelete={() => void removeTable(table)}
      onOpenForm={() =>
        router.push({
          pathname: "/settings/tables/[tableId]",
          params: { tableId: table.id },
        })
      }
    />
  )

  const selectionPanel = (compact: boolean) =>
    selectedTables.length > 1 || (multi && selectedTables.length > 0) ? (
      <SelectionPanel
        count={selectedTables.length}
        seats={selectedTables.reduce(
          (sum, table) => sum + (table.seatCount ?? 0),
          0
        )}
        onAlign={(alignment) =>
          void writeTables(alignTables(selectedTables, alignment))
        }
        onDistribute={(axis) =>
          void writeTables(distributeTables(selectedTables, axis))
        }
        onUnplace={() => {
          const ids = selectedTables.map((table) => table.id)
          select(null)
          void writeTables(ids.map((id) => ({ id, planX: null, planY: null })))
        }}
        onClear={() => select(null)}
      />
    ) : onlyTable !== undefined ? (
      tablePanel(onlyTable, compact)
    ) : selectedElement !== undefined ? (
      <ZonePanel
        element={selectedElement}
        room={area}
        onWrite={writeZone(selectedElement.id)}
        onDelete={() => void removeZone(selectedElement.id)}
      />
    ) : null

  // The phone's sheet docked under the plan; `null` with nothing selected.
  const phonePanel = wide ? null : selectionPanel(true)

  const emptyPlan =
    placed.length === 0 && numbering === null ? (
      <View
        position="absolute"
        t={0}
        l={0}
        r={0}
        b={0}
        items="center"
        justify="center"
        p={16}
        pointerEvents="box-none"
      >
        <View
          maxW={360}
          px={16}
          rounded={shape.card}
          bg="card"
          {...edge("block")}
        >
          <EmptyState
            icon={LayoutGrid}
            title={t("catalog.tablePlan.empty.title")}
            description={t(
              unplaced.length > 0
                ? wide
                  ? "catalog.tablePlan.empty.description.wide"
                  : "catalog.tablePlan.empty.description"
                : "catalog.tablePlan.empty.noTables"
            )}
            action={
              unplaced.length > 0 ? (
                <Button
                  iconStart={WandSparkles}
                  label={t("catalog.tablePlan.arrange")}
                  onPress={arrange}
                />
              ) : undefined
            }
          />
        </View>
      </View>
    ) : null

  const canvas = (
    <PlanCanvas
      room={area}
      tables={tables}
      elements={elements}
      selected={
        new Set<string>(
          selection === null
            ? []
            : selection.kind === "tables"
              ? selection.ids
              : [selection.id]
        )
      }
      handlesFor={handlesFor}
      issueLevels={issueLevels}
      labels={labels}
      editable={numbering === null}
      rulers={wide}
      dropZone={!wide}
      insets={wide ? NO_INSETS : PHONE_INSETS}
      onTap={onTap}
      onLongPress={onLongPress}
      onDragStart={(item) => {
        if (!multi) select(selectionOf(item))
      }}
      onMove={onMove}
      onResize={onResize}
      onDropOff={onDropOff}
      overlay={
        wide ? (
          emptyPlan
        ) : (
          <>
            {emptyPlan}
            <View position="absolute" t={8} l={8}>
              <IssuesStatus
                issues={issues}
                onPress={() => setSheet("issues")}
              />
            </View>
            {numbering !== null ? null : phonePanel === null ? (
              <XStack
                position="absolute"
                b={12}
                l={12}
                r={12}
                gap={8}
                justify="flex-end"
              >
                {unplaced.length === 0 ? null : (
                  <Button
                    variant="secondary"
                    label={t("catalog.tablePlan.unplacedTables", {
                      count: unplaced.length,
                    })}
                    onPress={() => setSheet("add")}
                  />
                )}
                <Button
                  iconStart={Plus}
                  label={t("catalog.tablePlan.add")}
                  onPress={() => setSheet("add")}
                />
              </XStack>
            ) : (
              <View
                position="absolute"
                l={0}
                r={0}
                b={0}
                p={16}
                bg="popover"
                borderTopLeftRadius={shape.sheet}
                borderTopRightRadius={shape.sheet}
                {...edge("block")}
                borderBottomWidth={0}
              >
                {phonePanel}
              </View>
            )}
          </>
        )
      }
    />
  )

  const numberingBar =
    numbering === null ? null : (
      <NumberingBar
        numbering={numbering}
        total={placed.length}
        onChange={setNumbering}
        onLeftToRight={() =>
          setNumbering({ ...numbering, ids: tablesInReadingOrder(placed) })
        }
        onCancel={() => setNumbering(null)}
        onApply={() => {
          void writeTables(numberTableNames(numbering))
          setNumbering(null)
        }}
      />
    )

  const placedSeats = placed.reduce(
    (sum, table) => sum + (table.seatCount ?? 0),
    0
  )

  return (
    <View
      flex={1}
      bg="background"
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      <SafeAreaView style={{ flex: 1 }}>
        <View px={screenPaddingX}>
          <FadeHeader
            title={area.name}
            subtitle={t("catalog.tablePlan.title")}
            endAddon={
              <XStack items="center">
                <Button
                  variant="ghost"
                  size="icon"
                  iconStart={Undo2}
                  aria-label={t("catalog.tablePlan.undo")}
                  disabled={history.past.length === 0}
                  onPress={() => travel(undoPlanStep(history))}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  iconStart={Redo2}
                  aria-label={t("catalog.tablePlan.redo")}
                  disabled={history.future.length === 0}
                  onPress={() => travel(redoPlanStep(history))}
                />
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="icon"
                        iconStart={Ellipsis}
                        aria-label={t("catalog.tablePlan.more")}
                      />
                    }
                  />
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      icon={WandSparkles}
                      description={t("catalog.tablePlan.arrange.description")}
                      disabled={unplaced.length === 0}
                      onPress={arrange}
                    >
                      {t("catalog.tablePlan.arrange")}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      icon={ListOrdered}
                      description={t("catalog.tablePlan.numbering.description")}
                      disabled={placed.length === 0}
                      onPress={() => {
                        select(null)
                        setNumbering({
                          prefix: `${t("catalog.tablePlan.namePrefix")} `,
                          start: 1,
                          ids: [],
                        })
                      }}
                    >
                      {t("catalog.tablePlan.numbering")}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      icon={Ruler}
                      description={t("catalog.tablePlan.size", {
                        w: metres(area.planWidth),
                        h: metres(area.planHeight),
                      })}
                      onPress={() =>
                        router.push({
                          pathname: "/settings/tables/areas/[areaId]",
                          params: { areaId: area.id },
                        })
                      }
                    >
                      {t("catalog.tablePlan.roomSize")}
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      icon={Eraser}
                      variant="destructive"
                      disabled={placed.length === 0}
                      onPress={() => void clearPlan()}
                    >
                      {t("catalog.tablePlan.clear")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </XStack>
            }
          />
        </View>
        {wide ? (
          <XStack flex={1} gap={12} px={screenPaddingX} pb={12}>
            <ScrollView
              style={{ width: PALETTE_WIDTH, flexGrow: 0 }}
              contentContainerStyle={{ paddingVertical: 8 }}
            >
              <AddToPlan
                unplaced={unplaced}
                onAddTable={(tableShape, seats) =>
                  void addTable({
                    shape: tableShape,
                    seatCount: PositiveInteger(seats),
                    planW: null,
                    planH: null,
                  })
                }
                onAddZone={() => void addZone()}
                onPlace={(id) => {
                  select({ kind: "tables", ids: [id] })
                  void placeTables([id])
                }}
              />
            </ScrollView>
            <YStack flex={1} minW={0} gap={8}>
              {numberingBar}
              <View
                flex={1}
                rounded={shape.card}
                overflow="hidden"
                {...edge("block")}
              >
                {canvas}
              </View>
              <XStack items="center" gap={12}>
                <Text
                  flex={1}
                  minW={0}
                  fontSize={fontSize.xs}
                  lineHeight={fontSize.xs}
                  color="muted-foreground"
                  numberOfLines={1}
                >
                  {t("catalog.tablePlan.summary", {
                    placed: placed.length,
                    total: tables.length,
                    seats: placedSeats,
                  })}
                </Text>
                <IssuesStatus
                  issues={issues}
                  onPress={() => setSheet("issues")}
                />
              </XStack>
            </YStack>
            <ScrollView
              style={{ width: INSPECTOR_WIDTH, flexGrow: 0 }}
              contentContainerStyle={{ paddingVertical: 8 }}
            >
              {selectionPanel(false) ?? (
                <Text
                  fontSize={fontSize.sm}
                  lineHeight={fontSize.sm}
                  color="muted-foreground"
                >
                  {t(
                    numbering === null
                      ? "catalog.tablePlan.inspector.empty"
                      : "catalog.tablePlan.numbering.hint"
                  )}
                </Text>
              )}
            </ScrollView>
          </XStack>
        ) : (
          <YStack flex={1}>
            {numberingBar === null ? null : (
              <View px={screenPaddingX} pb={8}>
                {numberingBar}
              </View>
            )}
            {canvas}
          </YStack>
        )}
      </SafeAreaView>
      <Dialog
        open={sheet === "add"}
        onOpenChange={(open) => setSheet(open ? "add" : null)}
      >
        <DialogContent closeLabel={t("dialog.close")}>
          <DialogHeader>
            <DialogTitle>{t("catalog.tablePlan.add")}</DialogTitle>
          </DialogHeader>
          <AddToPlan
            unplaced={unplaced}
            onAddTable={(tableShape, seats) =>
              void addTable({
                shape: tableShape,
                seatCount: PositiveInteger(seats),
                planW: null,
                planH: null,
              })
            }
            onAddZone={() => void addZone()}
            onPlace={(id) => {
              setSheet(null)
              select({ kind: "tables", ids: [id] })
              void placeTables([id])
            }}
          />
        </DialogContent>
      </Dialog>
      <IssuesDialog
        open={sheet === "issues"}
        issues={issues}
        tables={tables}
        elements={elements}
        onShow={(id) => {
          setSheet(null)
          select({ kind: "tables", ids: [id] })
        }}
        onClose={() => setSheet(null)}
      />
    </View>
  )
}
