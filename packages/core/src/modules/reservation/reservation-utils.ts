import { addDays, format, isEqual, isSameDay, startOfDay } from "date-fns"

import type { OpeningHoursData } from "../opening-hours/opening-hours-types.ts"
import { openingHoursOn } from "../opening-hours/opening-hours-utils.ts"
import { dateToDateString } from "../shared/date-string-utils.ts"
import type { PositiveInteger, TimestampMs } from "../shared/schema.ts"
import type { TableId } from "../table/table-types.ts"
import {
  type Reservation,
  type ReservationBooking,
  type ReservationId,
  ReservationSchema,
} from "./reservation-types.ts"

/**
 * How long a new reservation lasts until the merchant changes it.
 * ponytail: one constant for every business; a setting when a merchant asks.
 */
export const defaultReservationMinutes = 120

/**
 * A query row as a `Reservation`, or `null` for one this version cannot read,
 * such as a kind or a status a newer version wrote, or a row whose columns
 * have not all synced yet. Such a row is left out, never thrown on.
 */
export const decodeReservation = (row: unknown): Reservation | null => {
  const decoded = ReservationSchema.safeParse(row)
  return decoded.success ? decoded.data : null
}

/** Query rows as reservations, those `decodeReservation` cannot read left out. */
export const decodeReservations = (
  rows: ReadonlyArray<unknown>
): ReadonlyArray<Reservation> =>
  rows.flatMap((row) => {
    const reservation = decodeReservation(row)
    return reservation === null ? [] : [reservation]
  })

/**
 * Whether the reservation still holds its table: a block always does, a
 * booking until it is rejected or canceled.
 */
const holdsTable = (reservation: Reservation): boolean =>
  reservation.kind === "block" ||
  (reservation.approval !== "rejected" && reservation.approval !== "canceled")

/** What the screens warn of; nothing refuses it (reservation/0006). */
export type ReservationIssue =
  | {
      /** Two reservations hold one table at once; ends that touch do not. */
      readonly type: "overlap"
      readonly tableId: TableId
      readonly reservationIds: readonly [ReservationId, ReservationId]
    }
  | {
      /** A booking for more guests than its table seats. */
      readonly type: "tooManyGuests"
      readonly reservationId: ReservationId
      readonly tableId: TableId
      readonly partySize: PositiveInteger
      readonly seatCount: PositiveInteger
    }
  | {
      /**
       * An approved booking, not over yet and not seated, with no table,
       * where the business has tables.
       */
      readonly type: "noTable"
      readonly reservationId: ReservationId
    }
  | {
      /** A reservation that does not fit the opening hours of its day. */
      readonly type: "outsideOpeningHours"
      readonly reservationId: ReservationId
    }

/**
 * The issues among `reservations` (reservation/0006): overlaps on a table,
 * blocks included; a party larger than its table's `seatCount`, never with
 * an unknown count; an approved, upcoming booking not over by `now` without a
 * table, while `tables` holds any; and one outside `openingHours`
 * (`outsideOpeningHours`), unless they are `null`, unknown or switched off. A
 * rejected or canceled booking holds no table and raises none.
 */
export const reservationIssues = ({
  reservations,
  tables,
  openingHours,
  now,
}: {
  readonly reservations: ReadonlyArray<Reservation>
  readonly tables: ReadonlyArray<{
    readonly id: TableId
    readonly seatCount: PositiveInteger | null
  }>
  readonly openingHours: OpeningHoursData | null
  readonly now: TimestampMs
}): ReadonlyArray<ReservationIssue> => {
  const held = reservations.filter(holdsTable)
  const seatCounts = new Map(tables.map((table) => [table.id, table.seatCount]))

  const overlaps = held.flatMap((first, index) =>
    held.slice(index + 1).flatMap(
      (second): Array<ReservationIssue> =>
        first.tableId !== null &&
        first.tableId === second.tableId &&
        first.startAt < second.endAt &&
        second.startAt < first.endAt
          ? [
              {
                type: "overlap",
                tableId: first.tableId,
                reservationIds: [first.id, second.id],
              },
            ]
          : []
    )
  )

  const bookingIssues = held.flatMap((reservation): Array<ReservationIssue> => {
    if (reservation.kind !== "booking") return []
    if (reservation.tableId === null)
      return tables.length > 0 &&
        reservation.approval === "approved" &&
        reservation.visit === "upcoming" &&
        reservation.endAt > now
        ? [{ type: "noTable", reservationId: reservation.id }]
        : []
    const seatCount = seatCounts.get(reservation.tableId) ?? null
    return seatCount !== null && reservation.partySize > seatCount
      ? [
          {
            type: "tooManyGuests",
            reservationId: reservation.id,
            tableId: reservation.tableId,
            partySize: reservation.partySize,
            seatCount,
          },
        ]
      : []
  })

  const outside =
    openingHours === null
      ? []
      : held.flatMap(
          (reservation): Array<ReservationIssue> =>
            outsideOpeningHours(reservation, openingHours)
              ? [{ type: "outsideOpeningHours", reservationId: reservation.id }]
              : []
        )

  return [...overlaps, ...bookingIssues, ...outside]
}

/**
 * Whether the reservation does not fit inside one of the opening intervals of
 * the day it starts on (`openingHoursOn`), on the device's clock. Opening
 * intervals never cross midnight, so one that ends after the next midnight is
 * always outside; one ending exactly then fits an interval closing `24:00`.
 */
export const outsideOpeningHours = (
  reservation: Pick<Reservation, "startAt" | "endAt">,
  hours: OpeningHoursData
): boolean => {
  const start = new Date(reservation.startAt)
  const end = new Date(reservation.endAt)
  const opens = format(start, "HH:mm")
  const closes = isSameDay(start, end)
    ? format(end, "HH:mm")
    : isEqual(end, startOfDay(addDays(start, 1)))
      ? "24:00"
      : null
  if (closes === null) return true
  return !openingHoursOn(dateToDateString(start), hours).intervals.some(
    (interval) => interval.opens <= opens && closes <= interval.closes
  )
}

/**
 * Per table, the earliest booking not over by `now` that still stands: not
 * rejected, canceled, completed or a no-show; a seated one does. For home's
 * tables grid.
 */
export const nextReservationByTable = (
  reservations: ReadonlyArray<Reservation>,
  now: TimestampMs
): ReadonlyMap<TableId, ReservationBooking> => {
  const next = new Map<TableId, ReservationBooking>()
  for (const reservation of reservations) {
    if (
      reservation.kind !== "booking" ||
      reservation.tableId === null ||
      reservation.endAt <= now ||
      !holdsTable(reservation) ||
      reservation.visit === "completed" ||
      reservation.visit === "noShow"
    )
      continue
    const current = next.get(reservation.tableId)
    if (current === undefined || reservation.startAt < current.startAt)
      next.set(reservation.tableId, reservation)
  }
  return next
}

/**
 * The tables another reservation than `exceptId` holds at some point of
 * `[startAt, endAt)`, each by the earliest one holding it then, for the
 * table picker (reservation/0007). Touching ends do not hold a table; a
 * rejected or canceled booking holds none. A taken table stays pickable:
 * an overlap is a warning, never refused (reservation/0006).
 */
export const tablesTakenDuring = (
  reservations: ReadonlyArray<Reservation>,
  during: { readonly startAt: number; readonly endAt: number },
  exceptId: ReservationId | null
): ReadonlyMap<TableId, Reservation> => {
  const taken = new Map<TableId, Reservation>()
  const byStart = reservations.toSorted((a, b) => a.startAt - b.startAt)
  for (const reservation of byStart) {
    if (
      reservation.id === exceptId ||
      reservation.tableId === null ||
      !holdsTable(reservation) ||
      reservation.startAt >= during.endAt ||
      reservation.endAt <= during.startAt ||
      taken.has(reservation.tableId)
    )
      continue
    taken.set(reservation.tableId, reservation)
  }
  return taken
}
