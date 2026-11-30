import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import type { FeatureToggle } from "@payky/core/modules/app-settings/app-settings-types"
import { isFeatureEnabled } from "@payky/core/modules/app-settings/app-settings-utils"
import { useAtomValue } from "jotai"
import { accountAtom } from "../atoms/account.ts"
import { useEvoluQuery } from "./use-evolu-query.ts"

/**
 * Whether the account has switched `feature` on (settings/0009): off until
 * the settings row is there (before onboarding, or before it syncs), and
 * always off in a demo account, which never syncs (demo-data/0001), so it
 * has no business site to show or keep updated. Suspends on the settings
 * query like any `useEvoluQuery`.
 */
export function useFeatureEnabled(feature: FeatureToggle): boolean {
  const demo = useAtomValue(accountAtom).demo !== null
  const [settings] = useEvoluQuery(settingsQuery).data
  return !demo && isFeatureEnabled(settings, feature)
}
