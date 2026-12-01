import { readFileSync } from "node:fs"
import { expect, test } from "vitest"

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8")

test("a dialog is a centered card from the width the rail shows at, a bottom sheet below it (navigation/0012)", () => {
  const dialog = read("./dialog.tsx")
  const rail = read("../menu-nav.tsx").match(/menuSidebarMinWidth = (\d+)/)
  expect(rail).not.toBeNull()
  expect(dialog.match(/cardMinWindowWidth = (\d+)/)?.[1]).toBe(rail?.[1])
  expect(dialog).toMatch(
    /const wide = useWindowDimensions\(\)\.width >= cardMinWindowWidth/
  )
  expect(dialog).toMatch(/return wide \? \(\s*<CardDialog/)
  expect(dialog).toMatch(/<TamaguiDialog modal open=\{open\}/)
})
