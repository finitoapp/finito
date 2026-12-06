import {
  chairPositions,
  type PlanPoint,
  type PlanSize,
  type PlanTable,
} from "@payky/core/modules/area/area-plan-utils"
import type { TableShape } from "@payky/core/modules/table/table-types"
import Scan from "lucide-react-native/icons/scan"
import ZoomIn from "lucide-react-native/icons/zoom-in"
import ZoomOut from "lucide-react-native/icons/zoom-out"
import { StyleSheet } from "react-native"
import Svg, { Circle, Defs, Pattern, Rect } from "react-native-svg"
import { type GetProps, Text, useTheme, View, XStack } from "tamagui"
import { Button } from "../../components/ui/button.tsx"
import { useTranslation } from "../../hooks/use-translation.ts"
import { edge, fontSize, shape } from "../../theme/tokens.ts"

/*
 * An area's floor plan drawn in views sized in pixels, `cell` px to a plan
 * cell (catalog/0014): the pieces the plan editor's canvas and home's plan
 * of an area (navigation/0018) both draw, each placed by its caller. The
 * room on its grid, a zone, a table's chairs and surface, and the zoom.
 * Settings' small previews draw the same plan in SVG (`plan-drawing.tsx`),
 * scaled by its view box rather than measured.
 */

type PlanBox = PlanPoint & PlanSize

/**
 * The floor and its walls, with a dot at every cell's corner once cells are
 * big enough to tell apart. The pattern's id names its size: two plans
 * mounted at once on the web share one document, where `url(#id)` finds the
 * first pattern of that id.
 */
export function PlanRoomFloor({
  width,
  height,
  cell,
}: {
  readonly width: number
  readonly height: number
  readonly cell: number
}) {
  const theme = useTheme()
  const patternId = `plan-dots-${Math.round(cell * 100)}`
  return (
    <>
      <View position="absolute" t={0} l={0} w={width} h={height} bg="card" />
      {cell < 6 ? null : (
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          <Defs>
            <Pattern
              id={patternId}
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
          <Rect width={width} height={height} fill={`url(#${patternId})`} />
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

/** A zone: a dashed rectangle with its label; the editor restyles it by its tone. */
export function PlanZone({
  label,
  box,
  cell,
  ...frameProps
}: Omit<GetProps<typeof View>, "children"> & {
  /** User-entered, or the untitled zone's name. */
  readonly label: string
  readonly box: PlanBox
  readonly cell: number
}) {
  return (
    <View
      position="absolute"
      l={box.x * cell}
      t={box.y * cell}
      w={box.w * cell}
      h={box.h * cell}
      rounded={4}
      bg="muted-50"
      borderWidth={1.5}
      borderStyle="dashed"
      borderColor="muted-foreground"
      items="center"
      justify="center"
      {...frameProps}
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

/** A table's chairs (`chairPositions`), placed from the top left corner of its box of `size` cells. */
export function PlanChairs({
  table,
  size,
  cell,
}: {
  readonly table: Pick<PlanTable, "shape" | "seatCount">
  readonly size: PlanSize
  readonly cell: number
}) {
  const chairSize = Math.max(4, cell * 0.6)
  return (
    <>
      {chairPositions(table.shape, size, table.seatCount).map((chair) => (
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
    </>
  )
}

/**
 * Where a table's surface stands in its box of `size` cells, in px from the
 * box's top left corner: the whole box with rounded corners, or for a round
 * table the circle its box holds, centred.
 */
export const planSurfaceFrame = (
  tableShape: TableShape | null,
  size: PlanSize,
  cell: number
) => {
  const width = size.w * cell
  const height = size.h * cell
  if (tableShape !== "round")
    return {
      l: 0,
      t: 0,
      w: width,
      h: height,
      rounded: Math.min(8, cell * 0.3),
    }
  const diameter = Math.min(width, height)
  return {
    l: (width - diameter) / 2,
    t: (height - diameter) / 2,
    w: diameter,
    h: diameter,
    rounded: shape.pill,
  }
}

/**
 * A label short enough for a table `width` px wide: the whole name, or its
 * last word ("10" of "Stůl 10") when the name would not fit.
 */
// ponytail: guesses a name's width from its length; measure text if names clip.
export const fittingLabel = (name: string, width: number): string =>
  name.length * 7 <= width - 4 ? name : (name.split(/\s+/u).at(-1) ?? name)

/**
 * Zoom out, the zoom in percent, zoom in and fit (`steps[…] === 1`), on a
 * pill the caller places over its plan.
 */
export function PlanZoomControls({
  zoom,
  steps,
  onZoom,
  ...frameProps
}: Omit<GetProps<typeof XStack>, "children"> & {
  readonly zoom: number
  /** Ascending; 1 fits the room to the plan's box. */
  readonly steps: ReadonlyArray<number>
  readonly onZoom: (zoom: number) => void
}) {
  const { t } = useTranslation()
  const index = steps.indexOf(zoom)
  const zoomTo = (next: number | undefined) => {
    if (next !== undefined) onZoom(next)
  }
  return (
    <XStack
      items="center"
      gap={2}
      p={2}
      rounded={shape.pill}
      bg="card"
      {...edge("block")}
      {...frameProps}
    >
      <Button
        variant="ghost"
        size="icon-sm"
        iconStart={ZoomOut}
        aria-label={t("catalog.tablePlan.zoom.out")}
        disabled={index <= 0}
        onPress={() => zoomTo(steps[index - 1])}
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
        disabled={index >= steps.length - 1}
        onPress={() => zoomTo(steps[index + 1])}
      />
      <Button
        variant="ghost"
        size="icon-sm"
        iconStart={Scan}
        aria-label={t("catalog.tablePlan.zoom.fit")}
        onPress={() => onZoom(1)}
      />
    </XStack>
  )
}
