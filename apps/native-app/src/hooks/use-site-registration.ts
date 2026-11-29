import {
  createSharedReadonlyOwner,
  ok,
  type PositiveDuration,
  type SharedOwner,
  sleep,
  type Task,
} from "@evolu/common"
import type { FetchDep } from "@payky/core/deps"
import {
  type BusinessSiteApiError,
  registerBusinessSite,
} from "@payky/core/integrations/business-site/business-site-client"
import type { RegisterBusinessSiteAnswer } from "@payky/core/integrations/business-site/business-site-contract"
import { skipToken, useQuery } from "@tanstack/react-query"
import { nativeEnv } from "../core/native-env.ts"
import { useAppRun } from "./use-app-run.ts"

/** Where the saved site stands with the site registry. */
export type SiteRegistration =
  | { readonly status: "live"; readonly url: string }
  | {
      readonly status: "taken" | "reserved" | "invalid" | "waitingForSync"
    }

/**
 * What an answer means for the slug just saved, or `null` while the relay has
 * not got the save: `notSynced`, or an answer about another slug, which the
 * server read from the row as it was before.
 */
export const registrationOutcome = (
  answer: RegisterBusinessSiteAnswer,
  savedSlug: string
): SiteRegistration | null => {
  switch (answer.status) {
    case "notSynced":
      return null
    case "invalid":
      return { status: "invalid" }
    case "registered":
      return answer.slug === savedSlug
        ? { status: "live", url: answer.url }
        : null
    case "taken":
    case "reserved":
      return answer.slug === savedSlug ? { status: answer.status } : null
  }
}

/** The pauses between tries while a save travels to the relay, 15 s in all. */
const syncWaits: ReadonlyArray<PositiveDuration> = ["1s", "2s", "4s", "8s"]

/**
 * Registers the site whose slug was just saved, asking again with a growing
 * pause while the relay has not got the save; `waitingForSync` once it still
 * has not. The server reads the slug from the owner's data, so it gets only
 * the readonly half.
 */
export const registerSavedSite =
  ({
    baseUrl,
    owner,
    slug,
    waits = syncWaits,
  }: {
    readonly baseUrl: string
    readonly owner: SharedOwner
    readonly slug: string
    readonly waits?: ReadonlyArray<PositiveDuration>
  }): Task<SiteRegistration, BusinessSiteApiError, FetchDep> =>
  async (run) => {
    const readonlyOwner = createSharedReadonlyOwner(owner)
    for (const wait of [null, ...waits]) {
      if (wait !== null) await run.ok(sleep(wait))
      const answer = await run(
        registerBusinessSite({ baseUrl, owner: readonlyOwner })
      )
      if (!answer.ok) return answer
      const outcome = registrationOutcome(answer.value, slug)
      if (outcome !== null) return ok(outcome)
    }
    return ok({ status: "waitingForSync" })
  }

/**
 * How long a registration that has not settled waits before it asks again:
 * the device offline, the site out of reach, or the save still on its way
 * to the relay.
 */
const unsettledRetryMs = 60_000

/**
 * The saved site's registration with the site registry, one query per state
 * of the row: a save is a new `updatedAt`, so a new registration, one synced
 * from another device included. `AppEvoluConsumers` keeps it running for the
 * active account, so a save registers after the merchant leaves the website
 * screen, which reads the same query to show where the site stands. Opening
 * the screen with no answer cached registers too: the server reads the slug
 * from what the relay holds, so registering an unchanged site changes
 * nothing. An answer that has not settled asks again each minute.
 */
export const useSiteRegistration = ({
  owner,
  slug,
  updatedAt,
}: {
  readonly owner: SharedOwner
  /** `null` while the account has saved no site: nothing to register. */
  readonly slug: string | null
  readonly updatedAt: string | null
}) => {
  const appRun = useAppRun()
  return useQuery({
    queryKey: ["businessSite", "registration", owner.id, slug, updatedAt],
    queryFn:
      slug === null
        ? skipToken
        : async () => {
            await using run = appRun()
            const result = await run(
              registerSavedSite({
                baseUrl: nativeEnv.EXPO_PUBLIC_FINITO_SITES_URL,
                owner,
                slug,
              })
            )
            if (!result.ok) throw result.error
            return result.value
          },
    retry: false,
    staleTime: Number.POSITIVE_INFINITY,
    refetchInterval: (query) =>
      query.state.status === "error" ||
      query.state.data?.status === "waitingForSync"
        ? unsettledRetryMs
        : false,
  })
}
