import { readFileSync } from "node:fs"
import path from "node:path"
import { expect, test } from "vitest"

const source = (file: string) =>
  readFileSync(path.join(import.meta.dirname, file), "utf8")

test("the export of sales stands at the end of Activity's header, not beside the filters (navigation/0024)", () => {
  expect(source("activity-layout.tsx")).toMatch(
    /title=\{t\("activity\.title"\)\}\s*endAddon=\{<SalesExport \/>\}/u
  )
  expect(source("activity-layout.tsx")).toMatch(
    /<FadeHeader title=\{title\} startAddon=\{null\} endAddon=\{endAddon\} \/>/u
  )
  expect(source("sales-page.tsx")).not.toMatch(/SalesExport/u)
})
