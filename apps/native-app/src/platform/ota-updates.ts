import Constants from "expo-constants"
import * as Updates from "expo-updates"
import { useEffect } from "react"
import { AppState } from "react-native"
import { z } from "zod"

export const otaUpdatesEnabled = () => Updates.isEnabled && !__DEV__
export type OtaChannel = "production" | "edge"

// The selected channel may already have changed since this bundle launched.
const branch = z.object({ branch: z.enum(["production", "edge"]) })
export function runningOtaChannel(): OtaChannel | undefined {
  // An emergency launch runs the embedded bundle without reporting it as one.
  if (Updates.isEmbeddedLaunch || Updates.isEmergencyLaunch) return "production"
  const manifest = Updates.manifest
  if (!manifest) return undefined
  const metadata = "metadata" in manifest ? manifest.metadata : undefined
  const extra = "extra" in manifest ? manifest.extra : undefined
  return (
    branch.safeParse(metadata).data?.branch ??
    branch.safeParse(extra).data?.branch
  )
}

export const runningCommit = z
  .string()
  .regex(/^[0-9a-f]{8}$/)
  .safeParse(Constants.expoConfig?.extra?.commit).data

// Expo persists the override but exposes the launch channel until restart.
export let otaChannel: OtaChannel =
  Updates.channel === "edge" ? "edge" : "production"

export function setOtaChannel(channel: OtaChannel) {
  Updates.setUpdateRequestHeadersOverride(
    channel === "production"
      ? null
      : {
          ...Constants.expoConfig?.updates?.requestHeaders,
          "expo-channel-name": channel,
        }
  )
  otaChannel = channel
}

export async function checkForOtaUpdate() {
  const check = await Updates.checkForUpdateAsync()
  if (!check.isAvailable && !check.isRollBackToEmbedded) return false
  const result = await Updates.fetchUpdateAsync()
  return result.isNew || result.isRollBackToEmbedded
}

async function takeOtaUpdate() {
  try {
    await Updates.reloadAsync()
    return true
  } catch {
    return false
  }
}

// Expo checks at launch. A terminal may stay open for days.
export function useOtaUpdate() {
  const { isUpdatePending } = Updates.useUpdates()
  useEffect(() => {
    // The embedded bundle belongs to production. Avoid repeated emergency launches.
    if (Updates.isEmergencyLaunch && otaChannel === "edge") {
      try {
        setOtaChannel("production")
      } catch {}
    }
    let lastCheckAt = Date.now()
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active" || Date.now() - lastCheckAt < 15 * 60 * 1000)
        return
      lastCheckAt = Date.now()
      void checkForOtaUpdate().catch(() => {})
    })
    return () => subscription.remove()
  }, [])
  return isUpdatePending ? takeOtaUpdate : null
}
