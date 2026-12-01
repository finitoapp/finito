import {
  formatDate,
  formatDateTime,
  formatTime,
} from "@payky/app-shared/format-date"
import type { OfferValidity } from "@payky/core/modules/offer/offer-utils"
import { format, isSameDay } from "date-fns"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { validityDefaultTimes } from "./offer-validity.ts"

/**
 * An offer's validity on one line, in the device's locale, as its screen
 * and the list of offers write it: both ends as "a – b", the second one's
 * time alone when they share a day, or the one end set; `null` when it has
 * none. A bound at its whole day's time (00:00 from, 23:59 to, as a preset
 * or a date picked alone sets it) shows its date alone, and a whole single
 * day one date.
 */
export const useFormatValidity = () => {
  const { t } = useTranslation()
  const locale = useLocale()
  const date = (ms: number) => formatDate(new Date(ms), locale)
  const dateTime = (ms: number) => formatDateTime(new Date(ms), locale)
  const wholeDay = (ms: number | null, bound: "from" | "to") =>
    ms !== null && format(ms, "HH:mm") === validityDefaultTimes[bound]
  return ({ validFrom, validTo }: OfferValidity): string | null => {
    if (validFrom !== null && validTo !== null) {
      const sameDay = isSameDay(validFrom, validTo)
      if (wholeDay(validFrom, "from") && wholeDay(validTo, "to"))
        return sameDay
          ? date(validFrom)
          : `${date(validFrom)} – ${date(validTo)}`
      return `${dateTime(validFrom)} – ${
        sameDay ? formatTime(new Date(validTo), locale) : dateTime(validTo)
      }`
    }
    if (validFrom !== null)
      return t("offers.validity.since", {
        date: wholeDay(validFrom, "from")
          ? date(validFrom)
          : dateTime(validFrom),
      })
    if (validTo !== null)
      return t("offers.validity.until", {
        date: wholeDay(validTo, "to") ? date(validTo) : dateTime(validTo),
      })
    return null
  }
}
