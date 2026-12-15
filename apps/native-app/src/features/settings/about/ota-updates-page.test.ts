import { readFileSync } from "node:fs"
import { expectInOrder } from "@payky/core/testing/source-order"
import { expect, test } from "vitest"

const source = readFileSync(
  new URL("./ota-updates-page.tsx", import.meta.url),
  "utf8"
)

test("the owner confirms edge before changing the channel or checking", () => {
  expectInOrder(
    source,
    /const follow = async/,
    /await require\("admin"/,
    /if \(next === "edge"\)/,
    /await confirm\(/,
    /if \(!confirmed\) return/,
    /setOtaChannel\(next\)/,
    /await check\(\)/
  )
})

test("anyone checks for and installs an update, only a channel change asks for the owner", () => {
  expect(source.match(/require\(/g)).toHaveLength(1)
  expectInOrder(source, /const follow = async/, /await require\("admin"/)
})
