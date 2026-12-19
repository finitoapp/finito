import { readFileSync } from "node:fs"
import { expect, test } from "vitest"

const source = readFileSync(new URL("./menu-nav.tsx", import.meta.url), "utf8")

test("the bar and the rail keep the menu's own fill and mark the active tab with one gold pill (design/0013)", () => {
  // The menu's surface: white on the light page, the nav veil on the dark.
  expect(source.match(/bg="nav-bar"/g)).toHaveLength(2)
  // The rail's active entry is the bar's pill: solid primary under a
  // primary-foreground icon, never the soft accent.
  expect(source).toMatch(/rail \? \(active \? "primary" : /)
  expect(source).not.toMatch(/"accent"/)
  expect(source).not.toMatch(/"accent-text" : "muted-foreground"/)
  expect(source).toMatch(
    /color=\{active \? "primary-foreground" : "muted-foreground"\}/
  )
  // An inactive entry's dot is the gold ink, which shows on white.
  expect(
    source.match(/active \? "primary-foreground" : "accent-text"/g)
  ).toHaveLength(2)
})

test("the menu's entries are 12-round squares, larger on the narrower rail (design/0016)", () => {
  expect(source).not.toMatch(/shape\.pill/)
  expect(source).toMatch(/const railEntrySize = control\.lg\n/)
  expect(source).toMatch(/const barEntrySize = 44\n/)
  expect(source).toMatch(/export const menuSidebarWidth = 72\n/)
  expect(source).toMatch(/const iconSize = 22\n/)
  expect(source).toMatch(/width: barEntrySize,\s*height: barEntrySize/)
})
