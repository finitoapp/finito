import { schnorr, secp256k1 } from "@noble/curves/secp256k1.js"
import { hmac } from "@noble/hashes/hmac.js"
import { sha256 } from "@noble/hashes/sha2.js"
import { bytesToHex, hexToBytes } from "@noble/hashes/utils.js"
import { getConversationKey } from "nostr-tools/nip44"
import { unwrapEvent } from "nostr-tools/nip59"
import {
  type Event,
  finalizeEvent,
  generateSecretKey,
  getPublicKey,
  verifyEvent,
} from "nostr-tools/pure"
import { describe, expect, test, vi } from "vitest"
import type { NostrNativeCrypto } from "./nostr-crypto.ts"

// A fresh copy of each event, as a relay delivers it: finalizeEvent marks
// the one it signs as verified.
const received = (event: Event): Event => structuredClone({ ...event })

const signed = received(
  finalizeEvent(
    { kind: 1059, created_at: 1_700_000_000, tags: [], content: "wrap" },
    generateSecretKey()
  )
)

const loadCrypto = async () => {
  vi.resetModules()
  return import("./nostr-crypto.ts")
}

const utf8 = (text: string) => new TextEncoder().encode(text)

// What the app's libsecp256k1 module does (`FinitoSecp256k1Module.kt`), in JS.
const referenceNative = (): NostrNativeCrypto => ({
  verifyEvent: vi.fn(
    (serialized: string, id: string, pubkey: string, sig: string) =>
      bytesToHex(sha256(utf8(serialized))) === id &&
      schnorr.verify(hexToBytes(sig), hexToBytes(id), hexToBytes(pubkey))
  ),
  signEvent: (serialized, secretKey) => {
    const id = bytesToHex(sha256(utf8(serialized)))
    return { id, sig: bytesToHex(schnorr.sign(hexToBytes(id), secretKey)) }
  },
  // HKDF-extract over the shared point's x, keyed by NIP-44's salt.
  conversationKey: (secretKey, pubkey) =>
    hmac(
      sha256,
      utf8("nip44-v2"),
      secp256k1
        .getSharedSecret(secretKey, hexToBytes(`02${pubkey}`))
        .subarray(1)
    ),
})

describe("nostr crypto", () => {
  test("uses nostr-tools' until a platform installs its own", async () => {
    const { finalizeNostrEvent, nostrConversationKey, verifyNostrEvent } =
      await loadCrypto()
    expect(verifyNostrEvent(received(signed))).toBe(true)
    expect(verifyNostrEvent({ ...received(signed), content: "other" })).toBe(
      false
    )
    const secretKey = generateSecretKey()
    const event = finalizeNostrEvent(
      { kind: 1, created_at: 1, tags: [], content: "hi" },
      secretKey
    )
    expect(verifyEvent(received(event))).toBe(true)
    const other = getPublicKey(generateSecretKey())
    expect(nostrConversationKey(secretKey, other)).toEqual(
      getConversationKey(secretKey, other)
    )
  })

  test("hands an installed check the serialized event, its id, key and signature", async () => {
    const { installNostrNativeCrypto, verifyNostrEvent } = await loadCrypto()
    const native = referenceNative()
    installNostrNativeCrypto(native)

    expect(verifyNostrEvent(received(signed))).toBe(true)
    expect(native.verifyEvent).toHaveBeenCalledWith(
      JSON.stringify([
        0,
        signed.pubkey,
        signed.created_at,
        signed.kind,
        signed.tags,
        signed.content,
      ]),
      signed.id,
      signed.pubkey,
      signed.sig
    )
    expect(verifyNostrEvent({ ...received(signed), content: "other" })).toBe(
      false
    )
  })

  test("checks an event once and refuses a malformed one without the check", async () => {
    const { installNostrNativeCrypto, verifyNostrEvent } = await loadCrypto()
    const native = referenceNative()
    installNostrNativeCrypto(native)

    const event = received(signed)
    expect(verifyNostrEvent(event)).toBe(true)
    expect(verifyNostrEvent(event)).toBe(true)
    expect(native.verifyEvent).toHaveBeenCalledTimes(1)

    expect(verifyNostrEvent({ ...received(signed), pubkey: "zz" })).toBe(false)
    expect(native.verifyEvent).toHaveBeenCalledTimes(1)
  })

  test("signs on the installed crypto what nostr-tools accepts, leaving the template", async () => {
    const { finalizeNostrEvent, installNostrNativeCrypto } = await loadCrypto()
    installNostrNativeCrypto(referenceNative())
    const secretKey = generateSecretKey()
    const template = { kind: 1, created_at: 1, tags: [["t", "x"]], content: "" }

    const event = finalizeNostrEvent(template, secretKey)

    expect(event.pubkey).toBe(getPublicKey(secretKey))
    expect(verifyEvent(received(event))).toBe(true)
    expect(template).toEqual({
      kind: 1,
      created_at: 1,
      tags: [["t", "x"]],
      content: "",
    })
  })

  test("agrees a NIP-44 conversation key with nostr-tools", async () => {
    const { installNostrNativeCrypto, nostrConversationKey } =
      await loadCrypto()
    installNostrNativeCrypto(referenceNative())
    const secretKey = generateSecretKey()
    const other = getPublicKey(generateSecretKey())
    expect(nostrConversationKey(secretKey, other)).toEqual(
      getConversationKey(secretKey, other)
    )
  })

  test("gift-wraps a rumor that nostr-tools unwraps", async () => {
    const {
      createNostrRumor,
      createNostrSeal,
      createNostrWrap,
      installNostrNativeCrypto,
    } = await loadCrypto()
    installNostrNativeCrypto(referenceNative())
    const sender = generateSecretKey()
    const recipient = generateSecretKey()
    const now = 1_700_000_000
    const rumor = createNostrRumor(
      { kind: 14, created_at: now, tags: [], content: "hello" },
      sender
    )

    const wrap = createNostrWrap(
      createNostrSeal(rumor, sender, getPublicKey(recipient), now),
      getPublicKey(recipient),
      now
    )

    expect(wrap.created_at).toBeLessThanOrEqual(now)
    expect(wrap.tags).toEqual([["p", getPublicKey(recipient)]])
    expect(unwrapEvent(received(wrap), recipient)).toMatchObject({
      id: rumor.id,
      pubkey: getPublicKey(sender),
      content: "hello",
    })
  })
})
