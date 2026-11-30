import {
  deriveOpeningHoursOwner,
  openingHoursTransports,
} from "@payky/core/modules/opening-hours/opening-hours-owner"
import { createSharedOwnerAtom, publicOwnerTransports } from "./shared-owner.ts"

/**
 * The active account's opening hours owner in the app Evolu
 * (opening-hours/0001), synced with the site's relay while it is read: the
 * opening hours screens write under it, and `AppEvoluConsumers` keeps it read
 * while the account's opening hours switch is on (opening-hours/0004).
 */
export const openingHoursOwnerAtom = createSharedOwnerAtom({
  derive: deriveOpeningHoursOwner,
  transports: publicOwnerTransports(openingHoursTransports),
})
