import {
  chairPositions,
  type PlanElement,
  type PlanRoom,
  type PlanTable,
  tableSize,
} from "@payky/core/modules/area/area-plan-utils"
import type { TableShape } from "@payky/core/modules/table/table-types"
import type { LucideIcon } from "lucide-react-native"
import CircleIcon from "lucide-react-native/icons/circle"
import RectangleHorizontal from "lucide-react-native/icons/rectangle-horizontal"
import Square from "lucide-react-native/icons/square"
import Svg, { Circle, G, Rect } from "react-native-svg"
import { useTheme, View } from "tamagui"

/*
 * The floor plan drawn small, in plan cells (catalog/0014): an SVG whose
 * user unit is one cell, so a table's stored place and size are its
 * coordinates as they are. Fills of the theme's colors, so it reads in
 * light and dark.
 */

/** A chair's radius, in cells. */
const CHAIR_RADIUS = 0.35

/** The room left around a drawing for the chairs half a cell past a table's edge. */
const CHAIR_ROOM = 1

/** A line's width, in cells. */
const STROKE = 0.12

/**
 * A table's shape as an icon, wherever one stands for it: a table's row,
 * the plan editor's shape toggle, presets and unplaced tables. A null shape
 * is square.
 */
export const tableShapeIcons = {
  square: Square,
  round: CircleIcon,
  rect: RectangleHorizontal,
} as const satisfies Record<TableShape, LucideIcon>

type DrawnTable = Pick<PlanTable, "shape" | "seatCount" | "planW" | "planH">

/**
 * A table and its chairs with its box's top left corner at `x`, `y`: its
 * size from `tableSize`, its chairs from `chairPositions`, as the editor's
 * canvas (`plan-canvas.tsx`) draws it. The canvas draws its own in views
 * sized in pixels, each carrying a label, a tone and a touch target: the two
 * share the geometry, not the drawing, which in SVG there would mean
 * rewriting the canvas's touch handling and drag layer.
 */
function PlanTableShape({
  table,
  x,
  y,
}: {
  readonly table: DrawnTable
  readonly x: number
  readonly y: number
}) {
  const theme = useTheme()
  const size = tableSize(table)
  const surface = {
    fill: theme["primary-20"]?.val,
    stroke: theme.primary?.val,
    strokeWidth: STROKE,
  }
  return (
    <G transform={`translate(${x} ${y})`}>
      {chairPositions(table.shape, size, table.seatCount).map((chair) => (
        <Circle
          key={`${chair.x} ${chair.y}`}
          cx={chair.x}
          cy={chair.y}
          r={CHAIR_RADIUS}
          fill={theme["muted-foreground"]?.val}
          opacity={0.6}
        />
      ))}
      {table.shape === "round" ? (
        <Circle
          cx={size.w / 2}
          cy={size.h / 2}
          r={Math.min(size.w, size.h) / 2}
          {...surface}
        />
      ) : (
        <Rect width={size.w} height={size.h} rx={0.4} {...surface} />
      )}
    </G>
  )
}

/** One table of `shape` at its default size, its chairs around it, for a shape's choice card. */
export function TableShapeDrawing({
  shape,
  seatCount,
}: {
  readonly shape: TableShape
  readonly seatCount: number
}) {
  const table = { shape, seatCount, planW: null, planH: null }
  const { w, h } = tableSize(table)
  return (
    <Svg
      width={64}
      height={48}
      viewBox={`${-CHAIR_ROOM} ${-CHAIR_ROOM} ${w + 2 * CHAIR_ROOM} ${h + 2 * CHAIR_ROOM}`}
    >
      <PlanTableShape table={table} x={0} y={0} />
    </Svg>
  )
}

/**
 * An area's plan, read only: the room, its elements and its placed tables
 * with their chairs, fitted into a box 200 high.
 */
export function AreaPlanPreview({
  area,
  tables,
  elements,
}: {
  readonly area: PlanRoom
  readonly tables: ReadonlyArray<
    DrawnTable & Pick<PlanTable, "id" | "planX" | "planY">
  >
  readonly elements: ReadonlyArray<PlanElement>
}) {
  const theme = useTheme()
  return (
    <View h={200} aria-hidden>
      <Svg
        width="100%"
        height="100%"
        viewBox={`${-CHAIR_ROOM} ${-CHAIR_ROOM} ${area.planWidth + 2 * CHAIR_ROOM} ${area.planHeight + 2 * CHAIR_ROOM}`}
      >
        <Rect
          width={area.planWidth}
          height={area.planHeight}
          rx={0.3}
          fill={theme.background?.val}
          stroke={theme["border-control"]?.val}
          strokeWidth={STROKE}
        />
        {elements.map((element) => (
          <Rect
            key={element.id}
            x={element.planX}
            y={element.planY}
            width={element.planW}
            height={element.planH}
            rx={0.3}
            fill={theme["neutral-soft"]?.val}
          />
        ))}
        {tables.map((table) =>
          table.planX === null || table.planY === null ? null : (
            <PlanTableShape
              key={table.id}
              table={table}
              x={table.planX}
              y={table.planY}
            />
          )
        )}
      </Svg>
    </View>
  )
}
