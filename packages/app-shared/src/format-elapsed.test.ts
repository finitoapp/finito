import { describe, expect, test } from "vitest"
import { formatElapsed } from "./format-elapsed.ts"

describe("formatElapsed", () => {
  test("shows minutes under an hour, then hours and leftover minutes, then days and hours", () => {
    expect(formatElapsed(59_999)).toBe("0 min")
    expect(formatElapsed(42 * 60_000)).toBe("42 min")
    expect(formatElapsed(60 * 60_000)).toBe("1 hr")
    expect(formatElapsed(65 * 60_000)).toBe("1 hr 5 min")
    expect(formatElapsed(-5_000)).toBe("0 min")
    expect(formatElapsed(24 * 60 * 60_000)).toBe("1 day")
    expect(formatElapsed((3 * 24 + 4) * 60 * 60_000 + 59 * 60_000)).toBe(
      "3 days 4 hr"
    )
  })
})
