import { readFileSync } from "node:fs"
import { expectInOrder } from "@payky/core/testing/source-order"
import { test } from "vitest"

test("the owner confirms edge before changing the channel or checking", () => {
  expectInOrder(
    readFileSync(new URL("./ota-settings.tsx", import.meta.url), "utf8"),
    /await require\("admin"/,
    /if \(next === "edge"\)/,
    /await confirm\(/,
    /if \(!confirmed\) return/,
    /setOtaChannel\(next\)/,
    /await checkForOtaUpdate\(\)/
  )
})
