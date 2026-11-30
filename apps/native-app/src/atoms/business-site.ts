import {
  businessSiteTransports,
  deriveBusinessSiteOwner,
} from "@payky/core/modules/business-site/business-site-owner"
import { createSharedOwnerAtom, publicOwnerTransports } from "./shared-owner.ts"

/**
 * The active account's site owner in the app Evolu, synced with the relay the
 * business site reads (`businessSiteTransports`) while it is read: the
 * Website tab writes under it, and `AppEvoluConsumers` keeps it read while
 * the account is active and its website switch is on (business-site/0007).
 */
export const businessSiteOwnerAtom = createSharedOwnerAtom({
  derive: deriveBusinessSiteOwner,
  transports: publicOwnerTransports(businessSiteTransports),
})
