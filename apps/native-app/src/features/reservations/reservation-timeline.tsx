import { formatTime } from "@payky/app-shared/format-date"
import type { Reservation } from "@payky/core/modules/reservation/reservation-types"
import type { DateString, TimeOfDay } from "@payky/core/modules/shared/schema"
import type { TableRow } from "@payky/core/modules/table/table"
import { set } from "date-fns"
import Lock from "lucide-react-native/icons/lock"
import { useRef, useState } from "react"
import {
  type GestureResponderEvent,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
} from "react-native"
import { Text, View, XStack, YStack } from "tamagui"
import { Icon } from "../../components/ui/icon.tsx"
import {
  type PressFillColors,
  pressFillClause,
  useFastTransition,
} from "../../components/ui/press-fill.tsx"
import {
  VerticalNavShell,
  VerticalNavTitle,
} from "../../components/vertical-nav.tsx"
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
  timelineFirstHour,
  timelineHourWidthIn,
  timelineScrollX,
  timelineSlotAt,
} from "./reservation-timeline.ts"

const rowHeight = control.md
const headerHeight = 24
const namesWidth = 96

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
 * earlier, one row per table in the tables' order and one for
 * the reservations with none, opened scrolled to now on today or to the
 * first reservation. Each is a block placed by its times and colored by
 * where it stands; a tap opens it, as its row in the day's list does, and
 * a tap on a row's free time starts a booking at that table and half hour
 * (reservation/0007). Nothing is dragged or resized here; a reservation is
 * changed on its screen. Two overlapping on one table are drawn over each other, and the
 * warnings above the timeline name them (reservation/0006).
 */
export function ReservationTimeline({
  day,
  reservations,
  tables,
  opens,
  now,
}: {
  readonly day: DateString
  readonly reservations: ReadonlyArray<Reservation>
  readonly tables: ReadonlyArray<TableRow>
  /** When the business opens that day, each opening's time (opening-hours/0002). */
  readonly opens: ReadonlyArray<TimeOfDay>
  readonly now: number
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const openDetail = useOpenDetail()
  const scrollRef = useRef<ScrollViewInstance>(null)
  // The scroll's own width, which a wide window's hours stretch to fill.
  const [viewport, setViewport] = useState(0)
  const drawn = reservations.filter(isDrawn)
  if (drawn.length === 0) return null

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
      reservations: drawn.filter(
        (reservation) => reservation.tableId === table.id
      ),
    })),
    ...(unassigned.length === 0
      ? []
      : [
          {
            id: "none",
            name: t("reservations.table.none"),
            reservations: unassigned,
          },
        ]),
  ]
  const firstHour = timelineFirstHour(
    bounds,
    drawn.map((reservation) => reservation.startAt),
    opens
  )
  const hours = Array.from(
    { length: 24 - firstHour },
    (_, index) => firstHour + index
  )
  const hourWidth = timelineHourWidthIn(viewport, hours.length)
  const scrollX = timelineScrollX({
    day: bounds,
    firstHour,
    now,
    firstStart: drawn[0]?.startAt,
    hourWidth,
  })

  return (
    <VerticalNavShell>
      <VerticalNavTitle role="heading">
        {t("reservations.timeline.title")}
      </VerticalNavTitle>
      <XStack pb={12}>
        <YStack w={namesWidth} shrink={0} pt={headerHeight} pl={16}>
          {rows.map((row) => (
            <View key={row.id} h={rowHeight} justify="center">
              <Text
                numberOfLines={1}
                fontSize={fontSize.sm}
                lineHeight={fontSize.sm}
                fontWeight={fontWeight.medium}
              >
                {row.name}
              </Text>
            </View>
          ))}
        </YStack>
        <ScrollView
          ref={scrollRef}
          horizontal
          style={{ flex: 1 }}
          onLayout={(event) => {
            setViewport(event.nativeEvent.layout.width)
            scrollRef.current?.scrollTo({ x: scrollX, animated: false })
          }}
        >
          <View w={hours.length * hourWidth}>
            <XStack h={headerHeight}>
              {hours.map((hour) => (
                <Text
                  key={hour}
                  w={hourWidth}
                  fontSize={fontSize.xs}
                  lineHeight={fontSize.xs}
                  color="muted-foreground"
                  fontVariant={["tabular-nums"]}
                >
                  {formatTime(set(dayStart, { hours: hour }), locale)}
                </Text>
              ))}
            </XStack>
            {rows.map((row) => (
              <View key={row.id} h={rowHeight}>
                {/* Free time under the blocks: a tap there starts a booking
                    at its half hour and table (reservation/0007). */}
                <Pressable
                  role="button"
                  aria-label={t("reservations.timeline.newAt", {
                    table: row.name,
                  })}
                  onPress={(event) =>
                    openDetail({
                      pathname: "/reservations/new",
                      params: {
                        kind: "booking",
                        startAt: String(
                          timelineSlotAt({
                            x: pressX(event),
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
          </View>
        </ScrollView>
      </XStack>
    </VerticalNavShell>
  )
}

/**
 * How far across its target a press landed: React Native's `locationX`, or,
 * on the web, where react-native-web hands the DOM event on, its `offsetX`.
 */
const pressX = ({ nativeEvent }: GestureResponderEvent): number => {
  if (Number.isFinite(nativeEvent.locationX)) return nativeEvent.locationX
  const offsetX: unknown = Reflect.get(nativeEvent, "offsetX")
  return typeof offsetX === "number" ? offsetX : 0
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

  return (
    <XStack
      position="absolute"
      t={4}
      b={4}
      l={left}
      w={width}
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
  )
}
