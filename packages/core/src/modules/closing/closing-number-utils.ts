import { TZDate, tz } from "@date-fns/tz"
import { createIdFromString } from "@evolu/common"
import { format, startOfMonth } from "date-fns"

import type { AccountTransactionId } from "../account-transaction/account-transaction-types.ts"
import type { DeviceId } from "../device/device-types.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import type { RefundId } from "../refund/refund-types.ts"
import { TimestampMs } from "../shared/schema.ts"
import type { ClosingEntryId, ClosingId } from "./closing-types.ts"

export const closingSettingsId = createIdFromString<"ClosingSettings">(
  "payky-closing-settings"
)

/**
 * A device's opening (closing/0003). Two devices' first presses write two
 * rows, and the start day in the id keeps a device from ever rewriting one
 * with another cutoff.
 */
export const createOpeningId = (opening: {
  readonly deviceId: DeviceId
  readonly startDay: string
}): ClosingId =>
  createIdFromString<"Closing">(
    `closing-opening:${opening.deviceId}:${opening.startDay}`
  )

export const createClosingId = (closing: {
  readonly deviceId: DeviceId
  readonly year: number
  readonly serial: number
}): ClosingId =>
  createIdFromString<"Closing">(
    `closing:${closing.deviceId}:${closing.year}:${closing.serial}`
  )

/** An entry's id names its closing too, so two closings' entries of one movement are two rows (closing/0002). */
export const createClosingEntryId = (
  closingId: ClosingId,
  movementKey: string
): ClosingEntryId =>
  createIdFromString<"ClosingEntry">(
    `closing-entry:${closingId}:${movementKey}`
  )

export const saleKey = (paymentId: PaymentId): string => `sale:${paymentId}`

export const refundKey = (refundId: RefundId): string => `refund:${refundId}`

/**
 * Extra money is keyed by its transaction, not by its claim: a hand-made and
 * an automatic claim of one transaction are one movement.
 */
export const extraMoneyKey = (
  paymentId: PaymentId,
  accountTransactionId: AccountTransactionId
): string => `extraMoney:${paymentId}:${accountTransactionId}`

export const correctionKey = (
  movementKey: string,
  closingId: ClosingId
): string => `correction:${movementKey}@${closingId}`

/** `Z-2027-0001`: a series per Prague year (closing/0001). */
export const formatClosingNumber = (number: {
  readonly year: number
  readonly serial: number
}): string => `Z-${number.year}-${String(number.serial).padStart(4, "0")}`

const pragueTimeZone = tz("Europe/Prague")

/** The first press's default start day: the 1st of the month in Prague (closing/0003). */
export const defaultStartDay = (now: Date): string =>
  format(startOfMonth(now, { in: pragueTimeZone }), "yyyy-MM-dd")

const DayPattern = /^(\d{4})-(\d{2})-(\d{2})$/u

/** The start of a `yyyy-MM-dd` day in Prague, or `null` for a malformed day. */
export const startDayCutoff = (day: string): TimestampMs | null => {
  const [, year, month, date] = DayPattern.exec(day) ?? []
  if (year === undefined || month === undefined || date === undefined) {
    return null
  }
  const midnight = new TZDate(
    Number(year),
    Number(month) - 1,
    Number(date),
    "Europe/Prague"
  )
  return format(midnight, "yyyy-MM-dd") === day
    ? TimestampMs(midnight.getTime())
    : null
}
