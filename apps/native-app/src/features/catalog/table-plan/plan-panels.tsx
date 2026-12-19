import type { UpdateValues } from "@evolu/common"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import {
  optionalTextCodec,
  requiredTextCodec,
} from "@payky/app-shared/inline-edit-codecs"
import type { AreaElement } from "@payky/core/modules/area/area"
import {
  type PlanIssue,
  type PlanRoom,
  type PlanTable,
  planIssueLevels,
  tableSize,
  turnedTableSize,
} from "@payky/core/modules/area/area-plan-utils"
import {
  NonEmptyString255,
  PositiveInteger,
} from "@payky/core/modules/shared/schema"
import type { Table } from "@payky/core/modules/table/table"
import {
  type TableId,
  type TableShape,
  TableShapeSchema,
} from "@payky/core/modules/table/table-types"
import type { LucideIcon } from "lucide-react-native"
import AlignHorizontalDistributeCenter from "lucide-react-native/icons/align-horizontal-distribute-center"
import AlignHorizontalJustifyCenter from "lucide-react-native/icons/align-horizontal-justify-center"
import AlignHorizontalJustifyEnd from "lucide-react-native/icons/align-horizontal-justify-end"
import AlignHorizontalJustifyStart from "lucide-react-native/icons/align-horizontal-justify-start"
import AlignVerticalDistributeCenter from "lucide-react-native/icons/align-vertical-distribute-center"
import AlignVerticalJustifyCenter from "lucide-react-native/icons/align-vertical-justify-center"
import AlignVerticalJustifyEnd from "lucide-react-native/icons/align-vertical-justify-end"
import AlignVerticalJustifyStart from "lucide-react-native/icons/align-vertical-justify-start"
import CircleCheck from "lucide-react-native/icons/circle-check"
import Copy from "lucide-react-native/icons/copy"
import ExternalLink from "lucide-react-native/icons/external-link"
import Minus from "lucide-react-native/icons/minus"
import Plus from "lucide-react-native/icons/plus"
import RotateCw from "lucide-react-native/icons/rotate-cw"
import SquareDashed from "lucide-react-native/icons/square-dashed"
import Trash from "lucide-react-native/icons/trash"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import X from "lucide-react-native/icons/x"
import type { ReactNode } from "react"
import { Text, View, XStack, YStack } from "tamagui"
import { InlineEditField } from "../../../components/inline-edit-field.tsx"
import { Button } from "../../../components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../../components/ui/dialog.tsx"
import { Icon } from "../../../components/ui/icon.tsx"
import { Input } from "../../../components/ui/input.tsx"
import { Separator } from "../../../components/ui/separator.tsx"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "../../../components/ui/toggle-group.tsx"
import { useTranslation } from "../../../hooks/use-translation.ts"
import {
  control,
  edge,
  fontSize,
  fontWeight,
  shape,
} from "../../../theme/tokens.ts"
import { tableShapeNames, useMetres } from "../tables/form-fields.tsx"
import { tableShapeIcons } from "../tables/plan-drawing.tsx"
import type { PlanCanvasElement } from "./plan-canvas.tsx"
import {
  boxValues,
  elementBox,
  type PlanAlignment,
  steppedBox,
  tableBox,
  turnBox,
} from "./plan-editing.ts"

/** The fields of a table a panel writes, its id given by the screen. */
export type TableValues = Omit<UpdateValues<Table>, "id">
export type ZoneValues = Omit<UpdateValues<AreaElement>, "id">

/** The tables the palette adds with a tap, as the design lists them. */
export const tablePresets: ReadonlyArray<{
  readonly shape: TableShape
  readonly seats: number
}> = [
  { shape: "square", seats: 2 },
  { shape: "square", seats: 4 },
  { shape: "round", seats: 2 },
  { shape: "round", seats: 4 },
  { shape: "round", seats: 6 },
  { shape: "rect", seats: 4 },
  { shape: "rect", seats: 6 },
  { shape: "rect", seats: 8 },
]

const presetNames = {
  square: "catalog.tablePlan.preset.square",
  round: "catalog.tablePlan.preset.round",
  rect: "catalog.tablePlan.preset.rect",
} as const satisfies Record<TableShape, TranslationKey>

/** The most seats the stepper goes to; the table's form takes more. */
const MAX_SEATS = 30

function PanelLabel({ children }: { readonly children: string }) {
  return (
    <Text
      fontSize={fontSize.xs}
      lineHeight={fontSize.xs}
      fontWeight={fontWeight.semibold}
      color="muted-foreground"
    >
      {children}
    </Text>
  )
}

/** A value between a − and a + button, as the split dialog's quantity. */
function PanelStepper({
  label,
  value,
  decreaseLabel,
  increaseLabel,
  canDecrease,
  canIncrease,
  onChange,
}: {
  readonly label: string
  readonly value: string
  readonly decreaseLabel: string
  readonly increaseLabel: string
  readonly canDecrease: boolean
  readonly canIncrease: boolean
  readonly onChange: (by: -1 | 1) => void
}) {
  return (
    <YStack gap={6} flex={1} minW={0}>
      <PanelLabel>{label}</PanelLabel>
      <XStack items="center" gap={4}>
        <Button
          variant="secondary"
          size="icon-sm"
          iconStart={Minus}
          aria-label={decreaseLabel}
          disabled={!canDecrease}
          onPress={() => onChange(-1)}
        />
        <Text
          flex={1}
          text="center"
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          fontWeight={fontWeight.semibold}
          numberOfLines={1}
        >
          {value}
        </Text>
        <Button
          variant="secondary"
          size="icon-sm"
          iconStart={Plus}
          aria-label={increaseLabel}
          disabled={!canIncrease}
          onPress={() => onChange(1)}
        />
      </XStack>
    </YStack>
  )
}

/** A panel's heading and the line under it. */
function PanelHeading({
  title,
  summary,
  action,
}: {
  readonly title: string
  readonly summary: string
  readonly action?: ReactNode
}) {
  return (
    <XStack items="center" gap={8}>
      <YStack flex={1} minW={0} gap={4}>
        <Text
          fontSize={fontSize.lg}
          lineHeight={fontSize.lg}
          fontWeight={fontWeight.semibold}
          numberOfLines={1}
          role="heading"
        >
          {title}
        </Text>
        <Text
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          color="muted-foreground"
          numberOfLines={2}
        >
          {summary}
        </Text>
      </YStack>
      {action}
    </XStack>
  )
}

/**
 * The selected table: on a wide window the whole inspector (name, seats,
 * shape, width and depth by half metres, turning, where it stands,
 * duplicate, off the plan, delete), on a phone the essentials in the sheet
 * docked under the plan, the table's own form a tap away. Every change saves
 * itself, through `onWrite`.
 */
export function TablePanel({
  table,
  room,
  compact,
  onWrite,
  onPlace,
  onDuplicate,
  onDelete,
  onOpenForm,
}: {
  readonly table: PlanTable
  readonly room: PlanRoom
  readonly compact: boolean
  readonly onWrite: (values: TableValues) => Promise<boolean>
  readonly onPlace: () => void
  readonly onDuplicate: () => void
  readonly onDelete: () => void
  readonly onOpenForm: () => void
}) {
  const { t } = useTranslation()
  const metres = useMetres()
  const size = tableSize(table)
  const box = tableBox(table)
  const tableShape = table.shape ?? "square"
  const square = tableShape !== "rect"
  const seats = table.seatCount
  const sizeText = t("catalog.tablePlan.size", {
    w: metres(size.w),
    h: metres(size.h),
  })
  const summary = [
    t(tableShapeNames[tableShape]),
    sizeText,
    box === null
      ? t("catalog.tablePlan.unplaced")
      : t("catalog.tablePlan.position", {
          x: metres(box.x),
          y: metres(box.y),
        }),
  ].join(" · ")

  // Stepped as a corner drag resizes it; an unplaced table as if it stood in
  // the room's corner. A square or round table keeps its sides equal.
  const stepped = (side: "w" | "h", by: -1 | 1) =>
    steppedBox({ box: box ?? { x: 0, y: 0, ...size }, side, by, square, room })
  const resize = (side: "w" | "h", by: -1 | 1) => {
    const next = stepped(side, by)
    void onWrite({
      planW: PositiveInteger(next.w),
      planH: PositiveInteger(next.h),
    })
  }
  const turn = () => {
    if (box === null) {
      const turned = turnedTableSize(table)
      void onWrite({
        planW: PositiveInteger(turned.w),
        planH: PositiveInteger(turned.h),
      })
      return
    }
    void onWrite(boxValues(turnBox(box, room)))
  }

  const seatsStepper = (
    <PanelStepper
      label={t("catalog.tablePlan.seats")}
      value={seats === null ? "–" : String(seats)}
      decreaseLabel={t("catalog.tablePlan.seats.decrease")}
      increaseLabel={t("catalog.tablePlan.seats.increase")}
      canDecrease={seats !== null}
      canIncrease={seats === null || seats < MAX_SEATS}
      onChange={(by) => {
        const next = (seats ?? 0) + by
        void onWrite({ seatCount: next < 1 ? null : PositiveInteger(next) })
      }}
    />
  )
  const shapeToggle = (
    <YStack gap={6} flex={1} minW={0}>
      <PanelLabel>{t("catalog.tables.form.shape.label")}</PanelLabel>
      <ToggleGroup
        value={tableShape}
        onValueChange={(next: TableShape) => {
          // The new shape's default size comes with it (`completeTableUpdate`).
          if (next !== tableShape) void onWrite({ shape: next })
        }}
        aria-label={t("catalog.tables.form.shape.label")}
        variant="outline"
        size="sm"
        spacing={0}
      >
        {TableShapeSchema.options.map((option) => (
          <ToggleGroupItem
            key={option}
            value={option}
            aria-label={t(tableShapeNames[option])}
            flex={1}
          >
            <Icon icon={tableShapeIcons[option]} size={16} />
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </YStack>
  )
  const placeButton =
    box === null ? (
      <Button
        variant="secondary"
        size="sm"
        label={t("catalog.tablePlan.place")}
        onPress={onPlace}
      />
    ) : (
      <Button
        variant="secondary"
        size="sm"
        label={t("catalog.tablePlan.unplace")}
        onPress={() => void onWrite({ planX: null, planY: null })}
      />
    )
  const deleteButton = (
    <Button
      variant="ghost"
      size="sm"
      iconStart={Trash}
      labelColor="destructive"
      label={t("catalog.tables.delete")}
      onPress={onDelete}
    />
  )

  if (compact)
    return (
      <YStack gap={12}>
        <PanelHeading
          title={table.name}
          summary={summary}
          action={
            <Button
              variant="link"
              size="sm"
              iconEnd={ExternalLink}
              label={t("catalog.tablePlan.openForm")}
              onPress={onOpenForm}
            />
          }
        />
        <XStack gap={16}>
          {seatsStepper}
          {shapeToggle}
        </XStack>
        <XStack gap={8} flexWrap="wrap">
          {square ? null : (
            <Button
              variant="secondary"
              size="sm"
              iconStart={RotateCw}
              label={t("catalog.tablePlan.turn")}
              onPress={turn}
            />
          )}
          <Button
            variant="secondary"
            size="sm"
            iconStart={Copy}
            label={t("catalog.tablePlan.duplicate")}
            onPress={onDuplicate}
          />
          {placeButton}
          {deleteButton}
        </XStack>
      </YStack>
    )

  return (
    <YStack gap={16}>
      <PanelHeading title={table.name} summary={summary} />
      <InlineEditField
        key={`${table.id}:${table.name}`}
        label={t("catalog.tables.form.name.label")}
        placeholder={t("catalog.tables.form.name.placeholder")}
        defaultValue={table.name}
        codec={requiredTextCodec}
        errorKey="catalog.tables.form.name.invalid"
        onSave={(name) => onWrite({ name: NonEmptyString255(name) })}
      />
      <XStack gap={16}>
        {seatsStepper}
        {shapeToggle}
      </XStack>
      <XStack gap={16}>
        <PanelStepper
          label={t("catalog.tablePlan.width")}
          value={t("catalog.tablePlan.metres", { value: metres(size.w) })}
          decreaseLabel={t("catalog.tablePlan.width.decrease")}
          increaseLabel={t("catalog.tablePlan.width.increase")}
          canDecrease={stepped("w", -1).w < size.w}
          canIncrease={stepped("w", 1).w > size.w}
          onChange={(by) => resize("w", by)}
        />
        <PanelStepper
          label={t("catalog.tablePlan.depth")}
          value={t("catalog.tablePlan.metres", { value: metres(size.h) })}
          decreaseLabel={t("catalog.tablePlan.depth.decrease")}
          increaseLabel={t("catalog.tablePlan.depth.increase")}
          canDecrease={stepped("h", -1).h < size.h}
          canIncrease={stepped("h", 1).h > size.h}
          onChange={(by) => resize("h", by)}
        />
      </XStack>
      <XStack gap={8} flexWrap="wrap">
        <Button
          variant="secondary"
          size="sm"
          iconStart={RotateCw}
          label={t("catalog.tablePlan.turn")}
          disabled={square || size.w === size.h}
          onPress={turn}
        />
        <Button
          variant="secondary"
          size="sm"
          iconStart={Copy}
          label={t("catalog.tablePlan.duplicate")}
          onPress={onDuplicate}
        />
        {placeButton}
      </XStack>
      <Separator />
      <View items="flex-start">{deleteButton}</View>
    </YStack>
  )
}

/** The selected zone: its label, its size by half metres and delete. */
export function ZonePanel({
  element,
  room,
  onWrite,
  onDelete,
}: {
  readonly element: PlanCanvasElement
  readonly room: PlanRoom
  readonly onWrite: (values: ZoneValues) => Promise<boolean>
  readonly onDelete: () => void
}) {
  const { t } = useTranslation()
  const metres = useMetres()
  // Stepped as a corner drag resizes it, one side at a time.
  const stepped = (side: "w" | "h", by: -1 | 1) =>
    steppedBox({ box: elementBox(element), side, by, square: false, room })
  return (
    <YStack gap={16}>
      <PanelHeading
        title={element.label ?? t("catalog.tablePlan.zone.untitled")}
        summary={t("catalog.tablePlan.size", {
          w: metres(element.planW),
          h: metres(element.planH),
        })}
      />
      <InlineEditField
        key={`${element.id}:${element.label ?? ""}`}
        label={t("catalog.tablePlan.zone.label")}
        placeholder={t("catalog.tablePlan.zone.untitled")}
        defaultValue={element.label}
        codec={optionalTextCodec}
        errorKey="catalog.tablePlan.zone.label.invalid"
        onSave={(label) =>
          onWrite({ label: label === null ? null : NonEmptyString255(label) })
        }
      />
      <XStack gap={16}>
        <PanelStepper
          label={t("catalog.tablePlan.width")}
          value={t("catalog.tablePlan.metres", {
            value: metres(element.planW),
          })}
          decreaseLabel={t("catalog.tablePlan.width.decrease")}
          increaseLabel={t("catalog.tablePlan.width.increase")}
          canDecrease={stepped("w", -1).w < element.planW}
          canIncrease={stepped("w", 1).w > element.planW}
          onChange={(by) =>
            void onWrite({ planW: PositiveInteger(stepped("w", by).w) })
          }
        />
        <PanelStepper
          label={t("catalog.tablePlan.depth")}
          value={t("catalog.tablePlan.metres", {
            value: metres(element.planH),
          })}
          decreaseLabel={t("catalog.tablePlan.depth.decrease")}
          increaseLabel={t("catalog.tablePlan.depth.increase")}
          canDecrease={stepped("h", -1).h < element.planH}
          canIncrease={stepped("h", 1).h > element.planH}
          onChange={(by) =>
            void onWrite({ planH: PositiveInteger(stepped("h", by).h) })
          }
        />
      </XStack>
      <View items="flex-start">
        <Button
          variant="ghost"
          size="sm"
          iconStart={Trash}
          labelColor="destructive"
          label={t("catalog.tablePlan.zone.delete")}
          onPress={onDelete}
        />
      </View>
    </YStack>
  )
}

const alignments: ReadonlyArray<{
  readonly value: PlanAlignment
  readonly icon: LucideIcon
  readonly label: TranslationKey
}> = [
  {
    value: "left",
    icon: AlignHorizontalJustifyStart,
    label: "catalog.tablePlan.align.left",
  },
  {
    value: "centre",
    icon: AlignHorizontalJustifyCenter,
    label: "catalog.tablePlan.align.centre",
  },
  {
    value: "right",
    icon: AlignHorizontalJustifyEnd,
    label: "catalog.tablePlan.align.right",
  },
  {
    value: "top",
    icon: AlignVerticalJustifyStart,
    label: "catalog.tablePlan.align.top",
  },
  {
    value: "middle",
    icon: AlignVerticalJustifyCenter,
    label: "catalog.tablePlan.align.middle",
  },
  {
    value: "bottom",
    icon: AlignVerticalJustifyEnd,
    label: "catalog.tablePlan.align.bottom",
  },
]

/**
 * Several tables picked by a long press: align them, spread them evenly or
 * take them off the plan, each as one write; in the inspector on a wide
 * window, in the bar docked under the plan on a phone.
 */
export function SelectionPanel({
  count,
  seats,
  onAlign,
  onDistribute,
  onUnplace,
  onClear,
}: {
  readonly count: number
  readonly seats: number
  readonly onAlign: (alignment: PlanAlignment) => void
  readonly onDistribute: (axis: "horizontal" | "vertical") => void
  readonly onUnplace: () => void
  readonly onClear: () => void
}) {
  const { t } = useTranslation()
  return (
    <YStack gap={12}>
      <PanelHeading
        title={t("catalog.tablePlan.selection.title", { count })}
        summary={t("catalog.tablePlan.selection.summary", { seats })}
        action={
          <Button
            variant="ghost"
            size="icon-sm"
            iconStart={X}
            aria-label={t("catalog.tablePlan.selection.clear")}
            onPress={onClear}
          />
        }
      />
      <YStack gap={6}>
        <PanelLabel>{t("catalog.tablePlan.align")}</PanelLabel>
        <XStack gap={4} flexWrap="wrap">
          {alignments.map((alignment) => (
            <Button
              key={alignment.value}
              variant="secondary"
              size="icon"
              iconStart={alignment.icon}
              aria-label={t(alignment.label)}
              onPress={() => onAlign(alignment.value)}
            />
          ))}
        </XStack>
      </YStack>
      <YStack gap={6}>
        <PanelLabel>{t("catalog.tablePlan.distribute")}</PanelLabel>
        <XStack gap={8} flexWrap="wrap">
          <Button
            variant="secondary"
            size="sm"
            iconStart={AlignHorizontalDistributeCenter}
            label={t("catalog.tablePlan.distribute.horizontal")}
            disabled={count < 3}
            onPress={() => onDistribute("horizontal")}
          />
          <Button
            variant="secondary"
            size="sm"
            iconStart={AlignVerticalDistributeCenter}
            label={t("catalog.tablePlan.distribute.vertical")}
            disabled={count < 3}
            onPress={() => onDistribute("vertical")}
          />
        </XStack>
      </YStack>
      <View items="flex-start">
        <Button
          variant="secondary"
          size="sm"
          label={t("catalog.tablePlan.unplace")}
          onPress={onUnplace}
        />
      </View>
    </YStack>
  )
}

/**
 * What can be put on the plan: a new table from the presets, a labelled
 * zone, and the area's tables not placed yet, each placed at the first free
 * spot with a tap. The wide window's palette, and the phone's add sheet.
 */
export function AddToPlan({
  unplaced,
  onAddTable,
  onAddZone,
  onPlace,
}: {
  readonly unplaced: ReadonlyArray<PlanTable>
  readonly onAddTable: (shape: TableShape, seats: number) => void
  readonly onAddZone: () => void
  readonly onPlace: (id: TableId) => void
}) {
  const { t } = useTranslation()
  return (
    <YStack gap={16}>
      <YStack gap={8}>
        <PanelLabel>{t("catalog.tablePlan.add.tables")}</PanelLabel>
        <XStack gap={8} flexWrap="wrap">
          {tablePresets.map((preset) => (
            <Button
              key={`${preset.shape}${preset.seats}`}
              variant="outline"
              size="sm"
              iconStart={tableShapeIcons[preset.shape]}
              label={t("catalog.tablePlan.preset", {
                shape: t(presetNames[preset.shape]),
                seats: preset.seats,
              })}
              onPress={() => onAddTable(preset.shape, preset.seats)}
            />
          ))}
        </XStack>
      </YStack>
      <YStack gap={8}>
        <PanelLabel>{t("catalog.tablePlan.add.elements")}</PanelLabel>
        <View items="flex-start">
          <Button
            variant="outline"
            size="sm"
            iconStart={SquareDashed}
            label={t("catalog.tablePlan.zone.add")}
            onPress={onAddZone}
          />
        </View>
      </YStack>
      <YStack gap={8}>
        <PanelLabel>
          {t("catalog.tablePlan.unplacedTables", { count: unplaced.length })}
        </PanelLabel>
        {unplaced.length === 0 ? (
          <Text
            fontSize={fontSize.xs}
            lineHeight={fontSize.xs}
            color="muted-foreground"
          >
            {t("catalog.tablePlan.unplacedTables.none")}
          </Text>
        ) : (
          <XStack gap={8} flexWrap="wrap">
            {unplaced.map((table) => (
              <Button
                key={table.id}
                variant="secondary"
                size="sm"
                iconStart={tableShapeIcons[table.shape ?? "square"]}
                label={table.name}
                onPress={() => onPlace(table.id)}
              />
            ))}
          </XStack>
        )}
        <Text
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          color="muted-foreground"
        >
          {t("catalog.tablePlan.add.hint")}
        </Text>
      </YStack>
    </YStack>
  )
}

const issueTitles = {
  tablesOverlap: "catalog.tablePlan.issue.tablesOverlap",
  tableOverlapsElement: "catalog.tablePlan.issue.tableOverlapsElement",
  tableOutsideRoom: "catalog.tablePlan.issue.tableOutsideRoom",
  duplicateTableName: "catalog.tablePlan.issue.duplicateTableName",
  narrowPassage: "catalog.tablePlan.issue.narrowPassage",
} as const satisfies Record<PlanIssue["type"], TranslationKey>

const issueHints = {
  tablesOverlap: "catalog.tablePlan.issue.tablesOverlap.hint",
  tableOverlapsElement: "catalog.tablePlan.issue.tableOverlapsElement.hint",
  tableOutsideRoom: "catalog.tablePlan.issue.tableOutsideRoom.hint",
  duplicateTableName: "catalog.tablePlan.issue.duplicateTableName.hint",
  narrowPassage: "catalog.tablePlan.issue.narrowPassage.hint",
} as const satisfies Record<PlanIssue["type"], TranslationKey>

/** The placeholders the issues' copy names, across all of them. */
type IssueParam = "a" | "b" | "cm" | "table" | "element" | "name" | "count"

/** The table an issue's Show selects: the first it names. */
export const issueTableId = (issue: PlanIssue): TableId | undefined => {
  switch (issue.type) {
    case "tableOverlapsElement":
    case "tableOutsideRoom":
      return issue.tableId
    case "tablesOverlap":
    case "duplicateTableName":
    case "narrowPassage":
      return issue.tableIds[0]
  }
}

/** The ids an issue marks on the plan, tables and elements alike. */
export const issueItemIds = (issue: PlanIssue): ReadonlyArray<string> => {
  switch (issue.type) {
    case "tableOverlapsElement":
      return [issue.tableId, issue.elementId]
    case "tableOutsideRoom":
      return [issue.tableId]
    case "tablesOverlap":
    case "duplicateTableName":
    case "narrowPassage":
      return issue.tableIds
  }
}

/** How many of the issues are errors and how many warnings, as the status reads. */
export const issueCounts = (
  issues: ReadonlyArray<PlanIssue>
): { readonly errors: number; readonly warnings: number } => {
  const errors = issues.filter(
    (issue) => planIssueLevels[issue.type] === "error"
  ).length
  return { errors, warnings: issues.length - errors }
}

/** The status of the checks: none, or how many errors and warnings, tapped for the list. */
export function IssuesStatus({
  issues,
  onPress,
}: {
  readonly issues: ReadonlyArray<PlanIssue>
  readonly onPress: () => void
}) {
  const { t } = useTranslation()
  const { errors, warnings } = issueCounts(issues)
  if (issues.length === 0)
    return (
      <XStack items="center" gap={6} px={12} minH={control.sm}>
        <Icon icon={CircleCheck} size={16} color="success" />
        <Text fontSize={fontSize.xs} lineHeight={fontSize.xs} color="success">
          {t("catalog.tablePlan.checks.ok")}
        </Text>
      </XStack>
    )
  return (
    <Button
      variant="secondary"
      size="sm"
      iconStart={TriangleAlert}
      labelColor={errors > 0 ? "destructive" : "warning"}
      label={[
        errors > 0
          ? t("catalog.tablePlan.checks.errors", { count: errors })
          : null,
        warnings > 0
          ? t("catalog.tablePlan.checks.warnings", { count: warnings })
          : null,
      ]
        .filter((part) => part !== null)
        .join(" · ")}
      onPress={onPress}
    />
  )
}

/** The plan's issues, each with what it means and Show, which selects its table. */
export function IssuesDialog({
  open,
  issues,
  tables,
  elements,
  onShow,
  onClose,
}: {
  readonly open: boolean
  readonly issues: ReadonlyArray<PlanIssue>
  readonly tables: ReadonlyArray<PlanTable>
  readonly elements: ReadonlyArray<PlanCanvasElement>
  readonly onShow: (id: TableId) => void
  readonly onClose: () => void
}) {
  const { t } = useTranslation()
  const nameOf = (id: TableId) =>
    tables.find((table) => table.id === id)?.name ?? ""
  const labelOf = (id: string) =>
    elements.find((element) => element.id === id)?.label ??
    t("catalog.tablePlan.zone.untitled")
  // Every placeholder any issue's copy names, so one call fits each key.
  const paramsOf = (
    issue: PlanIssue
  ): Readonly<Record<IssueParam, string | number>> => {
    const none = { a: "", b: "", cm: 0, table: "", element: "", name: "" }
    switch (issue.type) {
      case "tablesOverlap":
        return {
          ...none,
          a: nameOf(issue.tableIds[0]),
          b: nameOf(issue.tableIds[1]),
          count: 2,
        }
      case "narrowPassage":
        return {
          ...none,
          a: nameOf(issue.tableIds[0]),
          b: nameOf(issue.tableIds[1]),
          cm: issue.gapCm,
          count: 2,
        }
      case "tableOverlapsElement":
        return {
          ...none,
          table: nameOf(issue.tableId),
          element: labelOf(issue.elementId),
          count: 1,
        }
      case "tableOutsideRoom":
        return {
          ...none,
          table: nameOf(issue.tableId),
          cm: issue.overflowCm,
          count: 1,
        }
      case "duplicateTableName":
        return { ...none, name: issue.name, count: issue.tableIds.length }
    }
  }
  const { errors, warnings } = issueCounts(issues)
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      <DialogContent closeLabel={t("dialog.close")}>
        <DialogHeader>
          <DialogTitle>{t("catalog.tablePlan.checks.title")}</DialogTitle>
          <DialogDescription>
            {t("catalog.tablePlan.checks.summary", { errors, warnings })}
          </DialogDescription>
        </DialogHeader>
        {issues.map((issue) => {
          const tableId = issueTableId(issue)
          return (
            <XStack
              key={`${issue.type}:${issueItemIds(issue).join(",")}`}
              items="center"
              gap={12}
            >
              <Icon
                icon={TriangleAlert}
                size={20}
                color={
                  planIssueLevels[issue.type] === "error"
                    ? "destructive"
                    : "warning"
                }
              />
              <YStack flex={1} minW={0} gap={4}>
                <Text
                  fontSize={fontSize.sm}
                  lineHeight={fontSize.sm}
                  fontWeight={fontWeight.semibold}
                >
                  {t(issueTitles[issue.type], paramsOf(issue))}
                </Text>
                <Text
                  fontSize={fontSize.xs}
                  lineHeight={fontSize.xs}
                  color="muted-foreground"
                >
                  {t(issueHints[issue.type])}
                </Text>
              </YStack>
              {tableId === undefined ? null : (
                <Button
                  variant="secondary"
                  size="sm"
                  label={t("catalog.tablePlan.checks.show")}
                  onPress={() => onShow(tableId)}
                />
              )}
            </XStack>
          )
        })}
        <Text
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          color="muted-foreground"
        >
          {t("catalog.tablePlan.checks.footnote")}
        </Text>
      </DialogContent>
    </Dialog>
  )
}

export interface Numbering {
  readonly prefix: string
  readonly start: number
  /** The tables in the order tapped (catalog/0015). */
  readonly ids: ReadonlyArray<TableId>
}

/**
 * Numbering's bar over the plan (catalog/0015): the prefix and the start,
 * Left to right, which orders every placed table as a page is read, and
 * Cancel or Apply, which renames the tables tapped in one write.
 */
export function NumberingBar({
  numbering,
  total,
  onChange,
  onLeftToRight,
  onCancel,
  onApply,
}: {
  readonly numbering: Numbering
  readonly total: number
  readonly onChange: (numbering: Numbering) => void
  readonly onLeftToRight: () => void
  readonly onCancel: () => void
  readonly onApply: () => void
}) {
  const { t } = useTranslation()
  return (
    <YStack gap={12} p={12} bg="card" rounded={shape.card} {...edge("block")}>
      <YStack gap={4}>
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          fontWeight={fontWeight.semibold}
        >
          {t("catalog.tablePlan.numbering")}
        </Text>
        <Text
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          color="muted-foreground"
        >
          {t("catalog.tablePlan.numbering.hint")}
        </Text>
      </YStack>
      <XStack gap={16} items="flex-end" flexWrap="wrap">
        <YStack gap={6} flex={1} minW={120}>
          <PanelLabel>{t("catalog.tablePlan.numbering.prefix")}</PanelLabel>
          <Input
            value={numbering.prefix}
            maxLength={40}
            aria-label={t("catalog.tablePlan.numbering.prefix")}
            onChangeText={(prefix: string) =>
              onChange({ ...numbering, prefix })
            }
          />
        </YStack>
        <PanelStepper
          label={t("catalog.tablePlan.numbering.start")}
          value={String(numbering.start)}
          decreaseLabel={t("catalog.tablePlan.numbering.start.decrease")}
          increaseLabel={t("catalog.tablePlan.numbering.start.increase")}
          canDecrease={numbering.start > 0}
          canIncrease
          onChange={(by) =>
            onChange({ ...numbering, start: numbering.start + by })
          }
        />
      </XStack>
      <XStack gap={8} items="center" flexWrap="wrap">
        <Text
          flex={1}
          minW={120}
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          color="muted-foreground"
        >
          {t("catalog.tablePlan.numbering.progress", {
            count: numbering.ids.length,
            total,
          })}
        </Text>
        <Button
          variant="secondary"
          size="sm"
          label={t("catalog.tablePlan.numbering.leftToRight")}
          onPress={onLeftToRight}
        />
        <Button
          variant="ghost"
          size="sm"
          label={t("catalog.tablePlan.numbering.cancel")}
          onPress={onCancel}
        />
        <Button
          size="sm"
          label={t("catalog.tablePlan.numbering.apply")}
          disabled={numbering.ids.length === 0}
          onPress={onApply}
        />
      </XStack>
    </YStack>
  )
}
