import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import { expect, test } from "vitest"

/**
 * `patches/expo-router@*.patch` builds the route configs `getStateFromPath`
 * matches a link against once per set of linking options and current
 * segments, instead of on every navigation. On a PAX A920Pro that rebuild was
 * ~14 % of the JS time switching tabs. An expo-router upgrade that drops the
 * patch fails here first: when the release carries expo/expo#53003, the
 * upstream fix, delete the patch and this test (the patch's comment says
 * what to measure then).
 */
test("expo-router builds its route configs once per options and segments", () => {
  const expoRouterDir = path.dirname(
    createRequire(import.meta.url).resolve("expo-router/package.json")
  )
  const getStateFromPath = readFileSync(
    path.join(expoRouterDir, "build/fork/getStateFromPath.js"),
    "utf8"
  )
  expect(getStateFromPath).toContain("configResourcesByOptions.get(options)")
})
