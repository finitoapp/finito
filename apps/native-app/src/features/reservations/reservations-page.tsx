import type { OwnerId } from "@evolu/common"
import { formatDateTime, formatTime } from "@payky/app-shared/format-date"
import { nextMidnight, useNow } from "@payky/app-shared/use-now"
import { openingHoursOn } from "@payky/core/modules/opening-hours/opening-hours-utils"
import {
  pendingReservationsQuery,
  reservationsBetweenQuery,
} from "@payky/core/modules/reservation/reservation-queries"
import type {
  Reservation,
  ReservationBooking,
  ReservationId,
} from "@payky/core/modules/reservation/reservation-types"
import {
  decodeReservations,
  type ReservationIssue,
  reservationIssues,
} from "@payky/core/modules/reservation/reservation-utils"
import { dateToDateString } from "@payky/core/modules/shared/date-string-utils"
import {
  type DateString,
  DateStringSchema,
} from "@payky/core/modules/shared/schema"
import { tablesQuery } from "@payky/core/modules/table/table-queries"
import type { TableId } from "@payky/core/modules/table/table-types"
import { Redirect, router, useLocalSearchParams } from "expo-router"
import { atom, useAtom, useAtomValue, useSetAtom } from "jotai"
import CalendarClock from "lucide-react-native/icons/calendar-clock"
import ChevronLeft from "lucide-react-native/icons/chevron-left"
import ChevronRight from "lucide-react-native/icons/chevron-right"
import Lock from "lucide-react-native/icons/lock"
import Plus from "lucide-react-native/icons/plus"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { Suspense, useDeferredValue, useEffect, useState } from "react"
import { useWindowDimensions } from "react-native"
import { Text, XStack, YStack } from "tamagui"
import { reservationOwnerAtom } from "../../atoms/reservation.ts"
import { DateField } from "../../components/date-time-field"
import { EmptyState } from "../../components/empty-state.tsx"
import { FadeHeader } from "../../components/fade-header.tsx"
import { ListSkeleton } from "../../components/list-skeleton.tsx"
import {
  MenuBarSpacer,
  menuSidebarMinWidth,
} from "../../components/menu-nav.tsx"
import { Screen } from "../../components/screen.tsx"
import { Section } from "../../components/section.tsx"
import { Badge } from "../../components/ui/badge.tsx"
import { Button } from "../../components/ui/button.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import {
  VerticalNav,
  VerticalNavRow,
  VerticalNavShell,
} from "../../components/vertical-nav.tsx"
import { useWideWindow } from "../../components/web-column.tsx"
import { useMasterPane } from "../../core/master-pane.ts"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { useFeatureEnabled } from "../../hooks/use-feature-enabled.ts"
import { useOpenDetail } from "../../hooks/use-open-detail.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"
import { formatIntervals } from "../shared/format-opening-intervals.ts"
import { RejectDialog } from "./reject-dialog.tsx"
import { dayBounds, defaultStartAt, shiftDay } from "./reservation-day.ts"
import {
  bookingBadge,
  quickActionFaces,
  type ReservationQuickAction,
  reservationQuickActions,
} from "./reservation-status.ts"
import { ReservationTimeline } from "./reservation-timeline.tsx"
import { useOpeningHours } from "./use-opening-hours.ts"
import { useReservationStatus } from "./use-reservation-status.ts"

/**
 * The day the tab shows, `null` for today on the device's clock, mirrored
 * from its URL for the master pane on a wide window, which draws the day
 * again under a reservation open over it (navigation/0011) and has no URL
 * of its own.
 */
const selectedDayAtom = atom<DateString | null>(null)

/** The day bar's width beside the buttons on a wide window, at most and at least. */
const rowDayBarWidth = { max: 480, min: 360 } as const

/** The side column beside the timeline: a phone's width, as its rows are. */
const asideWidth = 400

/** The space between the day's cards, half a screen's. */
const cardGap = 12

/**
 * How the day is laid out. `column` on a phone and a narrow window: the
 * lists, then the timeline from the rail's width. `spread` on a wide window,
 * also under a reservation open in a dialog over it (navigation/0011): the
 * timeline across the window beside a side column of what needs a look, what
 * waits for approval and the day's list.
 */
type DayLayout = "column" | "spread"

const useDayLayout = (): DayLayout => (useWideWindow() ? "spread" : "column")

/**
 * The Reservations tab, Finito only (reservation/0003, navigation/0009): one
 * day's reservations by start, the bookings waiting for approval on any day
 * ahead, and what needs a look, each written under the account's
 * reservation owner. A tab's root screen, so no Back, with the bar under
 * it, and only while the account's reservations switch is on (settings/0009);
 * off, or in a demo account, which never syncs (demo-data/0001), it sends the
 * user home.
 */
export function ReservationsPage() {
  const masterPane = useMasterPane()
  if (!useFeatureEnabled("reservationEnabled")) return <Redirect href="/" />
  return masterPane === null ? <RoutedReservations /> : <MirroredReservations />
}

/**
 * The tab's own screen: the day in its URL (`?day=yyyy-MM-dd`, none for
 * today), so a reload or a link shows the same day.
 */
function RoutedReservations() {
  const params = useLocalSearchParams<{ day?: string }>()
  const day = DateStringSchema.safeParse(params.day).data ?? null
  const mirror = useSetAtom(selectedDayAtom)
  useEffect(() => mirror(day), [day, mirror])
  return (
    <Reservations
      selectedDay={day}
      onSelectDay={(next) => router.setParams({ day: next ?? undefined })}
    />
  )
}

/** The day again in the master pane, as the tab's screen shows it. */
function MirroredReservations() {
  const [day, setDay] = useAtom(selectedDayAtom)
  return <Reservations selectedDay={day} onSelectDay={setDay} />
}

function Reservations({
  selectedDay,
  onSelectDay,
}: {
  /** `null` for today. */
  readonly selectedDay: DateString | null
  readonly onSelectDay: (day: DateString | null) => void
}) {
  const { t } = useTranslation()
  const openDetail = useOpenDetail()
  const owner = useAtomValue(reservationOwnerAtom)
  // Ticks at midnight: the tab stays mounted, so today has to move on.
  const today = dateToDateString(useNow((at) => [nextMidnight(at)]))
  const day = selectedDay ?? today
  // The day shown stays until the next one's reservations load.
  const shownDay = useDeferredValue(day)
  const shownToday = useDeferredValue(today)
  const layout = useDayLayout()

  const create = (kind: "booking" | "block") =>
    openDetail({
      pathname: "/reservations/new",
      params: { kind, startAt: String(defaultStartAt(day, new Date())) },
    })

  const dayBar = (
    <>
      <DayBar
        day={day}
        today={today}
        onChange={(next) => onSelectDay(next === today ? null : next)}
      />
      <Suspense fallback={null}>
        <DayOpeningHours day={day} />
      </Suspense>
    </>
  )
  // Each button takes half the row on a phone, its own width beside the day.
  const buttonFlex = layout === "column" ? { flex: 1 } : {}
  const buttons = (
    <XStack gap={8}>
      <Button
        {...buttonFlex}
        iconStart={Plus}
        label={t("reservations.new")}
        onPress={() => create("booking")}
      />
      <Button
        {...buttonFlex}
        variant="secondary"
        iconStart={Lock}
        label={t("reservations.newBlock")}
        onPress={() => create("block")}
      />
    </XStack>
  )

  return (
    <Screen footer={<MenuBarSpacer />}>
      {/* On a wide window the rail marks the tab, and the day takes the room. */}
      {layout === "spread" ? null : (
        <FadeHeader title={t("reservations.title")} startAddon={null} />
      )}
      {layout === "column" ? (
        <>
          {dayBar}
          {buttons}
        </>
      ) : (
        <XStack items="center" justify="space-between" flexWrap="wrap" gap={16}>
          <YStack
            flex={1}
            minW={rowDayBarWidth.min}
            maxW={rowDayBarWidth.max}
            gap={8}
          >
            {dayBar}
          </YStack>
          {buttons}
        </XStack>
      )}
      <Suspense fallback={<ListSkeleton rows={3} />}>
        <DayReservations
          owner={owner.id}
          day={shownDay}
          today={shownToday}
          layout={layout}
        />
      </Suspense>
    </Screen>
  )
}

/** The day shown: back and forth by a day, any day picked, or today. */
function DayBar({
  day,
  today,
  onChange,
}: {
  readonly day: DateString
  readonly today: DateString
  readonly onChange: (day: DateString) => void
}) {
  const { t } = useTranslation()
  return (
    <XStack items="center" gap={4}>
      <Button
        variant="ghost"
        size="icon"
        iconStart={ChevronLeft}
        aria-label={t("reservations.day.previous")}
        onPress={() => onChange(shiftDay(day, -1))}
      />
      <YStack flex={1} minW={0}>
        <DateField
          value={day}
          label={t("reservations.day.pick")}
          onChange={(next) => {
            if (next !== null) onChange(next)
          }}
        />
      </YStack>
      <Button
        variant="ghost"
        size="icon"
        iconStart={ChevronRight}
        aria-label={t("reservations.day.next")}
        onPress={() => onChange(shiftDay(day, 1))}
      />
      <Button
        variant="secondary"
        label={t("reservations.day.today")}
        disabled={day === today}
        onPress={() => onChange(today)}
      />
    </XStack>
  )
}

/**
 * The day's opening hours under the day bar, or that the business is closed
 * that day (`openingHoursOn`); nothing while the hours are switched off or
 * not set.
 */
function DayOpeningHours({ day }: { readonly day: DateString }) {
  const { t } = useTranslation()
  const openingHours = useOpeningHours()
  if (openingHours === null) return null
  const { intervals } = openingHoursOn(day, openingHours)
  return (
    <Text
      text="center"
      fontSize={fontSize.sm}
      lineHeight={fontSize.sm}
      color="muted-foreground"
    >
      {intervals.length === 0
        ? t("reservations.day.closed")
        : t("reservations.day.open", { hours: formatIntervals(intervals) })}
    </Text>
  )
}

function DayReservations({
  owner,
  day,
  today,
  layout,
}: {
  readonly owner: OwnerId
  readonly day: DateString
  readonly today: DateString
  readonly layout: DayLayout
}) {
  const { t } = useTranslation()
  const { from, to } = dayBounds(day)
  const dayQuery = reservationsBetweenQuery(owner, from, to)
  // Read from today's midnight, so the query stays one all day; the ones
  // already over are left out below, as `now` passes their end.
  const pendingQuery = pendingReservationsQuery(owner, dayBounds(today).from)
  usePreloadEvoluQueries([dayQuery, pendingQuery, tablesQuery])
  // Before the reads below suspend, so the hours load with the day.
  const openingHours = useOpeningHours()
  const reservations = decodeReservations(useEvoluQuery(dayQuery).data)
  const pendingRows = decodeReservations(useEvoluQuery(pendingQuery).data)
  const tables = useEvoluQuery(tablesQuery).data
  // Renders again when a reservation ends: a booking without a table stops
  // warning, a pending one leaves the list.
  const now = useNow(
    [...reservations, ...pendingRows].map((reservation) => reservation.endAt)
  ).getTime()
  const [rejecting, setRejecting] = useState<ReservationBooking | null>(null)
  // The timeline from the width at which the rail replaces the bar.
  const wide = useWindowDimensions().width >= menuSidebarMinWidth

  const tableNames = new Map(tables.map((table) => [table.id, table.name]))
  const pending = pendingRows.filter(
    (reservation): reservation is ReservationBooking =>
      reservation.kind === "booking" && reservation.endAt > now
  )
  const issues = reservationIssues({ reservations, tables, openingHours, now })

  const issueList =
    issues.length === 0 ? null : (
      <IssueList
        issues={issues}
        reservations={reservations}
        tableNames={tableNames}
      />
    )
  const pendingList =
    pending.length === 0 ? null : (
      <ReservationList
        title={t("reservations.pending.title")}
        reservations={pending}
        tableNames={tableNames}
        withDate
        onReject={setRejecting}
      />
    )
  const timeline = wide ? (
    <ReservationTimeline
      key={day}
      day={day}
      reservations={reservations}
      tables={tables}
      intervals={
        openingHours === null
          ? null
          : openingHoursOn(day, openingHours).intervals
      }
      now={now}
    />
  ) : null
  const dayList =
    reservations.length === 0 ? (
      <EmptyState
        icon={CalendarClock}
        description={t("reservations.day.empty")}
      />
    ) : (
      <ReservationList
        title={t("reservations.day.title")}
        reservations={reservations}
        tableNames={tableNames}
        onReject={setRejecting}
      />
    )
  const rejectDialog = (
    <RejectDialog booking={rejecting} onClose={() => setRejecting(null)} />
  )

  if (layout === "column")
    return (
      <>
        <YStack gap={cardGap}>
          {issueList}
          {pendingList}
          {timeline}
          {dayList}
        </YStack>
        {rejectDialog}
      </>
    )
  return (
    <>
      <XStack items="flex-start" gap={cardGap}>
        <YStack flex={1} minW={0}>
          {timeline}
        </YStack>
        <YStack w={asideWidth} shrink={0} gap={cardGap}>
          {issueList}
          {pendingList}
          {dayList}
        </YStack>
      </XStack>
      {rejectDialog}
    </>
  )
}

/**
 * What needs a look on the day (reservation/0006), one line each, opening
 * the reservation it names (an overlap's earlier one).
 */
function IssueList({
  issues,
  reservations,
  tableNames,
}: {
  readonly issues: ReadonlyArray<ReservationIssue>
  readonly reservations: ReadonlyArray<Reservation>
  readonly tableNames: ReadonlyMap<TableId, string>
}) {
  const { t } = useTranslation()
  const names = new Map(reservations.map((r) => [r.id, r.name]))
  const name = (id: ReservationId) => names.get(id) ?? ""
  const table = (id: TableId) => tableNames.get(id) ?? ""
  const issueText = (
    issue: ReservationIssue
  ): { readonly reservationId: string; readonly text: string } => {
    switch (issue.type) {
      case "overlap":
        return {
          reservationId: issue.reservationIds[0],
          text: t("reservations.issue.overlap", {
            table: table(issue.tableId),
            first: name(issue.reservationIds[0]),
            second: name(issue.reservationIds[1]),
          }),
        }
      case "tooManyGuests":
        return {
          reservationId: issue.reservationId,
          text: t("reservations.issue.tooManyGuests", {
            name: name(issue.reservationId),
            table: table(issue.tableId),
            partySize: issue.partySize,
            seatCount: issue.seatCount,
          }),
        }
      case "noTable":
        return {
          reservationId: issue.reservationId,
          text: t("reservations.issue.noTable", {
            name: name(issue.reservationId),
          }),
        }
      case "outsideOpeningHours":
        return {
          reservationId: issue.reservationId,
          text: t("reservations.issue.outsideOpeningHours", {
            name: name(issue.reservationId),
          }),
        }
    }
  }
  return (
    <VerticalNav
      title={t("reservations.issues.title")}
      items={issues.map((issue, index) => {
        const { reservationId, text } = issueText(issue)
        return {
          kind: "link",
          id: `${issue.type}-${index}`,
          href: `/reservations/${reservationId}`,
          icon: <Icon icon={TriangleAlert} size={20} color="warning" />,
          label: text,
        }
      })}
    />
  )
}

/**
 * Reservations by start, each opening its screen, a booking with the one
 * step its state offers under it (`reservationQuickActions`).
 */
function ReservationList({
  title,
  reservations,
  tableNames,
  withDate = false,
  onReject,
}: {
  readonly title: string
  readonly reservations: ReadonlyArray<Reservation>
  readonly tableNames: ReadonlyMap<TableId, string>
  /** Each row says its day too, for a list of several days. */
  readonly withDate?: boolean
  readonly onReject: (booking: ReservationBooking) => void
}) {
  return (
    <Section title={title}>
      <VerticalNavShell>
        {reservations.map((reservation, index) => (
          <ReservationRow
            key={reservation.id}
            first={index === 0}
            reservation={reservation}
            table={
              reservation.tableId === null
                ? null
                : (tableNames.get(reservation.tableId) ?? null)
            }
            withDate={withDate}
            onReject={onReject}
          />
        ))}
      </VerticalNavShell>
    </Section>
  )
}

function ReservationRow({
  first,
  reservation,
  table,
  withDate,
  onReject,
}: {
  /** The list's first row: no rule above it. */
  readonly first: boolean
  readonly reservation: Reservation
  readonly table: string | null
  readonly withDate: boolean
  readonly onReject: (booking: ReservationBooking) => void
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const booking = reservation.kind === "booking" ? reservation : null
  const start = new Date(reservation.startAt)
  const when = `${withDate ? formatDateTime(start, locale) : formatTime(start, locale)}–${formatTime(new Date(reservation.endAt), locale)}`
  const badge = booking === null ? blockBadge : bookingBadge(booking)
  const details = [
    when,
    table ?? t("reservations.table.none"),
    ...(booking === null
      ? []
      : [t("reservations.guests", { value: booking.partySize })]),
  ].join(" · ")

  return (
    <YStack>
      <VerticalNavRow
        item={{
          kind: "link",
          id: reservation.id,
          href: `/reservations/${reservation.id}`,
          accessibilityLabel: [
            reservation.name,
            details,
            t(badge.labelKey),
          ].join(", "),
          label: (
            <YStack gap={4}>
              <XStack items="center" gap={8}>
                <Text
                  flex={1}
                  minW={0}
                  numberOfLines={1}
                  fontSize={fontSize.sm}
                  lineHeight={fontSize.sm}
                  fontWeight={fontWeight.medium}
                >
                  {reservation.name}
                </Text>
                <Badge
                  variant={badge.variant}
                  label={t(badge.labelKey)}
                  {...(booking === null ? { icon: Lock } : {})}
                />
              </XStack>
              <Text
                numberOfLines={1}
                fontSize={fontSize.xs}
                lineHeight={fontSize.xs}
                color="muted-foreground"
              >
                {details}
              </Text>
            </YStack>
          ),
        }}
        first={first}
      />
      {booking === null ? null : (
        <QuickActions booking={booking} onReject={onReject} />
      )}
    </YStack>
  )
}

const blockBadge = {
  labelKey: "reservations.kind.block",
  variant: "outline",
} as const

/** The steps a booking's state offers, under its row; nothing when it has none. */
function QuickActions({
  booking,
  onReject,
}: {
  readonly booking: ReservationBooking
  readonly onReject: (booking: ReservationBooking) => void
}) {
  const { t } = useTranslation()
  const { setApproval, setVisit } = useReservationStatus()
  const actions = reservationQuickActions(booking)
  if (actions.length === 0) return null
  const steps = {
    approve: () => void setApproval(booking, "approved", null),
    reject: () => onReject(booking),
    seat: () => void setVisit(booking, "seated"),
    noShow: () => void setVisit(booking, "noShow"),
    complete: () => void setVisit(booking, "completed"),
  } satisfies Record<ReservationQuickAction, () => void>
  return (
    <XStack gap={8} px={16} pb={12}>
      {actions.map((action) => (
        <Button
          key={action}
          size="sm"
          variant={quickActionFaces[action].variant}
          label={t(quickActionFaces[action].labelKey)}
          onPress={steps[action]}
        />
      ))}
    </XStack>
  )
}
