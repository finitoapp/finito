import { getBusinessSite } from "@payky/core/integrations/business-site/business-site-client"
import { isSiteUrlUnder } from "@payky/core/integrations/business-site/site-template-contract"
import { loadSiteContent } from "@payky/core/modules/business-site/business-site-actions"
import type { BusinessSiteConnectionQueryRow } from "@payky/core/modules/business-site/business-site-queries"
import { useQuery } from "@tanstack/react-query"
import { nativeEnv } from "../../core/native-env.ts"
import { useAppRun } from "../../hooks/use-app-run.ts"
import { type SiteStatus, siteStatus } from "./site-form.ts"

/** How often a site waiting for the publish job is asked again. */
const waitingRefetchMs = 3_000

/**
 * Where a connected site stands (`siteStatus`): its API's answer against the
 * content this device would push, `undefined` while first asked. A save, a
 * new token or a new manifest is a new `updatedAt`, so it asks again; so
 * does opening the site's screen, and, while the site waits for the publish
 * job, every few seconds until the push lands. The list and the site's
 * screen share the answer. No focus hook: the list also renders in a wide
 * window's master pane, outside any navigator screen. A site outside this
 * build's sites host, as one synced from a dev build, is never asked, nor
 * pushed to: `unreachable`.
 */
export function useSiteStatus(
  connection: BusinessSiteConnectionQueryRow
): SiteStatus | undefined {
  const appRun = useAppRun()
  const reachable = isSiteUrlUnder(
    connection.url,
    nativeEnv.EXPO_PUBLIC_FINITO_SITES_URL
  )
  const { data, isError } = useQuery({
    queryKey: ["businessSite", connection.id, connection.updatedAt],
    queryFn: async () => {
      await using run = appRun()
      const [local, state] = await Promise.all([
        run.orThrow(loadSiteContent(connection)),
        run(getBusinessSite(connection)),
      ])
      return siteStatus(state, local)
    },
    enabled: reachable,
    retry: false,
    refetchInterval: (query) =>
      query.state.data === "waiting" ? waitingRefetchMs : false,
  })
  // The stored manifest unreadable or outdated here: nothing to compare with.
  return !reachable || isError ? "unreachable" : data
}
