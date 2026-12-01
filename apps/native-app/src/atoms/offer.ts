import { deriveOfferOwner } from "@payky/core/modules/offer/offer-owner"
import { publicOwnerRelayTransports } from "@payky/core/modules/shared/public-owner-relay"
import { createSharedOwnerAtom, publicOwnerTransports } from "./shared-owner.ts"

/**
 * The active account's offer owner in the app Evolu (offer/0006), synced with
 * its relay while it is read: the Offers tab writes under it, and
 * `AppEvoluConsumers` keeps it read while the account's offers switch is on
 * (offer/0008).
 */
export const offerOwnerAtom = createSharedOwnerAtom({
  derive: deriveOfferOwner,
  transports: publicOwnerTransports(publicOwnerRelayTransports),
})
