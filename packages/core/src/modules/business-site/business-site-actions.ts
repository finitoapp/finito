import {
  ok,
  type SharedOwner,
  sqliteFalse,
  sqliteTrue,
  type Task,
} from "@evolu/common"

import type { EvoluDep } from "../shared/evolu-deps.ts"
import { runMutationWithCompletion } from "../shared/evolu-utils.ts"
import type { NonEmptyString255 } from "../shared/schema.ts"
import { businessSiteId, type SiteSlug } from "./business-site-types.ts"

/**
 * Writes the whole business site under the site owner, the one place
 * `businessSite` is written (`business-site-isolation.test.ts`). The owner's
 * readonly half reveals its whole history, so only what the page shows goes
 * in. Registering the slug with the site is the caller's, once this resolves.
 */
export const saveBusinessSite =
  (input: {
    readonly owner: SharedOwner
    readonly slug: SiteSlug
    readonly published: boolean
    readonly name: NonEmptyString255 | null
    readonly description: NonEmptyString255 | null
    readonly address: NonEmptyString255 | null
    readonly phone: NonEmptyString255 | null
    readonly email: NonEmptyString255 | null
    readonly openingHours: NonEmptyString255 | null
  }): Task<void, never, EvoluDep> =>
  async (run) => {
    await runMutationWithCompletion((options) =>
      run.deps.evolu.upsert(
        "businessSite",
        {
          id: businessSiteId,
          slug: input.slug,
          published: input.published ? sqliteTrue : sqliteFalse,
          name: input.name,
          description: input.description,
          address: input.address,
          phone: input.phone,
          email: input.email,
          openingHours: input.openingHours,
        },
        { ...options, owner: input.owner }
      )
    )
    return ok()
  }
