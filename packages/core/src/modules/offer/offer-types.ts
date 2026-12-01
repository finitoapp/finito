import { id } from "@evolu/common"
import { z } from "zod"
import { standardSchemaToZod } from "../../zod-utils.ts"

export const OfferIdRaw = id("Offer")
export const OfferId = standardSchemaToZod(OfferIdRaw)
export type OfferId = typeof OfferIdRaw.Output

export const OfferSectionIdRaw = id("OfferSection")
export const OfferSectionId = standardSchemaToZod(OfferSectionIdRaw)
export type OfferSectionId = typeof OfferSectionIdRaw.Output

export const OfferLineIdRaw = id("OfferLine")
export const OfferLineId = standardSchemaToZod(OfferLineIdRaw)
export type OfferLineId = typeof OfferLineIdRaw.Output

/** A `published` offer is on a business site that picks it while its validity holds (`isOfferLive`). */
export const OfferStatusSchema = z.enum(["draft", "published"])
export type OfferStatus = z.output<typeof OfferStatusSchema>

/**
 * A line that is not simply available, which is `null`: a `soldOut` one is
 * shown struck through, a `hidden` one is left off the site.
 */
export const OfferLineAvailabilitySchema = z.enum(["soldOut", "hidden"])
export type OfferLineAvailability = z.output<typeof OfferLineAvailabilitySchema>
