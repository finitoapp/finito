import { formatTime } from "@payky/app-shared/format-date"
import { formatElapsed } from "@payky/app-shared/format-elapsed"
import type { createTranslate } from "@payky/app-shared/i18n/translate"
import {
  type BillWithStats,
  billPaymentState,
  elapsedSeverity,
  isEmptyBill,
  sumBillRows,
  tablePaymentState,
} from "@payky/app-shared/pos-overview"
import type { BillId } from "@payky/core/modules/bill/bill-types"
import type { ReservationBooking } from "@payky/core/modules/reservation/reservation-types"
import type { TableId } from "@payky/core/modules/table/table-types"
import { formatMoney } from "../../lib/format-money.ts"

/**
 * What home's Sales mode shows of a table and of an open bill, pure and in
 * one place, so the tables grid and an area's plan draw the same thing
 * (navigation/0016): a tile's tone, amount, detail line and badge, and the
 * bills a press acts on.
 */

type TFn = ReturnType<typeof createTranslate>

/** A reservation this close to its start reads "in N min" (reservation/0008). */
export const RESERVATION_SOON_MS = 30 * 60_000

export type TableTone = "free" | "occupied" | "paying"

export type DetailTone =
  | "muted"
  | "warning"
  | "danger"
  | "reservation"
  | "reservationPending"
  | "soon"

export type TableBadge =
  | { readonly kind: "bills"; readonly count: number }
  | { readonly kind: "paymentPending" }
  | { readonly kind: "partiallyPaid" }

export interface TableDisplay {
  readonly tableId: TableId
  /** User-entered. */
  readonly name: string
  readonly tone: TableTone
  /** The table's bills' total; none when free or in mixed currencies. */
  readonly amount: string | undefined
  /** "1 h 12 min · 7 pcs", seats, a reservation or "empty bill". */
  readonly detail: string | undefined
  /** For a small plan table: the time open, a reservation's time, seats. */
  readonly detailShort: string | undefined
  readonly detailIcon: "seats" | "reservation" | undefined
  readonly detailTone: DetailTone
  /** A payment under way wins over the count of several bills. */
  readonly badge: TableBadge | undefined
  /** What the badge reads: a payment's state, or the count. */
  readonly badgeLabel: string | undefined
  /**
   * An occupied table's next reservation today, on a line of its own; a free
   * table's is its `detail` instead.
   */
  readonly reservation: ReservationDetail | undefined
  /** The bills that occupy it, newest first. */
  readonly billIds: ReadonlyArray<BillId>
  /** Its newest empty bill, which a press on the free table opens again. */
  readonly emptyBillId: BillId | undefined
  readonly accessibilityLabel: string
}

const elapsedTones = {
  normal: "muted",
  long: "warning",
  veryLong: "danger",
} as const satisfies Record<ReturnType<typeof elapsedSeverity>, DetailTone>

const paymentLabelKeys = {
  paymentPending: "home.sales.tile.paying",
  partiallyPaid: "home.sales.tile.partiallyPaid",
} as const

/** How long the oldest of `rows` has been open, and its tone. */
const openFor = (rows: ReadonlyArray<BillWithStats>, now: number) => {
  const elapsedMs =
    now -
    Math.min(...rows.map(({ bill }) => new Date(bill.createdAt).getTime()))
  return { elapsedMs, tone: elapsedTones[elapsedSeverity(elapsedMs)] }
}

const itemCount = (rows: ReadonlyArray<BillWithStats>) =>
  rows.reduce((sum, { stats }) => sum + stats.itemCount, 0)

export interface ReservationDetail {
  /** "in 20 min" once it is that near, else its time, guest and party. */
  readonly text: string
  /** "in 20 min", or its time. */
  readonly short: string
  readonly tone: DetailTone
  /** All of it, the time and guest included when it is near. */
  readonly accessibilityLabel: string
}

/**
 * A table's next reservation as a tile reads it: in the gold, as how soon,
 * from 30 minutes before it starts (reservation/0008); muted while it waits
 * for approval (reservation/0005).
 */
export const reservationDetail = (
  reservation: ReservationBooking,
  now: number,
  t: TFn,
  locale: string
): ReservationDetail => {
  const line = reservationLine(reservation, locale)
  const untilStart = reservation.startAt - now
  if (untilStart > 0 && untilStart <= RESERVATION_SOON_MS) {
    const soon = t("home.sales.tile.reservationSoon", {
      minutes: Math.ceil(untilStart / 60_000),
    })
    return {
      text: soon,
      short: soon,
      tone: "soon",
      accessibilityLabel: `${soon}, ${line}`,
    }
  }
  return {
    text: line,
    short: formatTime(new Date(reservation.startAt), locale),
    tone:
      reservation.approval === "pending" ? "reservationPending" : "reservation",
    accessibilityLabel: line,
  }
}

export interface TableDisplayInput {
  readonly table: {
    readonly id: TableId
    readonly name: string
    readonly seatCount: number | null
  }
  readonly rows: ReadonlyArray<BillWithStats>
  readonly now: number
  readonly nextReservation: ReservationBooking | undefined
  readonly t: TFn
  readonly locale: string
}

/** How often home's clock ticks, so times open and near reservations move on. */
export const SALES_CLOCK_MS = 30_000

/**
 * The clock a table's display reads: `now`, or 0 where nothing on the table
 * changes with the clock before the next tick, so its display stays the
 * same object and its tile skips the tick. That is a free table whose next
 * reservation is not near (reservation/0008) and does not come near by the
 * next tick: its line reads the same at any time, as it does once the
 * reservation has started.
 */
export const displayClock = (
  rows: ReadonlyArray<BillWithStats>,
  nextReservation: ReservationBooking | undefined,
  now: number
): number => {
  if (rows.some((row) => !isEmptyBill(row))) return now
  if (nextReservation === undefined) return 0
  const untilStart = nextReservation.startAt - now
  return untilStart > 0 && untilStart <= RESERVATION_SOON_MS + SALES_CLOCK_MS
    ? now
    : 0
}

const displayCache = new WeakMap<
  TableDisplayInput["table"],
  { readonly input: TableDisplayInput; readonly display: TableDisplay }
>()

const inputKeys = [
  "table",
  "rows",
  "now",
  "nextReservation",
  "t",
  "locale",
] as const satisfies ReadonlyArray<keyof TableDisplayInput>

/**
 * `tableDisplay`, returning the same object while every input is the same,
 * by identity, as the last time for that table's row: with `displayClock`'s
 * clock a free table's display, and so its memoised tile or plan table,
 * survives home's clock tick.
 */
export const cachedTableDisplay = (input: TableDisplayInput): TableDisplay => {
  const last = displayCache.get(input.table)
  if (
    last !== undefined &&
    inputKeys.every((key) => last.input[key] === input[key])
  )
    return last.display
  const display = tableDisplay(input)
  displayCache.set(input.table, { input, display })
  return display
}

/**
 * One table's tile, from all its open bills (`rows`, newest first, empty
 * ones included), the clock and its next reservation today
 * (`nextReservationByTable`). A free table names, in this order, its next
 * reservation, an empty bill on it, or its seats; an occupied one its time
 * open and pieces, its next reservation on a line of its own.
 */
export const tableDisplay = ({
  table,
  rows,
  now,
  nextReservation,
  t,
  locale,
}: TableDisplayInput): TableDisplay => {
  const counted = rows.filter((row) => !isEmptyBill(row))
  const emptyBillId = rows.find(isEmptyBill)?.bill.id
  const billIds = counted.map(({ bill }) => bill.id)
  const base = { tableId: table.id, name: table.name, billIds, emptyBillId }
  const reservation =
    nextReservation === undefined
      ? undefined
      : reservationDetail(nextReservation, now, t, locale)

  if (counted.length > 0) {
    const paymentState = tablePaymentState(counted, now)
    const total = sumBillRows(counted)
    const amount = total === undefined ? undefined : formatMoney(total, locale)
    const { elapsedMs, tone } = openFor(counted, now)
    const elapsed = formatElapsed(elapsedMs, locale)
    const detail = `${elapsed} · ${t("tables.tile.itemCount", { value: itemCount(counted) })}`
    const badge: TableBadge | undefined =
      paymentState !== undefined
        ? { kind: paymentState }
        : counted.length > 1
          ? { kind: "bills", count: counted.length }
          : undefined
    const badgeLabel =
      badge === undefined
        ? undefined
        : badge.kind === "bills"
          ? String(badge.count)
          : t(paymentLabelKeys[badge.kind])
    return {
      ...base,
      tone: paymentState === undefined ? "occupied" : "paying",
      amount,
      detail,
      detailShort: elapsed,
      detailIcon: undefined,
      detailTone: tone,
      badge,
      badgeLabel,
      reservation,
      accessibilityLabel: [
        table.name,
        amount,
        detail,
        badge?.kind === "bills"
          ? t("home.sales.tile.bills", { count: badge.count })
          : badgeLabel,
        reservation?.accessibilityLabel,
      ]
        .filter((part) => part !== undefined)
        .join(", "),
    }
  }

  const free = {
    ...base,
    tone: "free" as const,
    amount: undefined,
    badge: undefined,
    badgeLabel: undefined,
    reservation: undefined,
  }
  const freeLabel = (detail: string | undefined) =>
    [table.name, t("tables.tile.free"), detail]
      .filter((part) => part !== undefined)
      .join(", ")

  if (reservation !== undefined) {
    return {
      ...free,
      detail: reservation.text,
      detailShort: reservation.short,
      detailIcon: "reservation",
      detailTone: reservation.tone,
      accessibilityLabel: freeLabel(reservation.accessibilityLabel),
    }
  }

  if (emptyBillId !== undefined) {
    const detail = t("home.sales.tile.emptyBill")
    return {
      ...free,
      detail,
      detailShort: undefined,
      detailIcon: undefined,
      detailTone: "muted",
      accessibilityLabel: freeLabel(detail),
    }
  }

  return {
    ...free,
    detail: table.seatCount === null ? undefined : String(table.seatCount),
    detailShort: table.seatCount === null ? undefined : String(table.seatCount),
    detailIcon: table.seatCount === null ? undefined : "seats",
    detailTone: "muted",
    accessibilityLabel: freeLabel(
      table.seatCount === null
        ? undefined
        : t("tables.seatCount", { value: table.seatCount })
    ),
  }
}

/** A tile's reservation as reservation/0005 names it: its time, guest and party size. */
export const reservationLine = (
  reservation: ReservationBooking,
  locale: string
): string =>
  [
    formatTime(new Date(reservation.startAt), locale),
    reservation.name,
    reservation.partySize,
  ].join(" · ")

/** What a press on a table does (navigation/0016). */
export type TablePress =
  /** A free table: a new bill on it, or its empty bill again (`billId`). */
  | {
      readonly kind: "newBill"
      readonly tableId: TableId
      readonly billId: BillId | undefined
    }
  | { readonly kind: "openBill"; readonly billId: BillId }
  /** Several bills: the table's sheet, or its panel on a wide window. */
  | { readonly kind: "details" }

/**
 * A press on a phone's table: a free one starts a bill (or opens its empty
 * one), one with a bill opens it, one with several shows them all. A long
 * press, and any press on a wide window, shows the table instead.
 */
export const tablePressAction = (
  display: Pick<TableDisplay, "tableId" | "billIds" | "emptyBillId">
): TablePress => {
  const [only, ...others] = display.billIds
  if (only === undefined)
    return {
      kind: "newBill",
      tableId: display.tableId,
      billId: display.emptyBillId,
    }
  return others.length === 0
    ? { kind: "openBill", billId: only }
    : { kind: "details" }
}

export interface BillRowDisplay {
  readonly billId: BillId
  /** Its name, or "Bill #N". */
  readonly title: string
  /** The name's initials, or "#N" for a bill without one. */
  readonly avatar: string
  readonly numbered: boolean
  /** "3 pcs · 12 min". */
  readonly detail: string
  readonly detailTone: DetailTone
  readonly amount: string
  readonly badgeLabel: string | undefined
}

/**
 * The first letters of a name's first two words, skipping one-letter ones
 * while longer ones are left ("Kluci u okna" KO, "S sebou" S).
 */
export const initials = (name: string): string => {
  const words = name.trim().split(/\s+/u).filter(Boolean)
  const long = words.filter((word) => Array.from(word).length > 1)
  return (long.length > 0 ? long : words)
    .slice(0, 2)
    .map((word) => Array.from(word)[0] ?? "")
    .join("")
    .toLocaleUpperCase()
}

/** One open bill as a row: on no table, in a table's sheet or panel. */
export const billRowDisplay = ({
  row,
  now,
  t,
  locale,
}: {
  readonly row: BillWithStats
  readonly now: number
  readonly t: TFn
  readonly locale: string
}): BillRowDisplay => {
  const { bill, stats } = row
  const { elapsedMs, tone } = openFor([row], now)
  const paymentState = billPaymentState(bill, now)
  return {
    billId: bill.id,
    title: bill.label ?? t("bill.list.label", { number: bill.displayNumber }),
    avatar:
      bill.label === null
        ? t("tables.tile.billNumber", { number: bill.displayNumber })
        : initials(bill.label),
    numbered: bill.label === null,
    detail: `${t("tables.tile.itemCount", { value: stats.itemCount })} · ${formatElapsed(elapsedMs, locale)}`,
    detailTone: tone,
    amount: formatMoney(
      { value: stats.totalAmount, currency: bill.currency },
      locale
    ),
    badgeLabel:
      paymentState === undefined
        ? undefined
        : t(paymentLabelKeys[paymentState]),
  }
}
