import {
  chairPositions,
  PLAN_CELL_CM,
  type PlanElement,
  type PlanPoint,
  type PlanRoom,
  type PlanTable,
  snapToRoom,
} from "@payky/core/modules/area/area-plan-utils"
import type { TableId } from "@payky/core/modules/table/table-types"
import { atom, type PrimitiveAtom, useAtomValue, useStore } from "jotai"
import Scan from "lucide-react-native/icons/scan"
import ZoomIn from "lucide-react-native/icons/zoom-in"
import ZoomOut from "lucide-react-native/icons/zoom-out"
import {
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react"
import {
  Animated,
  type GestureResponderEvent,
  View as NativeView,
  PanResponder,
  type PanResponderGestureState,
  StyleSheet,
  type ViewStyle,
} from "react-native"
import Svg, { Circle, Defs, Pattern, Rect } from "react-native-svg"
import { Text, useTheme, View, XStack } from "tamagui"
import { Button } from "../../../components/ui/button.tsx"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { edge, fontSize, fontWeight, shape } from "../../../theme/tokens.ts"
import { useMetres } from "../tables/form-fields.tsx"
import {
  elementBox,
  itemAt,
  type PlanBox,
  type PlanCorner,
  type PlanItem,
  resizeBox,
  tableBox,
} from "./plan-editing.ts"

/** An element as the canvas draws it: its box and its label. */
export interface PlanCanvasElement extends PlanElement {
  readonly label: string | null
}

/** The look of an item on the plan, from the selection and the checks. */
type ItemTone = "default" | "selected" | "error" | "warning"

/** Room around the room, px; a side with controls over it gets more (`insets`). */
const PAD = 24
/** How far a finger moves before a press is a drag, px. */
const SLOP = 6
const LONG_PRESS_MS = 450
/** How near a corner handle a press must start to grab it, px. */
const HANDLE_HIT = 22
const HANDLE_SIZE = 12
/** The phone's strip along the canvas's bottom that takes a table off the plan. */
const DROP_ZONE_HEIGHT = 72
/** The zoom steps, 1 fitting the room to the canvas. */
const ZOOMS = [0.5, 0.75, 1, 1.5, 2, 3, 4] as const

/**
 * What a drag shows while the finger is down, held in an atom (AGENTS.md:
 * AmountKeypad's pattern) so a move re-renders the drag layer alone, not the
 * plan: the dragged item at its snapped place or size, and, on a phone,
 * whether it is over the strip that takes it off the plan.
 */
interface DragPreview {
  readonly item: PlanItem
  readonly mode: "move" | "resize"
  readonly box: PlanBox
  readonly overDrop: boolean
}

type Gesture =
  | { readonly kind: "idle" }
  | {
      readonly kind: "press"
      readonly item: PlanItem | null
      readonly origin: PlanPoint
      readonly longPressed: boolean
    }
  | {
      readonly kind: "move"
      readonly item: PlanItem
      readonly box: PlanBox
      readonly origin: PlanPoint
    }
  | {
      readonly kind: "resize"
      readonly item: PlanItem
      readonly box: PlanBox
      readonly corner: PlanCorner
      readonly square: boolean
    }
  | { readonly kind: "pan"; readonly start: PlanPoint }

const sameBox = (a: PlanBox, b: PlanBox): boolean =>
  a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h

const samePreview = (a: DragPreview | null, b: DragPreview): boolean =>
  a !== null &&
  a.item.id === b.item.id &&
  a.mode === b.mode &&
  a.overDrop === b.overDrop &&
  sameBox(a.box, b.box)

/** Centres content smaller than the view, else keeps it covering the view. */
const clampAxis = (value: number, content: number, view: number): number =>
  content <= view
    ? (view - content) / 2
    : Math.min(0, Math.max(view - content, value))

/** An item's box on the plan; `null` for one gone or not placed. */
const itemBox = (
  item: PlanItem,
  tables: ReadonlyArray<PlanTable>,
  elements: ReadonlyArray<PlanElement>
): PlanBox | null => {
  if (item.kind === "element") {
    const element = elements.find((candidate) => candidate.id === item.id)
    return element === undefined ? null : elementBox(element)
  }
  const table = tables.find((candidate) => candidate.id === item.id)
  return table === undefined ? null : tableBox(table)
}

const corners: ReadonlyArray<readonly [PlanCorner, number, number]> = [
  ["topLeft", 0, 0],
  ["topRight", 1, 0],
  ["bottomLeft", 0, 1],
  ["bottomRight", 1, 1],
]

/**
 * On the web a drag must neither scroll the page nor select text; native's
 * types know no `touchAction`.
 */
const webGesture = {
  touchAction: "none",
  userSelect: "none",
} as unknown as ViewStyle

export interface PlanCanvasProps {
  readonly room: PlanRoom
  readonly tables: ReadonlyArray<PlanTable>
  readonly elements: ReadonlyArray<PlanCanvasElement>
  /** The ids of the selected tables and element. */
  readonly selected: ReadonlySet<string>
  /** The one selected item whose corners resize it, if any. */
  readonly handlesFor: PlanItem | null
  readonly issueLevels: ReadonlyMap<string, "error" | "warning">
  /** Numbering's new names; `null` outside numbering, when tables show their own. */
  readonly labels: ReadonlyMap<TableId, string> | null
  /**
   * Drags, resizes and long presses; off while numbering, when every press
   * is a tap, however long it is held.
   */
  readonly editable: boolean
  /** Metres along the room's top and left edges, on a wide window. */
  readonly rulers: boolean
  /** The phone's strip along the bottom that takes a dropped table off the plan. */
  readonly dropZone: boolean
  /** Room the controls over the canvas take at its top and bottom, px. */
  readonly insets: { readonly top: number; readonly bottom: number }
  /** Drawn over the plan, under the zoom: the screen's own controls. */
  readonly overlay?: ReactNode
  readonly onTap: (item: PlanItem | null) => void
  readonly onLongPress: (item: PlanItem) => void
  readonly onDragStart: (item: PlanItem) => void
  /** Each resolves once written, when the drag's preview gives way to the row. */
  readonly onMove: (item: PlanItem, to: PlanPoint) => Promise<unknown>
  readonly onResize: (item: PlanItem, box: PlanBox) => Promise<unknown>
  readonly onDropOff: (id: TableId) => Promise<unknown>
}

/**
 * An area's plan (catalog/0014): the room on its 50 cm grid of dots, its
 * zones dashed and labelled, its tables by shape with their chairs, fitted
 * to the canvas and zoomed by steps. One pan responder over it all reads
 * every touch, hit-testing the plan itself, as `react-native-gesture-handler`
 * is not installed: a tap selects or clears, a long press starts picking
 * several, a drag moves the item under the finger snapped to the grid, a
 * selected item's corner resizes it, and a drag on the floor pans a zoomed
 * plan. A drag writes once, on release; meanwhile only the drag layer
 * re-renders, from an atom, and the pan is an `Animated` value.
 */
export function PlanCanvas(props: PlanCanvasProps) {
  const {
    room,
    tables,
    elements,
    selected,
    handlesFor,
    issueLevels,
    labels,
    rulers,
    dropZone,
    insets,
    overlay,
  } = props
  const { t } = useTranslation()
  const store = useStore()
  const [previewAtom] = useState(() => atom<DragPreview | null>(null))
  // The item a drag holds, drawn faded where it was until the drag is written.
  const [active, setActive] = useState<PlanItem | null>(null)
  const [viewport, setViewport] = useState({ w: 0, h: 0 })
  const [zoom, setZoom] = useState(1)
  const [pan] = useState(() => new Animated.ValueXY({ x: 0, y: 0 }))
  const panAt = useRef<PlanPoint>({ x: 0, y: 0 })

  const padTop = PAD + insets.top
  const padBottom = PAD + insets.bottom
  const fit =
    viewport.w === 0
      ? 0
      : Math.max(
          2,
          Math.min(
            (viewport.w - 2 * PAD) / room.planWidth,
            (viewport.h - padTop - padBottom) / room.planHeight
          )
        )
  const cell = fit * zoom
  const roomW = room.planWidth * cell
  const roomH = room.planHeight * cell
  const contentW = roomW + 2 * PAD
  const contentH = roomH + padTop + padBottom

  const clampPan = (point: PlanPoint): PlanPoint => ({
    x: clampAxis(point.x, contentW, viewport.w),
    y: clampAxis(point.y, contentH, viewport.h),
  })
  const applyPan = (point: PlanPoint) => {
    panAt.current = point
    pan.setValue(point)
  }

  // A new zoom keeps the room's point under the canvas's centre in place; a
  // resized canvas or room keeps the plan within reach.
  const lastCell = useRef(0)
  const lastLayout = useRef("")
  useLayoutEffect(() => {
    const layout = `${cell}:${contentW}:${contentH}:${viewport.w}:${viewport.h}`
    if (cell === 0 || layout === lastLayout.current) return
    lastLayout.current = layout
    const previous = lastCell.current
    lastCell.current = cell
    const centre = { x: viewport.w / 2, y: viewport.h / 2 }
    const at = panAt.current
    applyPan(
      clampPan(
        previous === 0
          ? at
          : {
              x: centre.x - PAD - ((centre.x - at.x - PAD) / previous) * cell,
              y:
                centre.y -
                padTop -
                ((centre.y - at.y - padTop) / previous) * cell,
            }
      )
    )
  })

  // The responder is created once, so its gesture survives the renders a
  // drag causes; it reads the latest props and layout here.
  const latest = useRef({ props, cell, padTop, viewport, clampPan })
  useEffect(() => {
    latest.current = { props, cell, padTop, viewport, clampPan }
  })
  const gesture = useRef<Gesture>({ kind: "idle" })
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [responder] = useState(() => {
    const toCells = ({ x, y }: PlanPoint): PlanPoint => {
      const { cell: size, padTop: top } = latest.current
      return {
        x: (x - panAt.current.x - PAD) / size,
        y: (y - panAt.current.y - top) / size,
      }
    }
    const boxOf = (item: PlanItem): PlanBox | null =>
      itemBox(item, latest.current.props.tables, latest.current.props.elements)
    const isSquare = (item: PlanItem): boolean =>
      item.kind === "table" &&
      latest.current.props.tables.find((row) => row.id === item.id)?.shape !==
        "rect"
    const cancelLongPress = () => {
      if (longPressTimer.current !== null) clearTimeout(longPressTimer.current)
      longPressTimer.current = null
    }
    const showPreview = (preview: DragPreview) => {
      if (!samePreview(store.get(previewAtom), preview))
        store.set(previewAtom, preview)
    }
    const endDrag = () => {
      store.set(previewAtom, null)
      setActive(null)
    }
    // Keeps the preview until the row is written, so the item never jumps
    // back to where it was for a frame.
    const finish = (write: Promise<unknown> | null) => {
      if (write === null) endDrag()
      else void write.finally(endDrag)
    }

    const grant = (event: GestureResponderEvent) => {
      const origin = {
        x: event.nativeEvent.locationX,
        y: event.nativeEvent.locationY,
      }
      const { props: current, cell: size, padTop: top } = latest.current
      const handled = current.editable ? current.handlesFor : null
      const handleBox = handled === null ? null : boxOf(handled)
      if (handled !== null && handleBox !== null) {
        const corner = corners.find(
          ([, fx, fy]) =>
            Math.hypot(
              origin.x -
                (panAt.current.x +
                  PAD +
                  (handleBox.x + fx * handleBox.w) * size),
              origin.y -
                (panAt.current.y +
                  top +
                  (handleBox.y + fy * handleBox.h) * size)
            ) <= HANDLE_HIT
        )
        if (corner !== undefined) {
          gesture.current = {
            kind: "resize",
            item: handled,
            box: handleBox,
            corner: corner[0],
            square: isSquare(handled),
          }
          setActive(handled)
          return
        }
      }
      const item = itemAt(toCells(origin), current.tables, current.elements)
      gesture.current = { kind: "press", item, origin, longPressed: false }
      // While numbering every press is a tap, however long it is held.
      if (item === null || !current.editable) return
      longPressTimer.current = setTimeout(() => {
        longPressTimer.current = null
        const now = gesture.current
        if (now.kind !== "press" || now.item?.id !== item.id) return
        gesture.current = { ...now, longPressed: true }
        latest.current.props.onLongPress(item)
      }, LONG_PRESS_MS)
    }

    const move = (
      _event: GestureResponderEvent,
      { dx, dy }: PanResponderGestureState
    ) => {
      const { props: current, cell: size, viewport: view } = latest.current
      const now = gesture.current
      if (now.kind === "press") {
        if (Math.hypot(dx, dy) < SLOP) return
        cancelLongPress()
        if (now.longPressed) {
          gesture.current = { kind: "idle" }
          return
        }
        const box = now.item === null ? null : boxOf(now.item)
        if (now.item !== null && box !== null && current.editable) {
          gesture.current = {
            kind: "move",
            item: now.item,
            box,
            origin: now.origin,
          }
          current.onDragStart(now.item)
          setActive(now.item)
        } else {
          gesture.current = { kind: "pan", start: panAt.current }
        }
      }
      const drag = gesture.current
      if (drag.kind === "move") {
        const to = snapToRoom(
          { x: drag.box.x + dx / size, y: drag.box.y + dy / size },
          drag.box,
          current.room
        )
        showPreview({
          item: drag.item,
          mode: "move",
          box: { ...drag.box, ...to },
          overDrop:
            current.dropZone &&
            drag.item.kind === "table" &&
            drag.origin.y + dy > view.h - DROP_ZONE_HEIGHT,
        })
      } else if (drag.kind === "resize") {
        // A corner held still, or jittering under the finger, resizes
        // nothing until it moves as far as a drag must.
        if (store.get(previewAtom) === null && Math.hypot(dx, dy) < SLOP) return
        showPreview({
          item: drag.item,
          mode: "resize",
          box: resizeBox({
            box: drag.box,
            corner: drag.corner,
            delta: { x: dx / size, y: dy / size },
            square: drag.square,
            room: current.room,
          }),
          overDrop: false,
        })
      } else if (drag.kind === "pan") {
        applyPan(
          latest.current.clampPan({
            x: drag.start.x + dx,
            y: drag.start.y + dy,
          })
        )
      }
    }

    const release = () => {
      cancelLongPress()
      const now = gesture.current
      gesture.current = { kind: "idle" }
      const current = latest.current.props
      const preview = store.get(previewAtom)
      if (now.kind === "press") {
        if (!now.longPressed) current.onTap(now.item)
      } else if (now.kind === "move") {
        finish(
          preview === null
            ? null
            : preview.overDrop && preview.item.kind === "table"
              ? current.onDropOff(preview.item.id)
              : sameBox(preview.box, now.box)
                ? null
                : current.onMove(now.item, preview.box)
        )
      } else if (now.kind === "resize") {
        finish(
          preview === null || sameBox(preview.box, now.box)
            ? null
            : current.onResize(now.item, preview.box)
        )
      }
    }

    const terminate = () => {
      cancelLongPress()
      gesture.current = { kind: "idle" }
      endDrag()
    }

    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: grant,
      onPanResponderMove: move,
      onPanResponderRelease: release,
      onPanResponderTerminate: terminate,
    })
  })

  useEffect(
    () => () => {
      if (longPressTimer.current !== null) clearTimeout(longPressTimer.current)
    },
    []
  )

  const zoomIndex = ZOOMS.indexOf(zoom as (typeof ZOOMS)[number])
  const zoomTo = (index: number) => {
    const next = ZOOMS[index]
    if (next !== undefined) setZoom(next)
  }
  const toneOf = (id: string): ItemTone =>
    selected.has(id) ? "selected" : (issueLevels.get(id) ?? "default")
  const contentStyle = {
    position: "absolute",
    left: 0,
    top: 0,
    width: contentW,
    height: contentH,
    transform: pan.getTranslateTransform(),
  } as const

  return (
    <View
      flex={1}
      overflow="hidden"
      bg="background"
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout
        setViewport({ w: width, h: height })
      }}
    >
      {cell === 0 ? null : (
        <Animated.View pointerEvents="none" style={contentStyle}>
          <View position="absolute" l={PAD} t={padTop} w={roomW} h={roomH}>
            <RoomFloor width={roomW} height={roomH} cell={cell} />
            {rulers ? <Rulers room={room} cell={cell} /> : null}
            {elements.map((element) => (
              <PlanZone
                key={element.id}
                label={element.label ?? t("catalog.tablePlan.zone.untitled")}
                box={elementBox(element)}
                cell={cell}
                tone={toneOf(element.id)}
                faded={active?.id === element.id}
                onActivate={() =>
                  props.onTap({ kind: "element", id: element.id })
                }
              />
            ))}
            {tables.map((table) => {
              const box = tableBox(table)
              if (box === null) return null
              // Numbering shows each table's new name and fades the rest.
              const numbered = labels?.get(table.id)
              return (
                <PlanTableShape
                  key={table.id}
                  table={table}
                  box={box}
                  cell={cell}
                  tone={
                    labels === null
                      ? toneOf(table.id)
                      : numbered === undefined
                        ? "default"
                        : "selected"
                  }
                  label={numbered ?? table.name}
                  faded={
                    active?.id === table.id ||
                    (labels !== null && numbered === undefined)
                  }
                  onActivate={() =>
                    props.onTap({ kind: "table", id: table.id })
                  }
                />
              )
            })}
            {handlesFor === null || active !== null ? null : (
              <Handles
                box={itemBox(handlesFor, tables, elements)}
                cell={cell}
              />
            )}
          </View>
        </Animated.View>
      )}
      <NativeView
        style={[StyleSheet.absoluteFill, webGesture]}
        {...responder.panHandlers}
      />
      {overlay}
      {/* Over the screen's controls, so the phone's docked sheet never hides
          the item a drag holds; panned with the plan. */}
      {cell === 0 ? null : (
        <Animated.View pointerEvents="none" style={contentStyle}>
          <View position="absolute" l={PAD} t={padTop} w={roomW} h={roomH}>
            <DragLayer
              previewAtom={previewAtom}
              tables={tables}
              elements={elements}
              cell={cell}
            />
          </View>
        </Animated.View>
      )}
      <XStack
        position="absolute"
        t={8}
        r={8}
        items="center"
        gap={2}
        p={2}
        rounded={shape.pill}
        bg="card"
        {...edge("block")}
      >
        <Button
          variant="ghost"
          size="icon-sm"
          iconStart={ZoomOut}
          aria-label={t("catalog.tablePlan.zoom.out")}
          disabled={zoomIndex <= 0}
          onPress={() => zoomTo(zoomIndex - 1)}
        />
        <Text
          minW={44}
          text="center"
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          color="muted-foreground"
        >
          {t("catalog.tablePlan.zoom.value", { value: Math.round(zoom * 100) })}
        </Text>
        <Button
          variant="ghost"
          size="icon-sm"
          iconStart={ZoomIn}
          aria-label={t("catalog.tablePlan.zoom.in")}
          disabled={zoomIndex >= ZOOMS.length - 1}
          onPress={() => zoomTo(zoomIndex + 1)}
        />
        <Button
          variant="ghost"
          size="icon-sm"
          iconStart={Scan}
          aria-label={t("catalog.tablePlan.zoom.fit")}
          onPress={() => setZoom(1)}
        />
      </XStack>
      {dropZone ? <DropZone previewAtom={previewAtom} /> : null}
    </View>
  )
}

/** The floor and its walls, with a dot at every cell's corner once cells are big enough to tell apart. */
function RoomFloor({
  width,
  height,
  cell,
}: {
  readonly width: number
  readonly height: number
  readonly cell: number
}) {
  const theme = useTheme()
  return (
    <>
      <View position="absolute" t={0} l={0} w={width} h={height} bg="card" />
      {cell < 6 ? null : (
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          <Defs>
            <Pattern
              id="plan-dots"
              patternUnits="userSpaceOnUse"
              x={-cell / 2}
              y={-cell / 2}
              width={cell}
              height={cell}
            >
              <Circle
                cx={cell / 2}
                cy={cell / 2}
                r={1}
                fill={theme["muted-foreground"]?.val}
                opacity={0.45}
              />
            </Pattern>
          </Defs>
          <Rect width={width} height={height} fill="url(#plan-dots)" />
        </Svg>
      )}
      <View
        position="absolute"
        t={-2}
        l={-2}
        w={width + 4}
        h={height + 4}
        borderWidth={2}
        borderColor="foreground-40"
      />
    </>
  )
}

/** Whole metres along the room's top and left edges, as many as fit. */
function Rulers({
  room,
  cell,
}: {
  readonly room: PlanRoom
  readonly cell: number
}) {
  const metrePx = (100 / PLAN_CELL_CM) * cell
  // A label at least every 28 px.
  const step = Math.max(1, Math.ceil(28 / metrePx))
  const marks = (cells: number) =>
    Array.from(
      { length: Math.floor((cells * cell) / metrePx / step) + 1 },
      (_, index) => index * step
    )
  return (
    <>
      {marks(room.planWidth).map((metre) => (
        <Text
          key={`x${metre}`}
          position="absolute"
          t={-20}
          l={metre * metrePx - 14}
          w={28}
          text="center"
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          color="muted-foreground"
        >
          {metre}
        </Text>
      ))}
      {marks(room.planHeight).map((metre) => (
        <Text
          key={`y${metre}`}
          position="absolute"
          l={-22}
          t={metre * metrePx - 8}
          w={18}
          text="right"
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          color="muted-foreground"
        >
          {metre}
        </Text>
      ))}
    </>
  )
}

const toneLooks = {
  default: { borderWidth: 1, borderColor: "foreground-40", bg: "muted" },
  selected: { borderWidth: 2, borderColor: "primary", bg: "primary-20" },
  error: { borderWidth: 2, borderColor: "destructive", bg: "destructive-10" },
  warning: { borderWidth: 2, borderColor: "warning", bg: "warning-10" },
} as const satisfies Record<ItemTone, object>

/**
 * A label short enough for a table `width` px wide: the whole name, or its
 * last word ("10" of "Stůl 10") when the name would not fit.
 */
// ponytail: guesses a name's width from its length; measure text if names clip.
const fittingLabel = (name: string, width: number): string =>
  name.length * 7 <= width - 4 ? name : (name.split(/\s+/u).at(-1) ?? name)

/** A table by its shape and seat count, its chairs around it. */
function PlanTableShape({
  table,
  box,
  cell,
  tone,
  label,
  faded,
  onActivate,
}: {
  readonly table: PlanTable
  readonly box: PlanBox
  readonly cell: number
  readonly tone: ItemTone
  readonly label: string
  readonly faded: boolean
  readonly onActivate?: () => void
}) {
  const { t } = useTranslation()
  const width = box.w * cell
  const height = box.h * cell
  const round = table.shape === "round"
  const diameter = Math.min(width, height)
  const chairSize = Math.max(4, cell * 0.6)
  const seats =
    table.seatCount === null
      ? null
      : t("catalog.tables.seatCount", { value: table.seatCount })
  return (
    <View
      position="absolute"
      l={box.x * cell}
      t={box.y * cell}
      w={width}
      h={height}
      opacity={faded ? 0.35 : 1}
      accessible={onActivate !== undefined}
      role={onActivate === undefined ? undefined : "button"}
      aria-label={seats === null ? table.name : `${table.name}, ${seats}`}
      accessibilityActions={
        onActivate === undefined ? undefined : [{ name: "activate" }]
      }
      onAccessibilityAction={onActivate}
    >
      {chairPositions(table.shape, box, table.seatCount).map((chair) => (
        <View
          key={`${chair.x}:${chair.y}`}
          position="absolute"
          l={chair.x * cell - chairSize / 2}
          t={chair.y * cell - chairSize / 2}
          w={chairSize}
          h={chairSize}
          rounded={chairSize / 3}
          bg="muted-foreground-30"
        />
      ))}
      <View
        position="absolute"
        l={round ? (width - diameter) / 2 : 0}
        t={round ? (height - diameter) / 2 : 0}
        w={round ? diameter : width}
        h={round ? diameter : height}
        rounded={round ? shape.pill : Math.min(8, cell * 0.3)}
        items="center"
        justify="center"
        {...toneLooks[tone]}
      >
        <Text
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          fontWeight={fontWeight.semibold}
          numberOfLines={1}
        >
          {fittingLabel(label, round ? diameter : width)}
        </Text>
        {seats === null || height < 44 || width < 56 ? null : (
          <Text
            fontSize={fontSize.xs}
            lineHeight={fontSize.xs}
            color="muted-foreground"
            numberOfLines={1}
          >
            {seats}
          </Text>
        )}
      </View>
    </View>
  )
}

/** A zone: a dashed rectangle with its label. */
function PlanZone({
  label,
  box,
  cell,
  tone,
  faded,
  onActivate,
}: {
  readonly label: string
  readonly box: PlanBox
  readonly cell: number
  readonly tone: ItemTone
  readonly faded: boolean
  readonly onActivate?: () => void
}) {
  return (
    <View
      position="absolute"
      l={box.x * cell}
      t={box.y * cell}
      w={box.w * cell}
      h={box.h * cell}
      opacity={faded ? 0.35 : 1}
      rounded={4}
      bg={tone === "selected" ? "primary-10" : "muted-50"}
      borderWidth={tone === "default" ? 1.5 : 2}
      borderStyle="dashed"
      borderColor={
        tone === "default" ? "muted-foreground" : toneLooks[tone].borderColor
      }
      items="center"
      justify="center"
      accessible={onActivate !== undefined}
      role={onActivate === undefined ? undefined : "button"}
      aria-label={label}
      accessibilityActions={
        onActivate === undefined ? undefined : [{ name: "activate" }]
      }
      onAccessibilityAction={onActivate}
    >
      <Text
        fontSize={fontSize.xs}
        lineHeight={fontSize.xs}
        color="muted-foreground"
        numberOfLines={1}
        px={4}
      >
        {label}
      </Text>
    </View>
  )
}

/** The selected item's four corner handles. */
function Handles({
  box,
  cell,
}: {
  readonly box: PlanBox | null
  readonly cell: number
}) {
  if (box === null) return null
  return (
    <>
      {corners.map(([corner, fx, fy]) => (
        <View
          key={corner}
          position="absolute"
          l={(box.x + fx * box.w) * cell - HANDLE_SIZE / 2}
          t={(box.y + fy * box.h) * cell - HANDLE_SIZE / 2}
          w={HANDLE_SIZE}
          h={HANDLE_SIZE}
          rounded={shape.pill}
          bg="background"
          borderWidth={2}
          borderColor="primary"
        />
      ))}
    </>
  )
}

/**
 * The dragged item at its snapped place or size, with where it stands or
 * how large it is in metres; the only part of the plan a drag re-renders.
 */
function DragLayer({
  previewAtom,
  tables,
  elements,
  cell,
}: {
  readonly previewAtom: PrimitiveAtom<DragPreview | null>
  readonly tables: ReadonlyArray<PlanTable>
  readonly elements: ReadonlyArray<PlanCanvasElement>
  readonly cell: number
}) {
  const preview = useAtomValue(previewAtom)
  const { t } = useTranslation()
  const metres = useMetres()
  if (preview === null) return null
  const { box, item } = preview
  const table =
    item.kind === "table"
      ? tables.find((candidate) => candidate.id === item.id)
      : undefined
  const element =
    item.kind === "element"
      ? elements.find((candidate) => candidate.id === item.id)
      : undefined
  const tone: ItemTone = preview.overDrop ? "error" : "selected"
  return (
    <>
      {table === undefined ? null : (
        <PlanTableShape
          table={{ ...table, planW: box.w, planH: box.h }}
          box={box}
          cell={cell}
          tone={tone}
          label={table.name}
          faded={false}
        />
      )}
      {element === undefined ? null : (
        <PlanZone
          label={element.label ?? t("catalog.tablePlan.zone.untitled")}
          box={box}
          cell={cell}
          tone={tone}
          faded={false}
        />
      )}
      <View
        position="absolute"
        l={box.x * cell + (box.w * cell) / 2 - 80}
        t={box.y * cell - 36}
        w={160}
        items="center"
      >
        <View px={8} py={4} rounded={shape.pill} bg="invert">
          <Text
            color="invert-foreground"
            fontSize={fontSize.xs}
            lineHeight={fontSize.xs}
            numberOfLines={1}
          >
            {preview.mode === "move"
              ? t("catalog.tablePlan.position", {
                  x: metres(box.x),
                  y: metres(box.y),
                })
              : t("catalog.tablePlan.size", {
                  w: metres(box.w),
                  h: metres(box.h),
                })}
          </Text>
        </View>
      </View>
    </>
  )
}

/** The phone's strip that takes a table dropped on it off the plan, shown while one is dragged. */
function DropZone({
  previewAtom,
}: {
  readonly previewAtom: PrimitiveAtom<DragPreview | null>
}) {
  const preview = useAtomValue(previewAtom)
  const { t } = useTranslation()
  if (preview?.mode !== "move" || preview.item.kind !== "table") return null
  return (
    <View
      pointerEvents="none"
      position="absolute"
      l={12}
      r={12}
      b={12}
      h={DROP_ZONE_HEIGHT - 12}
      rounded={shape.card}
      borderWidth={2}
      borderStyle="dashed"
      borderColor={preview.overDrop ? "destructive" : "muted-foreground"}
      bg={preview.overDrop ? "destructive-10" : "background-70"}
      items="center"
      justify="center"
    >
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        color={preview.overDrop ? "destructive" : "muted-foreground"}
      >
        {t("catalog.tablePlan.dropToRemove")}
      </Text>
    </View>
  )
}
