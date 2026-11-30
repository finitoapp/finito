import { SqliteBoolean } from "@evolu/common"
import { type InferTable, NonEmptyString255Schema } from "../shared/schema.ts"
import { BusinessSiteId, SiteSlugSchema } from "./business-site-types.ts"

/**
 * What the account's public page at `sites.finito.fit/<slug>` shows: one
 * row, at `businessSiteId`, under the account's site owner only. Whoever
 * holds the owner's readonly half reads every value it ever held, deleted
 * ones too, so nothing private belongs here (`business-site-actions.ts` is
 * its one writer).
 */
export const businessSite = {
  id: BusinessSiteId,
  /** Well-formed; a reserved slug is refused where it is claimed or served. */
  slug: SiteSlugSchema,
  /** Off: the page answers 404, while the slug stays claimed. */
  published: SqliteBoolean,
  name: NonEmptyString255Schema.nullable(),
  description: NonEmptyString255Schema.nullable(),
  address: NonEmptyString255Schema.nullable(),
  phone: NonEmptyString255Schema.nullable(),
  email: NonEmptyString255Schema.nullable(),
  openingHours: NonEmptyString255Schema.nullable(),
  /**
   * The readonly half of the account's offer owner, as JSON
   * (`encodeLinkedOfferOwner`), or null while no offers are linked. Written
   * only by `linkBusinessSiteOffers`; the site reads the account's offers
   * through it (`decodeLinkedOfferOwner`). Public like every column here:
   * whoever reads the site owner reads the offer owner too.
   */
  offerOwner: NonEmptyString255Schema.nullable(),
} as const

export type BusinessSiteRow = InferTable<typeof businessSite>
