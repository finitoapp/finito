const { DEFAULT_SOURCE_SKIPS, SourceSkips } = require("expo/fingerprint")

/**
 * A native module the app runs without, left out of the runtime so that one
 * update reaches v26.12.1, built before it, and the APKs that have it
 * (ota/0005). Remove this with `ignorePaths` and `fileHookTransform` at the
 * next change of the runtime, or before the module itself changes.
 */
const optionalModule = "finito-password-manager"

/**
 * The runtime version of over-the-air updates (ota/0002) hashes the native
 * side only. Every release bumps `version` and `android.versionCode`, so they
 * are skipped (the default preset already does; named here because the
 * decision rests on it): an update reaches each APK with the same native
 * code, of whichever release. `extra` carries nothing native, and neither
 * do the package's scripts or `.gitignore`, which the default hashes too: a
 * new script would otherwise cut every APK off from updates.
 *
 * @type {import("expo/fingerprint").Config}
 */
module.exports = {
  sourceSkips:
    DEFAULT_SOURCE_SKIPS |
    SourceSkips.ExpoConfigVersions |
    SourceSkips.ExpoConfigExtraSection |
    SourceSkips.PackageJsonScriptsAll |
    SourceSkips.GitIgnore,
  ignorePaths: [`modules/${optionalModule}/android/**/*`],
  // The list of autolinked modules names it too.
  fileHookTransform: (source, chunk) => {
    if (
      source.type !== "contents" ||
      source.id !== "expoAutolinkingConfig:android" ||
      chunk === null
    )
      return chunk
    const config = JSON.parse(chunk.toString())
    return JSON.stringify({
      ...config,
      modules: config.modules.filter(
        ({ packageName }) => packageName !== optionalModule
      ),
    })
  },
  // The config names the certificate by path only; a new certificate changes
  // what the APK trusts, so it is a new runtime.
  extraSources: [
    {
      type: "file",
      filePath: "certs/certificate.pem",
      reasons: ["expoUpdatesCodeSigningCertificate"],
    },
    // Files config plugins copy into the APK, which the config names by
    // folder or not at all: an update drawing a glyph the APK's icon font
    // lacks (`LucideGlyph`) would draw nothing.
    {
      type: "file",
      filePath: "assets/icons/nanoicons/lucide.ttf",
      reasons: ["nanoIconsFont"],
    },
    {
      type: "file",
      filePath: "plugins/data_extraction_rules.xml",
      reasons: ["withNoDataExtraction"],
    },
    // A package is hashed by name and version, the root `patches/` not at
    // all: a patch to a package's native code goes here, as
    // `../../patches/<name>.patch` (none does yet; ota-config.test.ts).
  ],
}
