import { addDays } from "date-fns"

/** The date a new offer's default name carries ("Dec 1"): short, without the year. */
export const offerNameDate = (ms: number, locale: string): string =>
  new Date(ms).toLocaleDateString(locale, { day: "numeric", month: "short" })

/** The day an offer is repeated for, as Repeat names it ("Tue, Dec 2"). */
export const offerRepeatDate = (ms: number, locale: string): string =>
  new Date(ms).toLocaleDateString(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
  })

/**
 * The name of an offer repeated `shiftDays` later (offer/0010): a name that
 * one of `defaultNames` gives the original's `day` is given again for the
 * copy's day, so "Daily menu Dec 1" repeats as "Daily menu Dec 2"; any other
 * name is kept.
 */
export const repeatedOfferName = ({
  name,
  day,
  shiftDays,
  defaultNames,
}: {
  readonly name: string
  readonly day: number
  readonly shiftDays: number
  readonly defaultNames: (day: number) => ReadonlyArray<string>
}): string => {
  const index = defaultNames(day).indexOf(name)
  if (index === -1) return name
  return defaultNames(addDays(day, shiftDays).getTime())[index] ?? name
}
