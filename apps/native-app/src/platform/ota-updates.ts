import Constants from "expo-constants"
import * as Updates from "expo-updates"
import { useEffect } from "react"
import { AppState } from "react-native"

/**
 * The update channels a device can follow (ota/0001). Every build asks for
 * production; a device switched to edge asks for edge until switched back,
 * which expo-updates keeps across launches.
 */
export const otaChannels = ["production", "edge"] as const
export type OtaChannel = (typeof otaChannels)[number]

/** A release build that takes updates; debug builds load Metro's bundle and e2e builds their own. */
export const otaUpdatesEnabled = (): boolean => Updates.isEnabled

/** The channel the device has followed since this launch, as expo-updates reports it. */
export const launchedOtaChannel = (): OtaChannel =>
  Updates.channel === "edge" ? "edge" : "production"

/**
 * Makes every later check ask for `channel`. Production is the build's own
 * header, so following it drops the override.
 */
export const followOtaChannel = (channel: OtaChannel): void =>
  Updates.setUpdateRequestHeadersOverride(
    channel === "production"
      ? null
      : {
          // The override replaces every header and may name only those the
          // build declares (app.config.ts), so it carries them along.
          ...Constants.expoConfig?.updates?.requestHeaders,
          "expo-channel-name": channel,
        }
  )

/**
 * Asks the server for a newer update on the followed channel and downloads
 * it; it starts on the next launch, or sooner once taken. A failed check or
 * download shows in `useUpdates()` and expo-updates' own log, so it is not
 * thrown.
 */
export async function fetchOtaUpdate(): Promise<void> {
  try {
    const check = await Updates.checkForUpdateAsync()
    if (check.isAvailable || check.isRollBackToEmbedded)
      await Updates.fetchUpdateAsync()
  } catch {}
}

/** Starts the app over on the downloaded update. */
export const takeOtaUpdate = (): void => {
  void Updates.reloadAsync()
}

const foregroundCheckIntervalMs = 15 * 60 * 1000

/**
 * `takeOtaUpdate` once an update is downloaded, else null. expo-updates
 * checks on every launch; a terminal can stay open for days, so this also
 * checks whenever the app returns to the foreground, at most every 15
 * minutes. Only for a build that takes updates (`otaUpdatesEnabled`).
 */
export function useOtaUpdate(): (() => void) | null {
  const { isUpdatePending } = Updates.useUpdates()
  useEffect(() => {
    let lastCheckAt = Date.now()
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") return
      if (Date.now() - lastCheckAt < foregroundCheckIntervalMs) return
      lastCheckAt = Date.now()
      void fetchOtaUpdate()
    })
    return () => subscription.remove()
  }, [])
  return isUpdatePending ? takeOtaUpdate : null
}
