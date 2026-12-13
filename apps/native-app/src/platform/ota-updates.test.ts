import { beforeEach, expect, test, vi } from "vitest"

const updates = vi.hoisted(() => ({
  channel: "production",
  isEmbeddedLaunch: false,
  manifest: {} as Record<string, unknown>,
  useUpdates: () => ({ isUpdatePending: false }),
  isEmergencyLaunch: false,
  setUpdateRequestHeadersOverride: vi.fn(),
  checkForUpdateAsync: vi.fn(),
  fetchUpdateAsync: vi.fn(),
}))

vi.mock("expo-updates", () => updates)
vi.mock("expo-constants", () => ({
  default: {
    expoConfig: {
      extra: { commit: "a1234567" },
      updates: {
        requestHeaders: {
          "expo-app-id": "app",
          "expo-channel-name": "production",
          "xprem-branch": "",
        },
      },
    },
  },
}))
vi.mock("react-native", () => ({ AppState: { addEventListener: vi.fn() } }))
vi.mock("react", () => ({ useEffect: (effect: () => void) => effect() }))

import * as ota from "./ota-updates.ts"

beforeEach(() => {
  updates.isEmbeddedLaunch = false
  updates.manifest = {}
  updates.isEmergencyLaunch = false
  ota.setOtaChannel("production")
  vi.clearAllMocks()
})

test("edge keeps the app headers and production clears the override", () => {
  ota.setOtaChannel("edge")
  expect(updates.setUpdateRequestHeadersOverride).toHaveBeenCalledWith({
    "expo-app-id": "app",
    "expo-channel-name": "edge",
    "xprem-branch": "",
  })
  ota.setOtaChannel("production")
  expect(updates.setUpdateRequestHeadersOverride).toHaveBeenLastCalledWith(null)
})

test("an empty channel stays selected without downloading", async () => {
  ota.setOtaChannel("edge")
  updates.checkForUpdateAsync.mockResolvedValue({ isAvailable: false })
  expect(await ota.checkForOtaUpdate()).toBe(false)
  expect(updates.fetchUpdateAsync).not.toHaveBeenCalled()
  expect(ota.otaChannel).toBe("edge")
})

test("an emergency launch on edge restores production", () => {
  ota.setOtaChannel("edge")
  updates.isEmergencyLaunch = true
  ota.useOtaUpdate()
  expect(updates.setUpdateRequestHeadersOverride).toHaveBeenLastCalledWith(null)
})

test("checks download updates and rollbacks", async () => {
  for (const result of [
    { isAvailable: true, isNew: true },
    { isRollBackToEmbedded: true },
  ]) {
    updates.checkForUpdateAsync.mockResolvedValue(result)
    updates.fetchUpdateAsync.mockResolvedValue(result)
    expect(await ota.checkForOtaUpdate()).toBe(true)
  }
})

test("the running version follows the bundle even after switching channels", () => {
  ota.setOtaChannel("edge")
  updates.isEmbeddedLaunch = true
  expect(ota.runningOtaChannel()).toBe("production")
  expect(ota.runningCommit).toBe("a1234567")
  updates.isEmbeddedLaunch = false
  updates.isEmergencyLaunch = true
  expect(ota.runningOtaChannel()).toBe("production")
  updates.isEmergencyLaunch = false
  ota.setOtaChannel("production")
  updates.manifest = { metadata: { branch: "edge" } }
  expect(ota.runningOtaChannel()).toBe("edge")
  updates.manifest = { extra: { branch: "edge" } }
  expect(ota.runningOtaChannel()).toBe("edge")
  updates.manifest = { metadata: { branch: "other" } }
  expect(ota.runningOtaChannel()).toBeUndefined()
})
