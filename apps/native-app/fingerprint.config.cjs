const { DEFAULT_SOURCE_SKIPS, SourceSkips } = require("expo/fingerprint")

/**
 * The runtime version of over-the-air updates (ota/0001) hashes the native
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
  // The config names the certificate by path only; a new certificate changes
  // what the APK trusts, so it is a new runtime.
  extraSources: [
    {
      type: "file",
      filePath: "certs/certificate.pem",
      reasons: ["expoUpdatesCodeSigningCertificate"],
    },
  ],
}
