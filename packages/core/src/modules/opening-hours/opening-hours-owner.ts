import {
  type AppOwner,
  createOwnerWebSocketTransport,
  createSharedOwner,
  createSlip21,
  type NonEmptyReadonlyArray,
  type OwnerId,
  OwnerSecret,
  type OwnerTransport,
  type SharedOwner,
} from "@evolu/common"
import { businessSiteRelayUrl } from "../business-site/business-site-owner.ts"

/**
 * The account's opening hours owner, which holds only the opening hours
 * tables (opening-hours/0001). It hangs off the account's Evolu owner as the
 * site owner does, SLIP-21 over the owner's encryption key under its own
 * label, so every device of the account and a restore from the recovery
 * phrase derive the same one, and no path in the master key's BIP-85 tree,
 * which Linky shares, is taken. A `SharedOwner`, because the business site
 * will read the hours through its readonly half.
 */
export const deriveOpeningHoursOwner = (appOwner: AppOwner): SharedOwner =>
  createSharedOwner(
    OwnerSecret.orThrow(createSlip21(appOwner.encryptionKey, ["openingHours"]))
  )

/**
 * The opening hours owner's transports: the site's relay, which the site will
 * read the hours from. The app Evolu is created without transports for owners
 * other than its own, so `useOwner` needs these explicitly.
 */
export const openingHoursTransports = (
  ownerId: OwnerId
): NonEmptyReadonlyArray<OwnerTransport> => [
  createOwnerWebSocketTransport({ url: businessSiteRelayUrl, ownerId }),
]
