import { deriveOpeningHoursOwner } from "@payky/core/modules/opening-hours/opening-hours-owner"
import { publicOwnerRelayTransports } from "@payky/core/modules/shared/public-owner-relay"
import { createSharedOwnerAtom, publicOwnerTransports } from "./shared-owner.ts"

/**
 * The active account's opening hours owner in the app Evolu
 * (opening-hours/0005), synced with its relay while it is read: the
 * opening hours screens write under it, and `AppEvoluConsumers` keeps it read
 * while the account's opening hours switch is on (opening-hours/0004).
 */
export const openingHoursOwnerAtom = createSharedOwnerAtom({
  derive: deriveOpeningHoursOwner,
  transports: publicOwnerTransports(publicOwnerRelayTransports),
})
