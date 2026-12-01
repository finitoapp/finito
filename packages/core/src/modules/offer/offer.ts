import type { IndexesConfig } from "@evolu/common/local-first"

import { CatalogItemId } from "../catalog-item/catalog-item-types.ts"
import {
  FiatCurrencySchema,
  type InferTable,
  IntegerSchema,
  NonEmptyString255Schema,
  NonNegativeIntegerSchema,
  TimestampMsSchema,
} from "../shared/schema.ts"
import {
  OfferId,
  OfferLineAvailabilitySchema,
  OfferLineId,
  OfferSectionId,
  OfferStatusSchema,
} from "./offer-types.ts"

/*
 * The three offer tables hold rows under the account's offer owner only
 * (`offer-owner.ts`), and `offer-actions.ts` is their one writer. Whoever
 * held the owner's readonly half would read every value these rows ever
 * held: drafts, deleted rows and earlier prices included. A business site
 * gets only the offer its form picks, pushed (business-site/0009), but
 * nothing private belongs here.
 */

/** A named selection of what the business sells, on its site while live. */
export const offer = {
  id: OfferId,
  name: NonEmptyString255Schema,
  status: OfferStatusSchema,
  /**
   * The validity window in epoch ms, so comparing it with now needs no
   * timezone; `null` leaves that side open.
   */
  validFrom: TimestampMsSchema.nullable(),
  validTo: TimestampMsSchema.nullable(),
} as const

/** A heading inside an offer (Soups, Mains). Public, like `offer`. */
export const offerSection = {
  id: OfferSectionId,
  offerId: OfferId,
  name: NonEmptyString255Schema,
  sortOrder: NonNegativeIntegerSchema,
} as const

/**
 * One dish in a section: a copy of a catalog item's name, description and
 * price, made once and edited here (a catalog change never reaches it).
 * Public, like `offer`.
 */
export const offerLine = {
  id: OfferLineId,
  offerSectionId: OfferSectionId,
  /**
   * The item it was copied from, `null` for a line typed in the editor:
   * never shown, read only by the editor to mark the items already in the
   * offer (offer/0012).
   */
  catalogItemId: CatalogItemId.nullable(),
  name: NonEmptyString255Schema,
  description: NonEmptyString255Schema.nullable(),
  currency: FiatCurrencySchema,
  /** Minor units. */
  unitAmount: IntegerSchema,
  /** `null` is available. */
  availability: OfferLineAvailabilitySchema.nullable(),
  sortOrder: NonNegativeIntegerSchema,
  /**
   * The library product the line's catalog item came from (offer/0005): its
   * picture is resolved through the loaded library each time it is shown, as
   * an item's is (catalog/0006), never copied as a URL. `null` without one,
   * or once unlinked.
   */
  libraryProductId: NonEmptyString255Schema.nullable(),
} as const

/** An offer's sections and a section's lines are always read by their parent. */
export const offerIndexes = ((create) => [
  create("offerSection_offerId").on("offerSection").column("offerId"),
  create("offerLine_offerSectionId").on("offerLine").column("offerSectionId"),
]) satisfies IndexesConfig

export type OfferRow = InferTable<typeof offer>
export type OfferSectionRow = InferTable<typeof offerSection>
export type OfferLineRow = InferTable<typeof offerLine>
