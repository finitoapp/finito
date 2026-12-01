import { describe, expect, test } from "vitest"
import { offerNameDate, repeatedOfferName } from "./offer-name.ts"

const defaultNames = (day: number) => {
  const date = offerNameDate(day, "en-US")
  return [`Daily menu ${date}`, `Menu ${date}`]
}
const dec1 = new Date(2026, 11, 1, 0, 0).getTime()

describe("repeatedOfferName", () => {
  test("renames a default name of the original's day for the copy's day", () => {
    expect(
      repeatedOfferName({
        name: "Daily menu Dec 1",
        day: dec1,
        shiftDays: 1,
        defaultNames,
      })
    ).toBe("Daily menu Dec 2")
    expect(
      repeatedOfferName({
        name: "Menu Dec 1",
        day: dec1,
        shiftDays: 3,
        defaultNames,
      })
    ).toBe("Menu Dec 4")
  })

  test("keeps any other name, a default name of another day included", () => {
    for (const name of ["Lunch specials", "Daily menu Dec 2", "Menu Dec 1!"]) {
      expect(
        repeatedOfferName({ name, day: dec1, shiftDays: 1, defaultNames })
      ).toBe(name)
    }
  })
})
