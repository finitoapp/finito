import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import { expect, test } from "vitest"

/**
 * `plugins/with-cxx-native-animated.cjs` turns on React Native's
 * `cxxNativeAnimatedEnabled` over the stable flags, so a natively driven
 * `Animated` component is not rendered again through React after each
 * animation. Here: the app registers the plugin, and React Native still
 * gates that render on the flag, which an upgrade could rename or drop.
 */
const appDir = path.resolve(import.meta.dirname, "../..")

test("the app turns on React Native's C++ native animated backend", () => {
  expect(readFileSync(path.join(appDir, "app.config.ts"), "utf8")).toContain(
    '"./plugins/with-cxx-native-animated.cjs"'
  )
  expect(
    readFileSync(
      path.join(appDir, "plugins/with-cxx-native-animated.cjs"),
      "utf8"
    )
  ).toContain('const MARKER = "cxxNativeAnimatedEnabled"')
})

test("React Native skips the JS render after a native animation behind that flag", () => {
  const reactNativeDir = path.dirname(
    createRequire(import.meta.url).resolve("react-native/package.json")
  )
  const hook = readFileSync(
    path.join(
      reactNativeDir,
      "src/private/animated/createAnimatedPropsHook.js"
    ),
    "utf8"
  )
  expect(hook).toContain("ReactNativeFeatureFlags.cxxNativeAnimatedEnabled()")
})
