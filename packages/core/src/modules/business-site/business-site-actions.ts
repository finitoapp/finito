import {
  ok,
  type SharedOwner,
  type SharedReadonlyOwner,
  sqliteFalse,
  sqliteTrue,
  type Task,
} from "@evolu/common"

import type { EvoluDep } from "../shared/evolu-deps.ts"
import { runMutationWithCompletion } from "../shared/evolu-utils.ts"
import type { NonEmptyString255 } from "../shared/schema.ts"
import { businessSiteQuery } from "./business-site-queries.ts"
import { businessSiteId, type SiteSlug } from "./business-site-types.ts"
import { encodeLinkedOfferOwner } from "./business-site-utils.ts"

/**
 * Writes the whole business site under the site owner, the one place
 * `businessSite` is written (`business-site-isolation.test.ts`). The owner's
 * readonly half reveals its whole history, so only what the page shows goes
 * in. Registering the slug with the site is the caller's, once this resolves.
 * The upsert names every column but `offerOwner`, and Evolu writes only the
 * columns a change names, so a save keeps the offers' link.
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

/**
 * Links the account's offers to its business site: the offer owner's
 * readonly half in the site row's `offerOwner`, its one writer, under the
 * site owner. An `update` of that column alone. Evolu applies any change as
 * an upsert, though, so it would create a row with no slug, which the site
 * cannot read; with no site row it writes nothing, nor when the row already
 * links this owner.
 */
export const linkBusinessSiteOffers =
  ({
    siteOwner,
    offerOwner,
  }: {
    readonly siteOwner: SharedOwner
    readonly offerOwner: SharedReadonlyOwner
  }): Task<void, never, EvoluDep> =>
  async (run) => {
    const link = encodeLinkedOfferOwner(offerOwner)
    const [site] = await run.deps.evolu.loadQuery(
      businessSiteQuery(siteOwner.id)
    )
    if (site === undefined || site.offerOwner === link) return ok()
    await runMutationWithCompletion((options) =>
      run.deps.evolu.update(
        "businessSite",
        { id: businessSiteId, offerOwner: link },
        { ...options, owner: siteOwner }
      )
    )
    return ok()
  }
