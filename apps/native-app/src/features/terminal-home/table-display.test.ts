import { finitoBrand } from "@payky/app-shared/brand"
import { formatTime } from "@payky/app-shared/format-date"
import { createTranslate } from "@payky/app-shared/i18n/translate"
import { type BillWithStats, isEmptyBill } from "@payky/app-shared/pos-overview"
import type { ReservationBooking } from "@payky/core/modules/reservation/reservation-types"
import { createRowId } from "@payky/core/modules/shared/evolu-utils"
import { describe, expect, test } from "vitest"
import {
  billRowDisplay,
  cachedTableDisplay,
  displayClock,
  initials,
  SALES_CLOCK_MS,
  tableDisplay,
  tablePressAction,
} from "./table-display.ts"

const t = createTranslate("en", finitoBrand)
const locale = "en-US"
const now = Date.parse("2026-12-06T18:00:00.000Z")
const minutes = (count: number) => count * 60_000
const table = { id: createRowId<"Table">(), name: "Table 3", seatCount: 4 }

let displayNumber = 0
const bill = ({
  items = 1,
  total = 500,
  label = null,
  openFor = minutes(10),
  currency = "CZK",
  payments = [],
  claims = [],
}: {
  readonly items?: number
  readonly total?: number
  readonly label?: string | null
  readonly openFor?: number
  readonly currency?: string
  readonly payments?: ReadonlyArray<{
    readonly id: string
    readonly canceledAt: number | null
    readonly expiresAt: number | null
  }>
  readonly claims?: ReadonlyArray<{ readonly paymentId: string }>
} = {}): BillWithStats => {
  displayNumber += 1
  return {
    bill: {
      id: createRowId<"Bill">(),
      displayNumber,
      label,
      currency,
      tableId: table.id,
      createdAt: new Date(now - openFor).toISOString(),
      payments,
      claims,
    },
    stats: { itemCount: items, totalAmount: total },
  } as unknown as BillWithStats
}

const booking = (
  startsIn: number,
  approval: "approved" | "pending" = "approved"
) =>
  ({
    kind: "booking",
    startAt: now + startsIn,
    endAt: now + startsIn + minutes(90),
    name: "Novák",
    partySize: 4,
    approval,
  }) as unknown as ReservationBooking

const display = (
  rows: ReadonlyArray<BillWithStats>,
  nextReservation?: ReservationBooking
) => tableDisplay({ table, rows, now, nextReservation, t, locale })

describe("the empty bill (navigation/0017)", () => {
  test("is one with nothing on it, no name and no payment", () => {
    expect(isEmptyBill(bill({ items: 0, total: 0 }))).toBe(true)
    expect(isEmptyBill(bill({ items: 0, total: 0, label: "Bar tab" }))).toBe(
      false
    )
    expect(
      isEmptyBill(
        bill({
          items: 0,
          total: 0,
          payments: [{ id: "p", canceledAt: now, expiresAt: null }],
        })
      )
    ).toBe(false)
    expect(isEmptyBill(bill())).toBe(false)
  })

  test("leaves its table free, and a press on it opens that bill again", () => {
    const empty = bill({ items: 0, total: 0 })
    const tile = display([empty])
    expect(tile).toMatchObject({
      tone: "free",
      amount: undefined,
      billIds: [],
      emptyBillId: empty.bill.id,
      detail: "empty bill",
    })
    expect(tablePressAction(tile)).toEqual({
      kind: "newBill",
      tableId: table.id,
      billId: empty.bill.id,
    })
  })

  test("is left out of an occupied table's count, amount and press", () => {
    const named = bill({ items: 0, total: 0, label: "Petr" })
    const tile = display([bill({ items: 0, total: 0 }), named])
    expect(tile.tone).toBe("occupied")
    expect(tile.billIds).toEqual([named.bill.id])
    expect(tile.badge).toBeUndefined()
    expect(tablePressAction(tile)).toEqual({
      kind: "openBill",
      billId: named.bill.id,
    })
  })
})

describe("a table's tile (navigation/0016)", () => {
  test("a free table shows its seats, and a press starts a bill on it", () => {
    const tile = display([])
    expect(tile).toMatchObject({
      tone: "free",
      detail: "4",
      detailIcon: "seats",
      detailTone: "muted",
      badge: undefined,
    })
    expect(tile.accessibilityLabel).toBe("Table 3, Free, 4 seats")
    expect(tablePressAction(tile)).toEqual({
      kind: "newBill",
      tableId: table.id,
      billId: undefined,
    })
  })

  test("an occupied table shows its amount, time open and pieces, and a press opens its bill", () => {
    const only = bill({ items: 7, total: 64_000, openFor: minutes(72) })
    const tile = display([only])
    expect(tile).toMatchObject({
      tone: "occupied",
      detail: "1 hr 12 min · 7 pcs",
      detailShort: "1 hr 12 min",
      detailTone: "muted",
      badge: undefined,
    })
    expect(tile.amount).toMatch(/640/u)
    expect(tablePressAction(tile)).toEqual({
      kind: "openBill",
      billId: only.bill.id,
    })
  })

  test("several bills sum up, count on a badge, and a press shows them all", () => {
    const tile = display([
      bill({ items: 6, total: 81_200, openFor: minutes(42) }),
      bill({ items: 3, total: 47_200, openFor: minutes(12) }),
    ])
    expect(tile.badge).toEqual({ kind: "bills", count: 2 })
    expect(tile.badgeLabel).toBe("2")
    expect(tile.amount).toMatch(/1,284/u)
    expect(tile.detail).toBe("42 min · 9 pcs")
    expect(tile.accessibilityLabel).toMatch(/Bills: 2$/u)
    expect(tablePressAction(tile)).toEqual({ kind: "details" })
  })

  test("a payment under way turns the tile to paying, its badge over the count", () => {
    const paying = bill({
      payments: [{ id: "p", canceledAt: null, expiresAt: null }],
    })
    const tile = display([paying, bill()])
    expect(tile.tone).toBe("paying")
    expect(tile.badge).toEqual({ kind: "paymentPending" })
    expect(tile.badgeLabel).toBe("Paying")
    const partly = display([
      bill({
        payments: [{ id: "p", canceledAt: null, expiresAt: null }],
        claims: [{ paymentId: "p" }],
      }),
    ])
    expect(partly.badge).toEqual({ kind: "partiallyPaid" })
    expect(partly.badgeLabel).toBe("Balance due")
  })

  test("a bill open 2 hours warns and 12 hours alarms", () => {
    expect(display([bill({ openFor: minutes(119) })]).detailTone).toBe("muted")
    expect(display([bill({ openFor: minutes(120) })]).detailTone).toBe(
      "warning"
    )
    expect(display([bill({ openFor: minutes(12 * 60) })]).detailTone).toBe(
      "danger"
    )
  })

  test("bills in two currencies have no amount", () => {
    expect(display([bill(), bill({ currency: "EUR" })]).amount).toBeUndefined()
  })

  test("a free table names its next reservation, muted while it waits for approval", () => {
    const approved = display([], booking(minutes(90)))
    expect(approved).toMatchObject({
      detailIcon: "reservation",
      detailTone: "reservation",
    })
    expect(approved.detail).toBe(
      `${formatTime(new Date(now + minutes(90)), locale)} · Novák · 4`
    )
    expect(display([], booking(minutes(90), "pending")).detailTone).toBe(
      "reservationPending"
    )
  })
})

describe("a reservation soon (reservation/0008)", () => {
  test("within 30 minutes of its start reads in gold how soon", () => {
    expect(display([], booking(minutes(20)))).toMatchObject({
      detail: "in 20 min",
      detailTone: "soon",
    })
    expect(display([], booking(minutes(30))).detailTone).toBe("soon")
    expect(display([], booking(minutes(31))).detailTone).toBe("reservation")
  })

  test("once started reads as any other", () => {
    expect(display([], booking(-minutes(5))).detailTone).toBe("reservation")
  })

  test("on an occupied table reads on a line of its own, under the time open", () => {
    const tile = display([bill()], booking(minutes(20)))
    expect(tile.detail).toBe("10 min · 1 pcs")
    expect(tile.reservation).toMatchObject({
      text: "in 20 min",
      tone: "soon",
    })
    expect(tile.accessibilityLabel).toMatch(/, in 20 min, .* · Novák · 4$/u)
    expect(display([bill()], booking(minutes(90))).reservation?.tone).toBe(
      "reservation"
    )
    expect(display([], booking(minutes(20))).reservation).toBeUndefined()
  })

  test("is named before an empty bill on the table", () => {
    expect(
      display([bill({ items: 0, total: 0 })], booking(minutes(20))).detail
    ).toBe("in 20 min")
  })
})

describe("home's clock", () => {
  const tick = now + SALES_CLOCK_MS
  const input = (
    rows: ReadonlyArray<BillWithStats>,
    nextReservation: ReservationBooking | undefined,
    at: number
  ) => ({
    table,
    rows,
    now: displayClock(rows, nextReservation, at),
    nextReservation,
    t,
    locale,
  })

  test("a free table whose reservation is not near reads the same at any time, so it keeps its display", () => {
    const empty = [bill({ items: 0, total: 0 })]
    const far = booking(minutes(90))
    const started = booking(-minutes(5))
    for (const [rows, reservation] of [
      [[], undefined],
      [empty, undefined],
      [[], far],
      [[], started],
    ] as const) {
      expect(displayClock(rows, reservation, now)).toBe(0)
      expect(tableDisplay(input(rows, reservation, now))).toEqual(
        tableDisplay({
          table,
          rows,
          now,
          nextReservation: reservation,
          t,
          locale,
        })
      )
      const first = cachedTableDisplay(input(rows, reservation, now))
      expect(cachedTableDisplay(input(rows, reservation, tick))).toBe(first)
    }
  })

  test("an occupied table, or one whose reservation is near or comes near by the next tick, reads the clock", () => {
    const occupied = [bill()]
    expect(displayClock(occupied, undefined, now)).toBe(now)
    expect(cachedTableDisplay(input(occupied, undefined, tick))).not.toBe(
      cachedTableDisplay(input(occupied, undefined, now))
    )
    expect(displayClock([], booking(minutes(20)), now)).toBe(now)
    expect(displayClock([], booking(minutes(30) + SALES_CLOCK_MS), now)).toBe(
      now
    )
    expect(
      displayClock([], booking(minutes(30) + SALES_CLOCK_MS + 1), now)
    ).toBe(0)
  })
})

describe("a bill's row", () => {
  test("names a bill by its label or number, with its pieces and time open", () => {
    const named = billRowDisplay({
      row: bill({ label: "Kluci u okna", items: 9, openFor: minutes(48) }),
      now,
      t,
      locale,
    })
    expect(named).toMatchObject({
      title: "Kluci u okna",
      avatar: "KO",
      numbered: false,
      detail: "9 pcs · 48 min",
    })
    const numbered = billRowDisplay({ row: bill(), now, t, locale })
    expect(numbered.title).toMatch(/^Bill #\d+$/u)
    expect(numbered.avatar).toMatch(/^#\d+$/u)
  })

  test("takes initials from the first two words of more than one letter", () => {
    expect(initials("Jana a Tomáš")).toBe("JT")
    expect(initials("S sebou")).toBe("S")
    expect(initials("šipky")).toBe("Š")
  })
})
