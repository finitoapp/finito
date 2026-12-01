import {
  type AppOwner,
  createSharedOwner,
  createSlip21,
  OwnerSecret,
  type SharedOwner,
} from "@evolu/common"

/**
 * The account's opening hours owner, which holds only the opening hours
 * tables (opening-hours/0005). It hangs off the account's Evolu owner as
 * Evolu's `deriveShardOwner` hangs a shard, SLIP-21 over the owner's
 * encryption key under its own label, so every device of the account and a
 * restore from the recovery phrase derive the same one, and no path in the
 * master key's BIP-85 tree, which Linky shares, is taken. It syncs through
 * `publicOwnerRelayTransports`; the business site gets the hours as pushed content
 * (business-site/0009), never through its readonly half.
 */
export const deriveOpeningHoursOwner = (appOwner: AppOwner): SharedOwner =>
  createSharedOwner(
    OwnerSecret.orThrow(createSlip21(appOwner.encryptionKey, ["openingHours"]))
  )
