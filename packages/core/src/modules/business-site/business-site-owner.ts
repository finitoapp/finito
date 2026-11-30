import {
  type AppOwner,
  createOwnerWebSocketTransport,
  createSharedOwner,
  createSlip21,
  type NonEmptyReadonlyArray,
  type OwnerId,
  OwnerSecret,
  type OwnerTransport,
  RelayUrl,
  type SharedOwner,
} from "@evolu/common"

/**
 * The account's site owner, which holds only its `businessSite` row. It hangs
 * off the account's Evolu owner as Evolu's `deriveShardOwner` hangs a shard,
 * SLIP-21 over the owner's encryption key, so every device of the account and
 * a restore from the recovery phrase derive the same one, and no path in the
 * master key's BIP-85 tree, which Linky shares, is taken. It is a
 * `SharedOwner`, not a `ShardOwner`, because its readonly half
 * (`createSharedReadonlyOwner`) is what the site reads.
 */
export const deriveBusinessSiteOwner = (appOwner: AppOwner): SharedOwner =>
  createSharedOwner(
    OwnerSecret.orThrow(createSlip21(appOwner.encryptionKey, ["businessSite"]))
  )

/** The relay the site owner syncs through, for Finito and the site alike. */
export const businessSiteRelayUrl = RelayUrl.orThrow("wss://evolu.linky.fit/")

/**
 * The site owner's transports. The app Evolu is created without transports
 * for owners other than its own, so `useOwner` needs these explicitly.
 */
export const businessSiteTransports = (
  ownerId: OwnerId,
  relayUrl: RelayUrl = businessSiteRelayUrl
): NonEmptyReadonlyArray<OwnerTransport> => [
  createOwnerWebSocketTransport({ url: relayUrl, ownerId }),
]
