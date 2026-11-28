import { bytesToHex } from "@noble/hashes/utils.js"
import { encrypt, getConversationKey } from "nostr-tools/nip44"
import {
  type Event,
  type EventTemplate,
  finalizeEvent,
  generateSecretKey,
  getEventHash,
  serializeEvent,
  type UnsignedEvent,
  type VerifiedEvent,
  verifiedSymbol,
  verifyEvent,
} from "nostr-tools/pure"

import { secp256k1PublicKey } from "../../modules/shared/secp256k1-public-key.ts"

/**
 * A platform's native secp256k1 for Nostr. Each takes an event as NIP-01
 * serializes it and hashes it itself, so JS only serializes.
 */
export interface NostrNativeCrypto {
  /**
   * Whether `id` is the lowercase hex SHA-256 of `serialized` and `sig` its
   * BIP-340 signature by `pubkey`; false for anything malformed, never a
   * throw.
   */
  readonly verifyEvent: (
    serialized: string,
    id: string,
    pubkey: string,
    sig: string
  ) => boolean
  /** The event's id and its BIP-340 signature by `secretKey`, both hex. */
  readonly signEvent: (
    serialized: string,
    secretKey: Uint8Array
  ) => { readonly id: string; readonly sig: string }
  /** NIP-44 v2's conversation key; throws for a key that is no point. */
  readonly conversationKey: (
    secretKey: Uint8Array,
    pubkey: string
  ) => Uint8Array
}

let native: NostrNativeCrypto | null = null

/**
 * Runs Nostr's signatures and NIP-44 key agreement on the platform's native
 * secp256k1 from now on. On a PAX A920Pro noble's pure JS took 6.2 s for the
 * first signature check of a session and ~0.55 s for each after it, and
 * ~0.93 s for each conversation key, two of which every support chat
 * message needs; libsecp256k1 takes 2-4 ms (2026-11-28). Browsers and Node
 * keep nostr-tools' own. Installed once at startup, as
 * `installSecp256k1PublicKey` is.
 */
export const installNostrNativeCrypto = (crypto: NostrNativeCrypto): void => {
  native = crypto
}

/** The hex x-only public key of `secretKey`, nostr-tools' `getPublicKey`. */
export const nostrPublicKey = (secretKey: Uint8Array): string =>
  bytesToHex(secp256k1PublicKey(secretKey).subarray(1))

/** nostr-tools' `verifyEvent`. */
export const verifyNostrEvent = (event: Event): boolean => {
  if (native === null) return verifyEvent(event)
  // Remembered on the event, as nostr-tools does, so the pool's check of an
  // event and a caller's later one cost one call.
  const known = event[verifiedSymbol]
  if (typeof known === "boolean") return known
  let valid = false
  try {
    valid = native.verifyEvent(
      serializeEvent(event),
      event.id,
      event.pubkey,
      event.sig
    )
  } catch {
    // serializeEvent refuses an event missing its fields.
  }
  event[verifiedSymbol] = valid
  return valid
}

/** nostr-tools' `finalizeEvent`, without changing `template`. */
export const finalizeNostrEvent = (
  template: EventTemplate,
  secretKey: Uint8Array
): VerifiedEvent => {
  if (native === null) return finalizeEvent({ ...template }, secretKey)
  const unsigned: UnsignedEvent = {
    ...template,
    pubkey: nostrPublicKey(secretKey),
  }
  const { id, sig } = native.signEvent(serializeEvent(unsigned), secretKey)
  const event = { ...unsigned, id, sig } as VerifiedEvent
  event[verifiedSymbol] = true
  return event
}

/** nostr-tools' NIP-44 `getConversationKey`. */
export const nostrConversationKey = (
  secretKey: Uint8Array,
  pubkey: string
): Uint8Array =>
  native === null
    ? getConversationKey(secretKey, pubkey)
    : native.conversationKey(secretKey, pubkey)

/** A NIP-59 rumor: an unsigned event carrying its id. */
export type NostrRumor = UnsignedEvent & { readonly id: string }

const TWO_DAYS = 2 * 24 * 60 * 60

// NIP-59 dates a seal and a wrap up to two days back, so they do not tell
// when the message was sent.
const randomPast = (now: number) => Math.round(now - Math.random() * TWO_DAYS)

/** nostr-tools' NIP-59 `createRumor`. */
export const createNostrRumor = (
  event: Pick<EventTemplate, "kind" | "content" | "tags" | "created_at">,
  secretKey: Uint8Array
): NostrRumor => {
  const unsigned: UnsignedEvent = {
    ...event,
    pubkey: nostrPublicKey(secretKey),
  }
  return { ...unsigned, id: getEventHash(unsigned) }
}

/** nostr-tools' NIP-59 `createSeal`; `now` in seconds. */
export const createNostrSeal = (
  rumor: NostrRumor,
  secretKey: Uint8Array,
  recipientPubkey: string,
  now: number
): VerifiedEvent =>
  finalizeNostrEvent(
    {
      kind: 13,
      content: encrypt(
        JSON.stringify(rumor),
        nostrConversationKey(secretKey, recipientPubkey)
      ),
      created_at: randomPast(now),
      tags: [],
    },
    secretKey
  )

/** nostr-tools' NIP-59 `createWrap`, under a key of its own; `now` in seconds. */
export const createNostrWrap = (
  seal: VerifiedEvent,
  recipientPubkey: string,
  now: number
): VerifiedEvent => {
  const randomKey = generateSecretKey()
  return finalizeNostrEvent(
    {
      kind: 1059,
      content: encrypt(
        JSON.stringify(seal),
        nostrConversationKey(randomKey, recipientPubkey)
      ),
      created_at: randomPast(now),
      tags: [["p", recipientPubkey]],
    },
    randomKey
  )
}
