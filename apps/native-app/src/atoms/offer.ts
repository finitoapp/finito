import { businessSiteTransports } from "@payky/core/modules/business-site/business-site-owner"
import { deriveOfferOwner } from "@payky/core/modules/offer/offer-owner"
import { createSharedOwnerAtom, publicOwnerTransports } from "./shared-owner.ts"

/**
 * The active account's offer owner in the app Evolu (offer/0001), synced with
 * the site's relay while it is read: the Offers tab writes under it, and
 * `AppEvoluConsumers` keeps it read while the account's offers switch is on
 * (offer/0004).
 */
export const offerOwnerAtom = createSharedOwnerAtom({
  derive: deriveOfferOwner,
  transports: publicOwnerTransports(businessSiteTransports),
})
