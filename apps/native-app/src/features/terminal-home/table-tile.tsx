import type { LucideIcon } from "lucide-react-native"
import CalendarClock from "lucide-react-native/icons/calendar-clock"
import Copy from "lucide-react-native/icons/copy"
import Users from "lucide-react-native/icons/users"
import { memo } from "react"
import { Pressable } from "react-native"
import { Text, View, XStack, YStack } from "tamagui"
import { Badge } from "../../components/ui/badge.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import type { PressFillColors } from "../../components/ui/press-fill.tsx"
import type { ThemeColor } from "../../theme/themes.ts"
import {
  edge,
  edgeWidth,
  fontSize,
  fontWeight,
  shape,
} from "../../theme/tokens.ts"
import type { DetailTone, TableDisplay, TableTone } from "./table-display.ts"

/** A tile's least height (design/0007); a row of tiles grows together. */
export const tableTileMinHeight = 96

/**
 * The fill is the state (navigation/0016): a free table is its block edge
 * alone, an occupied one the gold, one being paid the info tone. Each takes
 * a deeper fill under the finger.
 */
export const tableFills = {
  free: { rest: "transparent", pressed: "neutral-soft" },
  occupied: { rest: "occupied", pressed: "occupied-pressed" },
  paying: { rest: "paying", pressed: "paying-pressed" },
} as const satisfies Record<TableTone, PressFillColors>

/** A detail line's color; a reservation that stands or is near is bolder. */
export const detailColors = {
  muted: "muted-foreground",
  warning: "warning",
  danger: "overdue",
  reservation: "color",
  reservationPending: "muted-foreground",
  soon: "accent-text",
} as const satisfies Record<DetailTone, ThemeColor>

export const detailWeights = {
  muted: fontWeight.normal,
  warning: fontWeight.bold,
  danger: fontWeight.bold,
  reservation: fontWeight.semibold,
  reservationPending: fontWeight.normal,
  soon: fontWeight.bold,
} as const satisfies Record<DetailTone, string>

/**
 * One table on home's grid, drawn from its `TableDisplay` and nothing else:
 * its name (truncated, never the amount), a badge for a payment under way
 * or several bills, the amount and one detail line. A selected tile (the
 * table a wide window's panel shows) takes a ring in the ink, laid over its
 * edge so nothing moves. Its fill snaps on under the finger, as a list
 * row's (design/0004): a grid holds dozens. A press and a long press are
 * the caller's (`useTableActions`), handed the display, so a tile whose
 * display has not changed (`cachedTableDisplay`) skips home's clock tick.
 */
export const TableTile = memo(function TableTile({
  display,
  selected,
  onPress,
  onLongPress,
}: {
  readonly display: TableDisplay
  readonly selected: boolean
  readonly onPress: (display: TableDisplay) => void
  readonly onLongPress: (display: TableDisplay) => void
}) {
  const free = display.tone === "free"
  return (
    // An unlabeled wrapper carries the testID, as on web (e2e/AGENTS.md).
    <View testID="table-tile" grow={1}>
      {/*
       * React Native's Pressable, not a Tamagui press: on the web Tamagui
       * calls `onLongPress` on every click, so each tap opened the table's
       * sheet behind the bill it opened.
       */}
      <Pressable
        role="button"
        aria-label={display.accessibilityLabel}
        aria-selected={selected}
        onPress={() => onPress(display)}
        onLongPress={() => onLongPress(display)}
        style={growStyle}
      >
        {({ pressed }) => (
          <YStack
            grow={1}
            minH={tableTileMinHeight}
            px={12}
            py={10}
            gap={8}
            justify="space-between"
            rounded={shape.card}
            {...edge("block")}
            borderColor={free ? "border-subtle" : "transparent"}
            bg={
              pressed
                ? tableFills[display.tone].pressed
                : tableFills[display.tone].rest
            }
            cursor="web:pointer"
          >
            <XStack items="center" justify="space-between" gap={4}>
              <Text
                shrink={1}
                minW={0}
                numberOfLines={1}
                fontSize={fontSize.base}
                lineHeight={fontSize.base}
                fontWeight={free ? fontWeight.semibold : fontWeight.bold}
                color={free ? "muted-foreground" : "color"}
              >
                {display.name}
              </Text>
              {display.badge === undefined ||
              display.badgeLabel === undefined ? null : display.badge.kind ===
                "bills" ? (
                <Badge
                  variant="ghost"
                  bg="surface-raised"
                  icon={Copy}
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
            </XStack>
            <YStack gap={2}>
              {display.amount === undefined ? null : (
                <Text
                  fontSize={fontSize.lg}
                  lineHeight={fontSize.lg}
                  fontWeight={fontWeight.bold}
                  fontVariant={["tabular-nums"]}
                >
                  {display.amount}
                </Text>
              )}
              {display.detail === undefined ? null : (
                <DetailLine
                  text={display.detail}
                  tone={display.detailTone}
                  icon={
                    display.detailIcon === undefined
                      ? undefined
                      : display.detailIcon === "seats"
                        ? Users
                        : CalendarClock
                  }
                />
              )}
              {display.reservation === undefined ? null : (
                <DetailLine
                  text={display.reservation.text}
                  tone={display.reservation.tone}
                  icon={CalendarClock}
                />
              )}
            </YStack>
            {selected ? <SelectedRing /> : null}
          </YStack>
        )}
      </Pressable>
    </View>
  )
})

const growStyle = { flexGrow: 1 } as const

/** One `xs` line of a tile, in its tone, after an optional icon. */
function DetailLine({
  text,
  tone,
  icon,
}: {
  readonly text: string
  readonly tone: DetailTone
  readonly icon: LucideIcon | undefined
}) {
  return (
    <XStack items="center" gap={4}>
      {icon === undefined ? null : (
        <Icon icon={icon} size={12} color={detailColors[tone]} />
      )}
      <Text
        shrink={1}
        minW={0}
        numberOfLines={1}
        fontSize={fontSize.xs}
        lineHeight={fontSize.xs}
        fontWeight={detailWeights[tone]}
        fontVariant={["tabular-nums"]}
        color={detailColors[tone]}
      >
        {text}
      </Text>
    </XStack>
  )
}

/** A selected tile's 2 dp ring in the ink, over its edge. */
function SelectedRing() {
  return (
    <View
      position="absolute"
      t={-edgeWidth}
      l={-edgeWidth}
      r={-edgeWidth}
      b={-edgeWidth}
      rounded={shape.card}
      borderWidth={2}
      borderColor="color"
      pointerEvents="none"
    />
  )
}
