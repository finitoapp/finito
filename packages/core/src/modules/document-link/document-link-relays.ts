import { RelayUrl } from "@evolu/common"

/**
 * The relays a digital receipt is published to and read from, the cash
 * register's and the viewer's one list. These are the two relays purged
 * alternately by agreement with Linky, so one of them still holds a receipt
 * the other has dropped. Written in the canonical spelling Evolu requires.
 *
 * TODO(document-link): the exact URLs are still to be confirmed.
 */
export const documentLinkRelayUrls: ReadonlyArray<RelayUrl> = [
  RelayUrl.orThrow("wss://evolu.eu.freedomrelay.dev/"),
  RelayUrl.orThrow("wss://evolu.linky.fit/"),
]
