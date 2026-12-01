import {
  createOwnerWebSocketTransport,
  type NonEmptyReadonlyArray,
  type OwnerId,
  type OwnerTransport,
  RelayUrl,
} from "@evolu/common"

/**
 * The relay the account's offer and opening hours owners sync through
 * (offer/0006, opening-hours/0005). Nothing outside the account reads them
 * there any more (business-site/0009).
 */
export const publicOwnerRelayUrl = RelayUrl.orThrow("wss://evolu.linky.fit/")

/**
 * Such an owner's transports. The app Evolu is created without transports
 * for owners other than its own, so `useOwner` needs these explicitly.
 */
export const publicOwnerRelayTransports = (
  ownerId: OwnerId
): NonEmptyReadonlyArray<OwnerTransport> => [
  createOwnerWebSocketTransport({ url: publicOwnerRelayUrl, ownerId }),
]
