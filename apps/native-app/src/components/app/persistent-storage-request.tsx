import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { useEffect } from "react"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { requestPersistentStorage } from "../../platform/storage-persistence"

/**
 * Asks the browser to keep the PWA's data once the device holds an onboarded
 * account, not on the welcome screen, where Firefox's prompt would come
 * before there is anything to keep. Mount inside a Suspense of its own: it
 * suspends on each account switch.
 */
export function PersistentStorageRequest() {
  const onboarded = useEvoluQuery(settingsQuery).data[0] !== undefined

  useEffect(() => {
    if (onboarded) void requestPersistentStorage()
  }, [onboarded])

  return null
}
