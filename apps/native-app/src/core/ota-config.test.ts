import { createHash } from "node:crypto"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import { SourceSkips } from "expo/fingerprint"
import { expect, test, vi } from "vitest"
import appConfig from "../../app.config.ts"

const appDir = path.resolve(import.meta.dirname, "../..")
const fingerprintConfig = createRequire(import.meta.url)(
  "../../fingerprint.config.cjs"
) as {
  readonly sourceSkips: number
  readonly extraSources: ReadonlyArray<{ readonly filePath: string }>
  readonly ignorePaths: ReadonlyArray<string>
  readonly fileHookTransform: (
    source: { readonly type: "contents"; readonly id: string },
    chunk: string
  ) => string
}

/**
 * Over-the-air updates (ota/0002): an update reaches every APK with the same
 * native code, of whichever release, so the runtime is the fingerprint
 * without the version every release bumps.
 */
test("the runtime is the native fingerprint, whatever the version", () => {
  expect(appConfig.runtimeVersion).toEqual({ policy: "fingerprint" })
  expect(fingerprintConfig.sourceSkips & SourceSkips.ExpoConfigVersions).toBe(
    SourceSkips.ExpoConfigVersions
  )
})

/**
 * The config names the icon font only by its source folder and the data
 * extraction rules not at all, yet plugins copy both into the APK: an update
 * drawing a glyph the APK's font lacks would draw nothing.
 */
test("the runtime covers the files plugins copy into the APK", () => {
  const hashed = fingerprintConfig.extraSources.map((source) => source.filePath)
  for (const file of [
    "assets/icons/nanoicons/lucide.ttf",
    "plugins/data_extraction_rules.xml",
  ]) {
    expect(hashed).toContain(file)
    expect(existsSync(path.join(appDir, file))).toBe(true)
  }
})

/**
 * A package is hashed by name and version only, and the root `patches/` not
 * at all: an update would reach APKs built without a patch to native code.
 */
test("the runtime covers every patch to native code", () => {
  const nativeFile =
    /(^|\/)(android|ios)\/|\.(java|kt|kts|gradle|c|cc|cpp|h|hpp|m|mm|swift)$|CMakeLists\.txt$/
  expect(nativeFile.test("android/src/main/java/A.java")).toBe(true)
  expect(nativeFile.test("Libraries/ReactNative/UIManager.js")).toBe(false)
  const hashed = fingerprintConfig.extraSources.map((source) => source.filePath)
  const patchesDir = path.resolve(appDir, "../../patches")
  for (const name of readdirSync(patchesDir)) {
    const files = [
      ...readFileSync(path.join(patchesDir, name), "utf8").matchAll(
        /^diff --git a\/(\S+)/gm
      ),
    ].map((match) => match[1] ?? "")
    expect(files.length).toBeGreaterThan(0)
    if (files.some((file) => nativeFile.test(file)))
      expect(hashed).toContain(`../../patches/${name}`)
  }
})

/** ota/0005: an update reaches the APKs without the module and with it. */
test("the runtime leaves out the password manager module and no other", () => {
  expect(fingerprintConfig.ignorePaths).toEqual([
    "modules/finito-password-manager/android/**/*",
  ])
  const autolinked = (id: string, ...packageNames: ReadonlyArray<string>) =>
    fingerprintConfig.fileHookTransform(
      { type: "contents", id },
      JSON.stringify({
        extraDependencies: [],
        modules: packageNames.map((packageName) => ({ packageName })),
      })
    )
  const id = "expoAutolinkingConfig:android"
  expect(autolinked(id, "finito-nfc", "finito-password-manager")).toBe(
    autolinked(id, "finito-nfc")
  )
  expect(autolinked(id, "finito-nfc")).toContain("finito-nfc")
  expect(autolinked("other", "finito-password-manager")).toContain(
    "finito-password-manager"
  )
})

/**
 * The runtime does not see this module, so an update could call into an APK
 * holding another version of it. To change the module, first put it back
 * into the runtime (`fingerprint.config.cjs`, ota/0005) and delete this test.
 */
test("the module left out of the runtime does not change", () => {
  const moduleDir = path.join(appDir, "modules/finito-password-manager/android")
  const hash = createHash("sha256")
  for (const file of [
    "build.gradle",
    "src/main/java/fit/finito/passwordmanager/FinitoPasswordManagerModule.kt",
  ])
    hash.update(readFileSync(path.join(moduleDir, file)))
  expect(hash.digest("hex")).toBe(
    "b4a6196680bd7ab99d88213ef3f50a7b3e522fbc781a79c5fd7a473cfa6e0e27"
  )
})

/**
 * The request headers are part of the fingerprint, so a build per channel
 * would be a runtime per channel, and a device switched to edge would find no
 * update for its own.
 */
test("every build asks for production, so both channels share one runtime", () => {
  expect(appConfig.updates.requestHeaders["expo-channel-name"]).toBe(
    "production"
  )
})

/** The server holds no key: the app trusts only the committed certificate. */
test("takes only updates signed for the committed certificate", () => {
  expect(appConfig.updates.codeSigningCertificate).toBe(
    "./certs/certificate.pem"
  )
  expect(existsSync(path.join(appDir, "certs/certificate.pem"))).toBe(true)
  expect(appConfig.updates.codeSigningMetadata).toEqual({
    keyid: "main",
    alg: "rsa-v1_5-sha256",
  })
})

test("an e2e build runs the bundle it was built with", async () => {
  vi.stubEnv("EXPO_PUBLIC_PAYKY_E2E", "1")
  vi.resetModules()
  const { default: e2eConfig } = await import("../../app.config.ts")
  vi.unstubAllEnvs()
  expect(appConfig.updates.enabled).toBe(true)
  expect(e2eConfig.updates.enabled).toBe(false)
})
