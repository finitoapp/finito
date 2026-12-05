const { withMainApplication } = require("expo/config-plugins")

const MARKER = "cxxNativeAnimatedEnabled"

const IMPORTS = [
  "import com.facebook.react.internal.featureflags.ReactNativeFeatureFlags",
  "import com.facebook.react.internal.featureflags.ReactNativeNewArchitectureFeatureFlagsDefaults",
]

/**
 * React Native's stable feature flags plus `cxxNativeAnimatedEnabled`, which
 * only its Canary release level turns on (0.88). Without it, Fabric renders
 * a natively driven `Animated` component again through React after every
 * animation it runs, and every such component again whenever a scroll
 * anywhere ends (`createAnimatedPropsHook.js`): ~32 of the ~38 updates a tab
 * switch scheduled on a PAX A920Pro, each a pass over the whole tree. With
 * it the animations finish in C++ and nothing goes back through React; tab
 * switches, first tab opens and scrolling took 6-8 % less JS time.
 *
 * `loadReactNative` has already set the flags of the release level by then,
 * so they are replaced: the stable defaults, the one flag changed. Another
 * release level (`-PreactNativeReleaseLevel=canary`) keeps its own flags.
 */
const OVERRIDE = `
    if (DefaultNewArchitectureEntryPoint.releaseLevel == ReleaseLevel.STABLE) {
      ReactNativeFeatureFlags.dangerouslyForceOverride(
        object : ReactNativeNewArchitectureFeatureFlagsDefaults() {
          override fun ${MARKER}(): Boolean = true
        }
      )
    }`

/** @type {import("expo/config-plugins").ConfigPlugin} */
const withCxxNativeAnimated = (config) =>
  withMainApplication(config, (applicationConfig) => {
    const { language, contents } = applicationConfig.modResults
    if (language !== "kt") throw new Error("MainApplication is not Kotlin")
    if (contents.includes(MARKER)) return applicationConfig

    const load = "loadReactNative(this)"
    if (!contents.includes(load))
      throw new Error("MainApplication does not call loadReactNative(this)")
    const imports = IMPORTS.filter((line) => !contents.includes(line))
    applicationConfig.modResults.contents = contents
      .replace(/^(package .*\n)/mu, `$1\n${imports.join("\n")}\n`)
      .replace(load, `${load}${OVERRIDE}`)
    return applicationConfig
  })

module.exports = withCxxNativeAnimated
