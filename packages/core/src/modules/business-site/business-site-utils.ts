import type { SharedReadonlyOwner } from "@evolu/common"
import { z } from "zod"
import { SiteOwnerSchema } from "../../integrations/business-site/business-site-contract.ts"
import { jsonCodec } from "../../zod-utils.ts"
import { NonEmptyString255 } from "../shared/schema.ts"

// Here, not in `business-site-types.ts`: the contract imports the types, so a
// types file importing the contract's codec would close a cycle.
const LinkedOfferOwnerSchema = jsonCodec(SiteOwnerSchema)

/**
 * The offer owner's readonly half as the site row's `offerOwner` holds it:
 * the registration body's JSON, about 100 characters.
 */
export const encodeLinkedOfferOwner = (
  owner: SharedReadonlyOwner
): NonEmptyString255 =>
  NonEmptyString255(z.encode(LinkedOfferOwnerSchema, owner))

/**
 * The offer owner a site row links, or null when it links none or its value
 * is no owner; Finito and the site read the column through it alike.
 */
export const decodeLinkedOfferOwner = (
  value: string | null
): SharedReadonlyOwner | null => {
  if (value === null) return null
  const owner = z.safeDecode(LinkedOfferOwnerSchema, value)
  return owner.success ? owner.data : null
}
