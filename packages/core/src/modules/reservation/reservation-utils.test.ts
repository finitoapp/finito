import { describe, expect, test } from "vitest"
import {
  ClosingTimeSchema,
  closedWeek,
  type OpeningHoursData,
} from "../opening-hours/opening-hours-types.ts"
import { createRowId } from "../shared/evolu-utils.ts"
import {
  DateStringSchema,
  NonEmptyString255,
  PositiveInteger,
  TimeOfDaySchema,
  TimestampMs,
} from "../shared/schema.ts"
import type {
  Reservation,
  ReservationBlock,
  ReservationBooking,
} from "./reservation-types.ts"
import {
  decodeReservation,
  nextReservationByTable,
  outsideOpeningHours,
  reservationIssues,
  tablesTakenDuring,
} from "./reservation-utils.ts"

// The device's clock: the core suite runs in Europe/Prague.
// 2026-12-01 is a Tuesday.
const at = (hour: number, minute = 0, day = 1) =>
  TimestampMs(new Date(2026, 11, day, hour, minute).getTime())

const terrace = createRowId<"Table">()
const bar = createRowId<"Table">()
const tables = [
  { id: terrace, seatCount: PositiveInteger(4) },
  { id: bar, seatCount: null },
]

const booking = (
  values: Partial<ReservationBooking> = {}
): ReservationBooking => ({
  id: createRowId<"Reservation">(),
  kind: "booking",
  tableId: terrace,
  startAt: at(18),
  endAt: at(20),
  name: NonEmptyString255("Novák"),
  note: null,
  partySize: PositiveInteger(2),
  phone: null,
  email: null,
  approval: "approved",
  visit: "upcoming",
  statusReason: null,
  source: "phone",
  ...values,
})

const block = (values: Partial<ReservationBlock> = {}): ReservationBlock => ({
  id: createRowId<"Reservation">(),
  kind: "block",
  tableId: terrace,
  startAt: at(18),
  endAt: at(20),
  name: NonEmptyString255("Wedding"),
  note: null,
  ...values,
})

const interval = (opens: string, closes: string) => ({
  opens: TimeOfDaySchema.parse(opens),
  closes: ClosingTimeSchema.parse(closes),
})

// Tuesday the 1st 11–14 and 17–22, Wednesday 18–24, closed on the 8th.
const openingHours: OpeningHoursData = {
  week: {
    ...closedWeek,
    tuesday: [interval("11:00", "14:00"), interval("17:00", "22:00")],
    wednesday: [interval("18:00", "24:00")],
  },
  publicHolidaysCountry: null,
  seasons: [],
  exceptions: [
    {
      id: createRowId<"OpeningHoursException">(),
      dateFrom: DateStringSchema.parse("2026-12-08"),
      dateTo: DateStringSchema.parse("2026-12-08"),
      intervals: [],
      note: null,
    },
  ],
}

describe("decodeReservation", () => {
  test("reads a booking and a block, dropping the columns a block leaves empty", () => {
    const { kind, ...columns } = booking()
    const row = {
      ...columns,
      ownerId: "owner",
      createdAt: "2026-12-01T10:00:00.000Z",
    }

    expect(decodeReservation({ ...row, kind })).toEqual(booking(columns))
    const blockRow = { ...row, kind: "block", partySize: null, approval: null }
    expect(decodeReservation(blockRow)).toEqual(
      block({ id: row.id, name: NonEmptyString255("Novák") })
    )
  })

  test("skips a kind or a status a newer version wrote, and a booking missing its party size", () => {
    expect(decodeReservation({ ...booking(), kind: "waitlist" })).toBeNull()
    expect(decodeReservation({ ...booking(), visit: "late" })).toBeNull()
    expect(decodeReservation({ ...booking(), partySize: null })).toBeNull()
    expect(decodeReservation({ ...block(), tableId: null })).toBeNull()
  })
})

describe("reservationIssues", () => {
  const issues = (reservations: ReadonlyArray<Reservation>) =>
    reservationIssues({ reservations, tables, openingHours: null, now: at(12) })

  test("two reservations holding one table at once overlap, a block included", () => {
    const dinner = booking()
    const party = block({ startAt: at(19), endAt: at(23) })

    expect(issues([dinner, party])).toEqual([
      {
        type: "overlap",
        tableId: terrace,
        reservationIds: [dinner.id, party.id],
      },
    ])
  })

  test("ends that touch, other tables, and rejected or canceled bookings do not overlap", () => {
    expect(
      issues([
        booking(),
        booking({ startAt: at(20), endAt: at(22) }),
        booking({ tableId: bar }),
        booking({ approval: "rejected" }),
        booking({ approval: "canceled" }),
      ])
    ).toEqual([])
  })

  test("a party larger than its table's seats, never at a table with no count", () => {
    const crowd = booking({ partySize: PositiveInteger(6) })

    expect(
      issues([crowd, booking({ partySize: PositiveInteger(12), tableId: bar })])
    ).toEqual([
      {
        type: "tooManyGuests",
        reservationId: crowd.id,
        tableId: terrace,
        partySize: 6,
        seatCount: 4,
      },
    ])
  })

  test("an approved, upcoming booking not over yet without a table, where the business has tables", () => {
    const unseated = booking({ tableId: null })

    expect(
      issues([
        unseated,
        booking({ tableId: null, approval: "pending" }),
        booking({ tableId: null, visit: "seated" }),
        booking({ tableId: null, startAt: at(9), endAt: at(11) }),
      ])
    ).toEqual([{ type: "noTable", reservationId: unseated.id }])
    expect(
      reservationIssues({
        reservations: [unseated],
        tables: [],
        openingHours: null,
        now: at(12),
      })
    ).toEqual([])
  })

  test("a reservation outside the opening hours, while they are known", () => {
    const late = booking({ startAt: at(21), endAt: at(23) })
    const event = block({ startAt: at(7), endAt: at(9), tableId: bar })
    const reservations = [
      booking(),
      late,
      event,
      booking({ startAt: at(23), endAt: at(23, 30), approval: "canceled" }),
    ]

    expect(
      reservationIssues({ reservations, tables, openingHours, now: at(12) })
    ).toEqual([
      { type: "outsideOpeningHours", reservationId: late.id },
      { type: "outsideOpeningHours", reservationId: event.id },
    ])
    expect(issues(reservations)).toEqual([])
  })
})

describe("outsideOpeningHours", () => {
  const hours = openingHours

  test("fits inside one of the day's intervals, ends that touch included", () => {
    expect(outsideOpeningHours(booking(), hours)).toBe(false)
    expect(
      outsideOpeningHours(booking({ startAt: at(17), endAt: at(22) }), hours)
    ).toBe(false)
    expect(
      outsideOpeningHours(
        booking({ startAt: at(22, 0, 2), endAt: at(0, 0, 3) }),
        hours
      )
    ).toBe(false)
  })

  test("is outside across a gap, past closing, past midnight, or on a closed day", () => {
    expect(
      outsideOpeningHours(booking({ startAt: at(13), endAt: at(18) }), hours)
    ).toBe(true)
    expect(
      outsideOpeningHours(booking({ startAt: at(21), endAt: at(23) }), hours)
    ).toBe(true)
    expect(
      outsideOpeningHours(
        booking({ startAt: at(23, 0, 2), endAt: at(1, 0, 3) }),
        hours
      )
    ).toBe(true)
    expect(
      outsideOpeningHours(
        booking({ startAt: at(18, 0, 8), endAt: at(20, 0, 8) }),
        hours
      )
    ).toBe(true)
  })
})

describe("nextReservationByTable", () => {
  test("per table, the earliest booking not over yet that still stands", () => {
    const lunch = booking({ startAt: at(12), endAt: at(14) })
    const dinner = booking()
    const seated = booking({
      tableId: bar,
      startAt: at(11),
      visit: "seated",
    })

    const next = nextReservationByTable(
      [
        booking({ startAt: at(9), endAt: at(11) }),
        dinner,
        lunch,
        booking({ startAt: at(11), approval: "canceled" }),
        booking({ startAt: at(11), visit: "noShow" }),
        block({ startAt: at(11) }),
        seated,
        booking({ tableId: null, startAt: at(11) }),
      ],
      at(12)
    )

    expect([...next]).toEqual([
      [terrace, lunch],
      [bar, seated],
    ])
  })
})

describe("tablesTakenDuring", () => {
  test("names the tables another reservation holds then, each by the earliest one", () => {
    const early = booking({ startAt: at(17), endAt: at(19) })
    const editing = booking({ tableId: bar, startAt: at(18), endAt: at(20) })
    const wedding = block({ tableId: bar, startAt: at(19), endAt: at(23) })

    const taken = tablesTakenDuring(
      [
        booking(),
        early,
        editing,
        wedding,
        booking({ tableId: bar, approval: "rejected" }),
        booking({ tableId: null }),
        booking({ tableId: bar, startAt: at(20), endAt: at(22) }),
        booking({ tableId: bar, startAt: at(16), endAt: at(18) }),
      ],
      { startAt: at(18), endAt: at(20) },
      editing.id
    )

    expect([...taken]).toEqual([
      [terrace, early],
      [bar, wedding],
    ])
  })
})
