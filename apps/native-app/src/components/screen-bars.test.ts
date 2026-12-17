import { readFileSync } from "node:fs"
import path from "node:path"
import { expect, test } from "vitest"

/** design/0011: a screen's top bar stands still; only the line under it follows the scroll. */

const source = (file: string) =>
  readFileSync(path.join(import.meta.dirname, file), "utf8")

test("a screen's top bar neither fades nor moves with the scroll", () => {
  const fadeHeader = source("fade-header.tsx")
  expect(fadeHeader).not.toMatch(/\bAnimated\b/u)
  expect(fadeHeader).toMatch(/<ScreenBar>\{bar\}<\/ScreenBar>/u)
  const fixedHeader = source("fixed-header.tsx")
  expect(fixedHeader).not.toMatch(/translateY|position: "absolute"/u)
  expect(fixedHeader).toMatch(/<ScrollEdge scrollY=\{scrollY\} \/>/u)
})

test("the line under a pinned bar snaps on at the first scrolled pixel", () => {
  expect(source("screen.tsx")).toMatch(
    /inputRange: \[0, 1\],\s*outputRange: \[0, 1\],\s*extrapolate: "clamp"/u
  )
})
