import { existsSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import { SourceSkips } from "expo/fingerprint"
import { expect, test, vi } from "vitest"
import appConfig from "../../app.config.ts"

const appDir = path.resolve(import.meta.dirname, "../..")
const fingerprintConfig = createRequire(import.meta.url)(
  "../../fingerprint.config.cjs"
) as { readonly sourceSkips: number }

/**
 * Over-the-air updates (ota/0001): an update reaches every APK with the same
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
