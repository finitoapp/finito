import { TimestampMs } from "@payky/core/modules/shared/schema"
import { addDays, startOfDay } from "date-fns"
import { useEffect, useState } from "react"

type Deadlines = ReadonlyArray<TimestampMs | null>

/** The next whole minute, for `useNow` to tick each minute. */
export const nextMinute = (now: Date): TimestampMs =>
  TimestampMs((Math.floor(now.getTime() / 60_000) + 1) * 60_000)

/** The next local midnight, for `useNow` to tick as the day turns. */
export const nextMidnight = (now: Date): TimestampMs =>
  TimestampMs(startOfDay(addDays(now, 1)).getTime())

/**
 * The longest delay `setTimeout` takes, about 25 days: a browser fires a
 * longer one at once.
 */
const maxDelayMs = 2 ** 31 - 1

/** The earliest of `deadlines` still ahead of `nowMs`, if any. */
const earliestFutureDeadline = (
  deadlines: Deadlines,
  nowMs: number
): TimestampMs | null => {
  let earliest: TimestampMs | null = null

  for (const deadline of deadlines) {
    if (deadline === null || deadline <= nowMs) continue
    if (earliest === null || deadline < earliest) earliest = deadline
  }

  return earliest
}

/**
 * A `Date` for render-time derivations that stop being true once a known
 * deadline passes — `derivePaymentStatus`'s `expiresAt`, and everything
 * built on it (`derivePendingPaymentIds`, the bill editing lock, the
 * payment QR screen).
 *
 * Reading `new Date()` straight in a render (or in a `useMemo` keyed only on
 * query data) freezes the clock at whatever the last unrelated re-render
 * happened to be: nothing writes a row when a payment expires, so no Evolu
 * subscription fires and the derived status stays `pending` indefinitely.
 * This schedules a single timeout for the next deadline instead and
 * re-renders once, exactly when the answer changes — no polling interval.
 *
 * Pass every deadline that matters (a payment's `expiresAt`, one per row);
 * only the earliest one still in the future is scheduled, and each tick
 * advances to the next. Deadlines already in the past, `null` entries, and
 * an empty list all schedule nothing. The array's identity doesn't matter —
 * only the reduced timestamp is used as an effect dependency — so an inline
 * array literal is fine.
 *
 * A deadline that recurs (`nextMinute`, `nextMidnight`) is worked out from the
 * hook's own `now`, by passing a function: `useNow((now) => [nextMinute(now)])`.
 * Worked out from `Date.now()` in the caller's render, the React Compiler
 * caches it as a constant, and the clock stops after its first tick.
 */
export function useNow(
  deadlines: Deadlines | ((now: Date) => Deadlines)
): Date {
  const [now, setNow] = useState(() => new Date())
  const nextDeadline = earliestFutureDeadline(
    typeof deadlines === "function" ? deadlines(now) : deadlines,
    now.getTime()
  )

  useEffect(() => {
    if (nextDeadline === null) return

    let timer: ReturnType<typeof setTimeout> | undefined

    const tick = () => {
      // `derivePaymentStatus` compares with `>`, so the new `Date` has to
      // land strictly *after* the deadline for the status to flip.
      const delay = nextDeadline + 1 - Date.now()
      if (delay <= 0) {
        setNow(new Date())
        return
      }
      // Timers can fire marginally early, and a sleeping device can wake
      // long after the deadline — re-check rather than trusting one shot.
      timer = setTimeout(tick, Math.min(delay, maxDelayMs))
    }

    tick()

    return () => {
      if (timer !== undefined) clearTimeout(timer)
    }
  }, [nextDeadline])

  return now
}
