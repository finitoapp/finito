import { describe, expect, test } from "vitest"
import {
  isSaveableSlug,
  siteUrl,
  slugFieldStatus,
} from "./website-registration.ts"

describe("the site's address", () => {
  test("is a path on the sites host", () => {
    expect(siteUrl("bistro")).toBe("https://sites.finito.fit/bistro")
  })
})

describe("the slug field", () => {
  test.each([
    ["", "bistro", undefined, "empty"],
    ["Bistro", null, "available", "invalid"],
    ["admin", null, "available", "reserved"],
    ["bistro", "bistro", undefined, "own"],
    ["u-lipy", "bistro", undefined, "checking"],
    ["u-lipy", "bistro", "taken", "taken"],
    ["u-lipy", null, "available", "available"],
    ["u-lipy", null, null, "unchecked"],
  ] as const)(
    "%j saved as %j, answered %j, is %s",
    (slug, savedSlug, availability, status) => {
      expect(slugFieldStatus({ slug, savedSlug, availability })).toBe(status)
    }
  )

  test("saves only a slug the site may register", () => {
    expect(
      (
        [
          "empty",
          "own",
          "checking",
          "unchecked",
          "invalid",
          "reserved",
          "available",
          "taken",
        ] as const
      ).filter(isSaveableSlug)
    ).toEqual(["own", "unchecked", "available"])
  })
})
