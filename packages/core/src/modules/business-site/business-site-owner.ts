import {
  createOwnerWebSocketTransport,
  createSharedOwner,
  type NonEmptyReadonlyArray,
  type OwnerId,
  type OwnerTransport,
  RelayUrl,
  type SharedOwner,
} from "@evolu/common"
import {
  deriveBusinessSiteOwnerSecret,
  type MasterKey,
} from "../shared/key-derivation.ts"

/**
 * The account's site owner, which holds only its `businessSite` row. Every
 * device of the account derives the same one, and a restore from the recovery
 * phrase restores it. Its readonly half (`createSharedReadonlyOwner`) is what
 * the site reads.
 */
export const deriveBusinessSiteOwner = (masterKey: MasterKey): SharedOwner =>
  createSharedOwner(deriveBusinessSiteOwnerSecret(masterKey))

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
