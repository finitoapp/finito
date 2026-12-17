import { numberFormat } from "./number-format.ts"

/**
 * How long something has been going on, at minute resolution: "42 min",
 * "1 hr 5 min", and from a day on in days and hours: "3 days 4 hr". Unit
 * formats joined rather than `Intl.DurationFormat`, which older Android
 * WebViews don't ship.
 */
export const formatElapsed = (ms: number, locale: string = "en-US") => {
  const minutes = Math.max(0, Math.floor(ms / 60_000))
  const unit = (value: number, unit: "day" | "hour" | "minute") =>
    numberFormat(locale, {
      style: "unit",
      unit,
      unitDisplay: "short",
    }).format(value)

  if (minutes < 60) return unit(minutes, "minute")
  if (minutes >= 1440) {
    const days = unit(Math.floor(minutes / 1440), "day")
    const hours = Math.floor((minutes % 1440) / 60)
    return hours === 0 ? days : `${days} ${unit(hours, "hour")}`
  }
  const hours = unit(Math.floor(minutes / 60), "hour")
  return minutes % 60 === 0 ? hours : `${hours} ${unit(minutes % 60, "minute")}`
}
