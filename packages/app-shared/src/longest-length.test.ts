import { expect, test } from "vitest"
import { longestLength } from "./longest-length.ts"

test("a column is as long as its longest text", () => {
  expect(longestLength(["250", "25 kg", "1"])).toBe("25 kg".length)
  expect(longestLength([])).toBe(0)
})
