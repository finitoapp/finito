import { formatTime } from "@payky/app-shared/format-date"
import { useNow } from "@payky/app-shared/use-now"
import type { OpeningIntervals } from "@payky/core/modules/opening-hours/opening-hours-types"
import type { Reservation } from "@payky/core/modules/reservation/reservation-types"
import { type DateString, TimestampMs } from "@payky/core/modules/shared/schema"
import type { TableRow } from "@payky/core/modules/table/table"
import { set, startOfMinute } from "date-fns"
import Lock from "lucide-react-native/icons/lock"
import Plus from "lucide-react-native/icons/plus"
import { useRef, useState } from "react"
import {
  type PointerEvent,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
} from "react-native"
import { Text, View, XStack, YStack } from "tamagui"
import { Section } from "../../components/section.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import {
  type PressFillColors,
  pressFillClause,
  useFastTransition,
} from "../../components/ui/press-fill.tsx"
import { VerticalNavShell } from "../../components/vertical-nav.tsx"
import { usePathnameSelect } from "../../core/current-pathname.ts"
import { isDetailOf, useMasterPane } from "../../core/master-pane.ts"
import { useOpenDetail } from "../../hooks/use-open-detail.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import type { ThemeColor } from "../../theme/themes.ts"
import { control, fontSize, fontWeight, shape } from "../../theme/tokens.ts"
import { dayBounds } from "./reservation-day.ts"
import { bookingBadge } from "./reservation-status.ts"
import {
  timelineBlock,
  timelineClosedSpans,
  timelineFirstHour,
  timelineHourWidthIn,
  timelineScrollX,
  timelineSlotAt,
  timelineX,
} from "./reservation-timeline.ts"

const rowHeight = control.md
const headerHeight = 28
const namesWidth = 112
/** How far an hour's line reaches up into the header, under its label. */
const hourTick = 6

/** A block's look by where it stands: a booking by its state, a block apart. */
type Tone = "pending" | "upcoming" | "seated" | "over" | "block"

const tones = {
  pending: { rest: "primary-20", pressed: "primary-30", text: "color" },
  upcoming: {
    rest: "primary",
    pressed: "primary-pressed",
    text: "primary-foreground",
  },
  seated: { rest: "success-30", pressed: "success-10", text: "color" },
  over: {
    rest: "neutral-soft",
    pressed: "surface-raised",
    text: "muted-foreground",
  },
  block: { rest: "surface-raised", pressed: "neutral-soft", text: "color" },
} as const satisfies Record<
  Tone,
  PressFillColors & { readonly text: ThemeColor }
>

const toneOf = (reservation: Reservation): Tone =>
  reservation.kind === "block"
    ? "block"
    : reservation.approval === "pending"
      ? "pending"
      : reservation.visit === "upcoming" || reservation.visit === "seated"
        ? reservation.visit
        : "over"

/** Whether the timeline draws it: a rejected or canceled booking holds no table. */
const isDrawn = (reservation: Reservation): boolean =>
  reservation.kind === "block" ||
  (reservation.approval !== "rejected" && reservation.approval !== "canceled")

/**
 * The day's reservations across its hours on a wide window
 * (reservation/0003), from 08:00 or the day's opening, whichever is
 * earlier, one row per table in the tables' order, its seats under its
 * name, and one for the reservations with none, or for every one while
 * there is no table, opened scrolled to now on today or to the first
 * reservation; drawn on a day with none too, so one can start there. A grid marks the hours and half hours,
 * the hours the business is closed are shaded, and on today a line marks
 * now. Each reservation is a block placed by its times and colored by where
 * it stands; a tap opens it, as its row in the day's list does, and a tap on
 * a row's free time starts a booking at that table and half hour, which a
 * pointer over it marks (reservation/0007). Nothing is dragged or resized
 * here; a reservation is changed on its screen. Two overlapping on one table
 * are drawn over each other, and the warnings above the timeline name them
 * (reservation/0006).
 */
export function ReservationTimeline({
  day,
  reservations,
  tables,
  intervals,
  now,
}: {
  readonly day: DateString
  readonly reservations: ReadonlyArray<Reservation>
  readonly tables: ReadonlyArray<TableRow>
  /**
   * The day's opening intervals (opening-hours/0002), or null while the
   * opening hours are switched off, which shades nothing.
   */
  readonly intervals: OpeningIntervals | null
  readonly now: number
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const openDetail = useOpenDetail()
  const scrollRef = useRef<ScrollViewInstance>(null)
  // The scroll's own width, which a wide window's hours stretch to fill;
  // 0 until measured. The day opened beside a detail is mounted afresh
  // (navigation/0004), so its hours are drawn only once measured, never at
  // the least width first, and it is scrolled once, when they are.
  const [viewport, setViewport] = useState(0)
  const scrolled = useRef(false)
  // The free half hour under a mouse pointer, by its row and index.
  const [hover, setHover] = useState<{
    readonly row: string
    readonly slot: number
  } | null>(null)
  const drawn = reservations.filter(isDrawn)

  const bounds = dayBounds(day)
  const dayStart = new Date(bounds.from)
  const tableIds = new Set(tables.map((table) => table.id))
  const unassigned = drawn.filter(
    (reservation) =>
      reservation.tableId === null || !tableIds.has(reservation.tableId)
  )
  const rows = [
    ...tables.map((table) => ({
      id: table.id,
      name: table.name,
      seatCount: table.seatCount,
      reservations: drawn.filter(
        (reservation) => reservation.tableId === table.id
      ),
    })),
    // A booking needs a row to start in even before there is any table.
    ...(unassigned.length === 0 && tables.length > 0
      ? []
      : [
          {
            id: "none",
            name: t("reservations.table.none"),
            seatCount: null,
            reservations: unassigned,
          },
        ]),
  ]
  const firstHour = timelineFirstHour(
    bounds,
    drawn.map((reservation) => reservation.startAt),
    intervals?.map((interval) => interval.opens)
  )
  const hours = Array.from(
    { length: 24 - firstHour },
    (_, index) => firstHour + index
  )
  const hourWidth = timelineHourWidthIn(viewport, hours.length)
  const halfHour = hourWidth / 2
  const closed =
    intervals === null
      ? []
      : timelineClosedSpans(intervals, firstHour, hourWidth)
  const hoverAt = (row: string, event: PointerEvent) => {
    if (Reflect.get(event.nativeEvent, "pointerType") !== "mouse") return
    const slot = Math.min(
      hours.length * 2 - 1,
      Math.max(0, Math.floor(eventX(event) / halfHour))
    )
    setHover((last) =>
      last?.row === row && last.slot === slot ? last : { row, slot }
    )
  }
  const scrollX = timelineScrollX({
    day: bounds,
    firstHour,
    now,
    firstStart: drawn[0]?.startAt,
    hourWidth,
  })

  return (
    <Section title={t("reservations.timeline.title")}>
      <VerticalNavShell>
        <XStack pt={8} pb={12}>
          <YStack w={namesWidth} shrink={0} pt={headerHeight}>
            {rows.map((row, index) => (
              <View
                key={row.id}
                h={rowHeight}
                justify="center"
                gap={2}
                pl={16}
                pr={8}
              >
                <Text
                  numberOfLines={1}
                  fontSize={fontSize.sm}
                  lineHeight={fontSize.sm}
                  fontWeight={fontWeight.medium}
                  color={row.id === "none" ? "muted-foreground" : "color"}
                >
                  {row.name}
                </Text>
                {row.seatCount === null ? null : (
                  <Text
                    numberOfLines={1}
                    fontSize={fontSize.xs}
                    lineHeight={fontSize.xs}
                    color="muted-foreground"
                  >
                    {t("tables.seatCount", { value: row.seatCount })}
                  </Text>
                )}
                {index === rows.length - 1 ? null : <RowRule inset={16} />}
              </View>
            ))}
          </YStack>
          <ScrollView
            ref={scrollRef}
            horizontal
            style={{ flex: 1 }}
            onLayout={(event) => {
              // A tab hidden under Activity measures 0; keep the last width.
              const width = event.nativeEvent.layout.width
              if (width > 0) setViewport(width)
            }}
          >
            {viewport === 0 ? null : (
              <View
                w={hours.length * hourWidth}
                onLayout={() => {
                  if (scrolled.current) return
                  scrolled.current = true
                  scrollRef.current?.scrollTo({ x: scrollX, animated: false })
                }}
              >
                {/* Under everything: the closed hours, then the grid. */}
                {closed.map((span) => (
                  <View
                    key={span.left}
                    position="absolute"
                    t={headerHeight}
                    b={0}
                    l={span.left}
                    w={span.width}
                    bg="neutral-soft"
                    pointerEvents="none"
                  />
                ))}
                {hours.map((hour, index) => (
                  <GridLine
                    key={hour}
                    left={index * hourWidth}
                    top={headerHeight - hourTick}
                    color="card-ring"
                  />
                ))}
                {hours.map((hour, index) => (
                  <GridLine
                    key={hour}
                    left={index * hourWidth + halfHour}
                    top={headerHeight}
                    color="neutral-soft"
                  />
                ))}
                <XStack h={headerHeight - hourTick} items="center">
                  {hours.map((hour) => (
                    <Text
                      key={hour}
                      w={hourWidth}
                      pl={6}
                      numberOfLines={1}
                      fontSize={fontSize.xs}
                      lineHeight={fontSize.xs}
                      color="muted-foreground"
                      fontVariant={["tabular-nums"]}
                    >
                      {formatTime(set(dayStart, { hours: hour }), locale)}
                    </Text>
                  ))}
                </XStack>
                <View h={hourTick} />
                {rows.map((row, index) => (
                  <View key={row.id} h={rowHeight}>
                    {index === rows.length - 1 ? null : <RowRule inset={0} />}
                    {hover?.row === row.id ? (
                      <View
                        position="absolute"
                        t={4}
                        b={4}
                        l={hover.slot * halfHour + 1}
                        w={halfHour - 2}
                        items="center"
                        justify="center"
                        rounded={shape.control}
                        bg="accent"
                        pointerEvents="none"
                      >
                        <Icon icon={Plus} size={16} color="accent-foreground" />
                      </View>
                    ) : null}
                    {/* Free time under the blocks: a tap there starts a booking
                    at its half hour and table (reservation/0007). */}
                    <Pressable
                      role="button"
                      aria-label={t("reservations.timeline.newAt", {
                        table: row.name,
                      })}
                      onPointerMove={(event) => hoverAt(row.id, event)}
                      onHoverOut={() => setHover(null)}
                      onPress={(event) =>
                        openDetail({
                          pathname: "/reservations/new",
                          params: {
                            kind: "booking",
                            startAt: String(
                              timelineSlotAt({
                                x: eventX(event),
                                day: bounds,
                                firstHour,
                                hourWidth,
                              })
                            ),
                            ...(row.id === "none" ? {} : { tableId: row.id }),
                          },
                        })
                      }
                      style={[StyleSheet.absoluteFill, { cursor: "pointer" }]}
                    />
                    {row.reservations.map((reservation) => (
                      <TimelineBlock
                        key={reservation.id}
                        reservation={reservation}
                        {...timelineBlock(
                          reservation,
                          bounds,
                          firstHour,
                          hourWidth
                        )}
                      />
                    ))}
                  </View>
                ))}
                <NowLine
                  day={bounds}
                  firstHour={firstHour}
                  hourWidth={hourWidth}
                />
              </View>
            )}
          </ScrollView>
        </XStack>
      </VerticalNavShell>
    </Section>
  )
}

/**
 * How far across its target a press or a pointer landed: React Native's
 * `locationX`, or its `offsetX`, which a pointer event has and, on the web,
 * the DOM event react-native-web hands on for a press.
 */
const eventX = ({ nativeEvent }: { readonly nativeEvent: object }): number => {
  for (const key of ["locationX", "offsetX"]) {
    const x: unknown = Reflect.get(nativeEvent, key)
    if (typeof x === "number" && Number.isFinite(x)) return x
  }
  return 0
}

/** A line of the grid, from `top` down through every row. */
function GridLine({
  left,
  top,
  color,
}: {
  readonly left: number
  readonly top: number
  readonly color: ThemeColor
}) {
  return (
    <View
      position="absolute"
      t={top}
      b={0}
      l={left}
      w={1}
      bg={color}
      pointerEvents="none"
    />
  )
}

/** The line between a row and the next, from `inset` px in. */
function RowRule({ inset }: { readonly inset: number }) {
  return (
    <View
      position="absolute"
      b={0}
      l={inset}
      r={0}
      h={1}
      bg="neutral-soft"
      pointerEvents="none"
    />
  )
}

/**
 * Now on the timeline, while it shows today: a line through the rows from a
 * dot in the header, moved each minute.
 */
function NowLine({
  day,
  firstHour,
  hourWidth,
}: {
  readonly day: { readonly from: TimestampMs; readonly to: TimestampMs }
  readonly firstHour: number
  readonly hourWidth: number
}) {
  const now = useNow([
    TimestampMs(startOfMinute(Date.now()).getTime() + 60_000),
  ]).getTime()
  if (now < day.from || now >= day.to) return null
  const left = timelineX(now, day, firstHour, hourWidth)
  return (
    <>
      <View
        position="absolute"
        t={headerHeight - hourTick}
        b={0}
        l={left - 1}
        w={2}
        bg="destructive"
        pointerEvents="none"
      />
      <View
        position="absolute"
        t={headerHeight - hourTick - 4}
        l={left - 4}
        w={8}
        h={8}
        rounded={4}
        bg="destructive"
        pointerEvents="none"
      />
    </>
  )
}

function TimelineBlock({
  reservation,
  left,
  width,
}: {
  readonly reservation: Reservation
  readonly left: number
  readonly width: number
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const openDetail = useOpenDetail()
  const transition = useFastTransition()
  const href = `/reservations/${reservation.id}`
  // The one open over the day (navigation/0011) reads as selected, in the
  // text's color with the background's text, whatever its state's fill.
  const masterPane = useMasterPane()
  const open = usePathnameSelect(
    (pathname) => masterPane !== null && isDetailOf(pathname, href)
  )
  const tone = tones[toneOf(reservation)]
  const text = open ? "background" : tone.text
  const label =
    reservation.kind === "booking"
      ? `${reservation.name} · ${reservation.partySize}`
      : reservation.name
  const status =
    reservation.kind === "booking"
      ? t(bookingBadge(reservation).labelKey)
      : t("reservations.kind.block")
  const when = `${formatTime(new Date(reservation.startAt), locale)}–${formatTime(new Date(reservation.endAt), locale)}`

  // Placed by a still frame: the fill's transition, CSS's `all` on the web,
  // would otherwise slide the block as the hours change width.
  return (
    <View position="absolute" t={4} b={4} l={left} w={width}>
      <XStack
        flex={1}
        items="center"
        gap={4}
        px={8}
        overflow="hidden"
        rounded={shape.control}
        bg={open ? "color" : pressFillClause(tone)}
        transition={transition}
        cursor="web:pointer"
        role="link"
        aria-label={[reservation.name, when, status].join(", ")}
        onPress={() => openDetail(href)}
      >
        <YStack flex={1} minW={0} gap={2}>
          <XStack items="center" gap={4}>
            {reservation.kind === "block" ? (
              <Icon icon={Lock} size={12} color={text} />
            ) : null}
            <Text
              flex={1}
              minW={0}
              numberOfLines={1}
              fontSize={fontSize.xs}
              lineHeight={fontSize.xs}
              fontWeight={fontWeight.medium}
              color={text}
            >
              {label}
            </Text>
          </XStack>
          <Text
            numberOfLines={1}
            fontSize={fontSize.xs}
            lineHeight={fontSize.xs}
            color={text}
            opacity={0.75}
            fontVariant={["tabular-nums"]}
          >
            {when}
          </Text>
        </YStack>
      </XStack>
    </View>
  )
}
