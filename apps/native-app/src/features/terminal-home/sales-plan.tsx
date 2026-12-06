import type { AreaRow } from "@payky/core/modules/area/area"
import { tableSize } from "@payky/core/modules/area/area-plan-utils"
import { areaElementsQuery } from "@payky/core/modules/area/area-queries"
import type { TableRow } from "@payky/core/modules/table/table"
import type { TableId } from "@payky/core/modules/table/table-types"
import CalendarClock from "lucide-react-native/icons/calendar-clock"
import LayoutGrid from "lucide-react-native/icons/layout-grid"
import MapIcon from "lucide-react-native/icons/map"
import Users from "lucide-react-native/icons/users"
import { memo, Suspense, useRef, useState } from "react"
import { Pressable, ScrollView, type ScrollViewInstance } from "react-native"
import { Text, View, XStack, YStack } from "tamagui"
import { Section } from "../../components/section.tsx"
import { Badge } from "../../components/ui/badge.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import { Tabs, TabsList, TabsTrigger } from "../../components/ui/tabs.tsx"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import type { ThemeColor } from "../../theme/themes.ts"
import { edge, fontSize, fontWeight, shape } from "../../theme/tokens.ts"
import {
  fittingLabel,
  PlanChairs,
  PlanRoomFloor,
  PlanZone,
  PlanZoomControls,
  planSurfaceFrame,
} from "../shared/floor-plan.tsx"
import {
  fitCell,
  PLAN_MARGIN,
  SALES_PLAN_ZOOMS,
  zoomedOffset,
} from "./plan-viewport.ts"
import { standsOnPlan, type TablesView } from "./sales-areas.ts"
import type { DetailTone, TableDisplay } from "./table-display.ts"
import {
  detailColors,
  detailWeights,
  TableTile,
  tableFills,
} from "./table-tile.tsx"
import type { TableActions } from "./use-table-actions.ts"

/** An unplaced table's tile in the row under the plan. */
const unplacedTileWidth = 120

/**
 * A plan table's fills: its tile's, but a free table stands on the room's
 * white as the neutral fill within its edge.
 */
const planFills = {
  ...tableFills,
  free: { rest: "neutral-soft", pressed: "surface-raised" },
} as const

const views = [
  { value: "grid", icon: LayoutGrid, label: "home.sales.view.grid" },
  { value: "plan", icon: MapIcon, label: "home.sales.view.plan" },
] as const

/**
 * Grid or plan for the one area a chip shows, while one of its tables has a
 * place on its plan (`planSection`, navigation/0018): the kit's segmented
 * Tabs, as home's mode switch, with an icon a side.
 */
export function TablesViewSwitch({
  value,
  onChange,
}: {
  readonly value: TablesView
  readonly onChange: (value: TablesView) => void
}) {
  const { t } = useTranslation()
  return (
    <Tabs value={value} onValueChange={onChange}>
      <TabsList w={88} aria-label={t("home.sales.view")}>
        {views.map((view) => (
          <TabsTrigger
            key={view.value}
            value={view.value}
            aria-label={t(view.label)}
          >
            <Icon
              icon={view.icon}
              size={16}
              color={
                value === view.value ? "primary-foreground" : "tabs-trigger"
              }
            />
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}

interface SalesPlanProps {
  readonly area: AreaRow
  /** The area's tables, placed or not. */
  readonly tables: ReadonlyArray<TableRow>
  readonly displays: ReadonlyMap<TableId, TableDisplay>
  readonly selectedTableId: TableId | null
  readonly actions: Pick<TableActions, "press" | "longPress">
  readonly wide: boolean
}

/**
 * Home's plan of an area (navigation/0018) in place of its grid: the room,
 * its zones and its placed tables drawn as their tiles are, fitted to the
 * space left and zoomed by steps, and the area's unplaced tables as tiles
 * in a row under it, so every table still sells.
 */
export function SalesPlan(props: SalesPlanProps) {
  const { t } = useTranslation()
  const { tables, displays, selectedTableId, actions, wide } = props
  // Unplaced, or placed past the walls of a room made smaller since.
  const onPlan = standsOnPlan(props.area)
  const unplaced = tables.filter((table) => !onPlan(table))
  return (
    <YStack flex={1} minW={0} gap={16} pb={wide ? 0 : 12}>
      <View
        flex={1}
        minH={0}
        rounded={shape.card}
        overflow="hidden"
        bg="neutral-soft"
        {...edge("block")}
      >
        {/* A chip switched to another area loads its zones here, not
            behind the whole screen's loading view. */}
        <Suspense fallback={null}>
          {/* Another area's plan starts fitted, as one never zoomed. */}
          <PlanViewport key={props.area.id} {...props} />
        </Suspense>
      </View>
      {unplaced.length === 0 ? null : (
        <Section title={t("home.sales.plan.unplaced")}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8 }}
          >
            {unplaced.map((table) => {
              const display = displays.get(table.id)
              if (display === undefined) return null
              return (
                <View key={table.id} w={unplacedTileWidth}>
                  <TableTile
                    display={display}
                    selected={selectedTableId === table.id}
                    onPress={actions.press}
                    onLongPress={actions.longPress}
                  />
                </View>
              )
            })}
          </ScrollView>
        </Section>
      )}
    </YStack>
  )
}

/**
 * The plan in its box. Zoomed in, it pans by scrolling: a vertical scroll
 * view around a horizontal one, so the pan never touches React state and a
 * table's press is the scroll view's to cancel, as on the grid. A new zoom
 * keeps the middle of the box in place, scrolled to once the bigger plan is
 * laid out.
 */
function PlanViewport({
  area,
  tables,
  displays,
  selectedTableId,
  actions,
}: SalesPlanProps) {
  const { t } = useTranslation()
  const elements = useEvoluQuery(areaElementsQuery(area.id)).data
  const [view, setView] = useState({ w: 0, h: 0 })
  const [zoom, setZoom] = useState<number>(1)
  const vertical = useRef<ScrollViewInstance>(null)
  const horizontal = useRef<ScrollViewInstance>(null)
  const offset = useRef({ x: 0, y: 0 })
  const pending = useRef<{ x: number; y: number } | null>(null)

  const cell = fitCell(view, area) * zoom
  const contentW = (area.planWidth + 2 * PLAN_MARGIN) * cell
  const contentH = (area.planHeight + 2 * PLAN_MARGIN) * cell

  const zoomTo = (next: number) => {
    const scale = next / zoom
    pending.current = {
      x: zoomedOffset({
        offset: offset.current.x,
        view: view.w,
        from: contentW,
        to: contentW * scale,
      }),
      y: zoomedOffset({
        offset: offset.current.y,
        view: view.h,
        from: contentH,
        to: contentH * scale,
      }),
    }
    setZoom(next)
  }

  return (
    <>
      <ScrollView
        ref={vertical}
        style={{ flex: 1 }}
        // The horizontal scroll view grows to this height, as a scroll view
        // does, and centres the plan in it.
        contentContainerStyle={{ minHeight: view.h }}
        scrollEventThrottle={16}
        onScroll={(event) => {
          offset.current.y = event.nativeEvent.contentOffset.y
        }}
        onLayout={(event) => {
          const { width, height } = event.nativeEvent.layout
          if (width !== view.w || height !== view.h)
            setView({ w: width, h: height })
        }}
      >
        <ScrollView
          ref={horizontal}
          horizontal
          contentContainerStyle={{
            minWidth: view.w,
            justifyContent: "center",
            alignItems: "center",
          }}
          scrollEventThrottle={16}
          onScroll={(event) => {
            offset.current.x = event.nativeEvent.contentOffset.x
          }}
        >
          {cell === 0 ? null : (
            <View
              w={contentW}
              h={contentH}
              onLayout={() => {
                const target = pending.current
                if (target === null) return
                pending.current = null
                offset.current = target
                horizontal.current?.scrollTo({ x: target.x, animated: false })
                vertical.current?.scrollTo({ y: target.y, animated: false })
              }}
            >
              <View
                position="absolute"
                l={PLAN_MARGIN * cell}
                t={PLAN_MARGIN * cell}
                w={area.planWidth * cell}
                h={area.planHeight * cell}
              >
                <PlanRoomFloor
                  width={area.planWidth * cell}
                  height={area.planHeight * cell}
                  cell={cell}
                />
                {elements.map((element) => (
                  <PlanZone
                    key={element.id}
                    aria-hidden
                    label={
                      element.label ?? t("catalog.tablePlan.zone.untitled")
                    }
                    box={{
                      x: element.planX,
                      y: element.planY,
                      w: element.planW,
                      h: element.planH,
                    }}
                    cell={cell}
                  />
                ))}
                {tables.filter(standsOnPlan(area)).map((table) => {
                  const display = displays.get(table.id)
                  if (display === undefined) return null
                  return (
                    <PlanTable
                      key={table.id}
                      table={table}
                      display={display}
                      cell={cell}
                      selected={selectedTableId === table.id}
                      onPress={actions.press}
                      onLongPress={actions.longPress}
                    />
                  )
                })}
              </View>
            </View>
          )}
        </ScrollView>
      </ScrollView>
      <PlanZoomControls
        position="absolute"
        b={8}
        r={8}
        zoom={zoom}
        steps={SALES_PLAN_ZOOMS}
        onZoom={zoomTo}
      />
    </>
  )
}

/** A line of a plan table under its name. */
interface FaceLine {
  readonly key: string
  readonly text: string
  readonly color: ThemeColor
  readonly weight: (typeof detailWeights)[DetailTone]
  readonly icon?: typeof Users
}

const lineOf = (key: string, text: string, tone: DetailTone): FaceLine => ({
  key,
  text,
  color: detailColors[tone],
  weight: detailWeights[tone],
})

/** The type scale's `sm` and `xs` line heights (design/0007), and the gap between lines. */
const NAME_LINE = 18
const LINE = 15
const LINE_GAP = 1
/** Roughly an `xs` character's width, px. */
// ponytail: guesses a line's width from its length, as `fittingLabel` does.
const CHAR = 6

/**
 * One placed table as its tile reads it (navigation/0018): the tile's fill
 * for its state, its name, then its amount, short detail and a reservation
 * of an occupied table, as many as the table is big enough for at this
 * zoom; its badge on the corner and, selected, the tile's ring. A press and
 * a long press are the tile's (`useTableActions`), through React Native's
 * Pressable, as on the tile.
 */
const PlanTable = memo(function PlanTable({
  table,
  display,
  cell,
  selected,
  onPress,
  onLongPress,
}: {
  readonly table: TableRow & { readonly planX: number; readonly planY: number }
  readonly display: TableDisplay
  readonly cell: number
  readonly selected: boolean
  readonly onPress: (display: TableDisplay) => void
  readonly onLongPress: (display: TableDisplay) => void
}) {
  const size = tableSize(table)
  const surface = planSurfaceFrame(table.shape, size, cell)
  const free = display.tone === "free"
  // A circle's text keeps to the square inside it.
  const inset = table.shape === "round" ? 0.75 : 1
  const textWidth = surface.w * inset - 6
  const candidates: ReadonlyArray<FaceLine> = [
    ...(display.amount === undefined
      ? []
      : [
          {
            key: "amount",
            text: display.amount,
            color: "color" as const,
            weight: fontWeight.bold,
          },
        ]),
    ...(display.detailShort === undefined
      ? []
      : [
          {
            ...lineOf("detail", display.detailShort, display.detailTone),
            icon:
              display.detailIcon === undefined
                ? undefined
                : display.detailIcon === "seats"
                  ? Users
                  : CalendarClock,
          },
        ]),
    ...(display.reservation === undefined
      ? []
      : [
          lineOf(
            "reservation",
            display.reservation.short,
            display.reservation.tone
          ),
        ]),
  ]
  const room = surface.h * inset - 4 - NAME_LINE
  const lines = candidates
    .filter(
      (line) =>
        (line.text.length + (line.icon === undefined ? 0 : 2)) * CHAR <=
        textWidth
    )
    .slice(0, Math.max(0, Math.floor(room / (LINE + LINE_GAP))))
  const width = size.w * cell
  return (
    // An unlabeled wrapper carries the testID, as the tile's does.
    <View
      testID="plan-table"
      position="absolute"
      l={table.planX * cell}
      t={table.planY * cell}
      w={width}
      h={size.h * cell}
    >
      <PlanChairs table={table} size={size} cell={cell} />
      <Pressable
        role="button"
        aria-label={display.accessibilityLabel}
        aria-selected={selected}
        onPress={() => onPress(display)}
        onLongPress={() => onLongPress(display)}
        style={{
          position: "absolute",
          left: surface.l,
          top: surface.t,
          width: surface.w,
          height: surface.h,
        }}
      >
        {({ pressed }) => (
          <YStack
            flex={1}
            items="center"
            justify="center"
            gap={LINE_GAP}
            overflow="hidden"
            rounded={surface.rounded}
            {...edge("block")}
            borderColor={free ? "border-subtle" : "transparent"}
            bg={
              pressed
                ? planFills[display.tone].pressed
                : planFills[display.tone].rest
            }
            cursor="web:pointer"
          >
            <Text
              numberOfLines={1}
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              fontWeight={free ? fontWeight.semibold : fontWeight.bold}
              color={free ? "muted-foreground" : "color"}
            >
              {fittingLabel(display.name, textWidth)}
            </Text>
            {lines.map((line) => (
              <XStack key={line.key} items="center" gap={2}>
                {line.icon === undefined ? null : (
                  <Icon icon={line.icon} size={10} color={line.color} />
                )}
                <Text
                  numberOfLines={1}
                  fontSize={fontSize.xs}
                  lineHeight={fontSize.xs}
                  fontWeight={line.weight}
                  fontVariant={["tabular-nums"]}
                  color={line.color}
                >
                  {line.text}
                </Text>
              </XStack>
            ))}
          </YStack>
        )}
      </Pressable>
      {selected ? (
        <View
          pointerEvents="none"
          position="absolute"
          l={surface.l - 4}
          t={surface.t - 4}
          w={surface.w + 8}
          h={surface.h + 8}
          rounded={table.shape === "round" ? shape.pill : surface.rounded + 4}
          borderWidth={2}
          borderColor="color"
        />
      ) : null}
      {display.badge === undefined ||
      display.badgeLabel === undefined ? null : (
        <View
          pointerEvents="none"
          position="absolute"
          t={surface.t - 8}
          r={width - surface.l - surface.w - 8}
        >
          {display.badge.kind === "bills" ? (
            <Badge
              variant="ghost"
              bg="color"
              labelColor="background"
              label={display.badgeLabel}
            />
          ) : (
            <Badge
              variant="ghost"
              bg="info"
              labelColor="on-info"
              label={display.badgeLabel}
            />
          )}
        </View>
      )}
    </View>
  )
})
