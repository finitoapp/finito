import { describe, expect, test } from "vitest"
import { reservedSiteSlugs, validateSiteSlug } from "./business-site-types.ts"

describe("site slug", () => {
  test.each(["bistro", "abc", "u-lipy", "cafe-2024", "007", "a".repeat(63)])(
    "accepts %s",
    (slug) => {
      expect(validateSiteSlug(slug)).toEqual({ ok: true, value: slug })
    }
  )

  test.each([...reservedSiteSlugs])("refuses the reserved %s", (slug) => {
    expect(validateSiteSlug(slug)).toEqual({ ok: false, error: "reserved" })
  })

  test.each([
    ["empty", ""],
    ["too short", "ab"],
    ["too long", "a".repeat(64)],
    ["uppercase", "Bistro"],
    ["a leading hyphen", "-bistro"],
    ["a trailing hyphen", "bistro-"],
    ["an underscore", "u_lipy"],
    ["a dot", "u.lipy"],
    ["a space", "u lipy"],
    ["a diacritic", "kavárna"],
    ["an encoded label", "xn--kavrna-dua"],
    ["hyphens in the third and fourth place", "ab--cd"],
  ])("refuses a slug with %s", (_case, slug) => {
    expect(validateSiteSlug(slug)).toEqual({ ok: false, error: "invalid" })
  })
})
