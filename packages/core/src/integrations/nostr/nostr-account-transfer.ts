import { hmac } from "@noble/hashes/hmac.js"
import { sha256 } from "@noble/hashes/sha2.js"
import {
  bytesToHex,
  concatBytes,
  hexToBytes,
  randomBytes,
  utf8ToBytes,
} from "@noble/hashes/utils.js"
import { decrypt, encrypt } from "nostr-tools/nip44"
import { type Event, generateSecretKey } from "nostr-tools/pure"
import { z } from "zod"

import type { DateDep } from "../../deps.ts"
import { DeviceId } from "../../modules/device/device-types.ts"
import { MasterKeySchema } from "../../modules/shared/key-derivation.ts"
import {
  encodeSessionUri,
  type PairUri,
  type PaykyUriType,
} from "../../modules/shared/payky-uri.ts"
import {
  NonEmptyString255Schema,
  WssUrlSchema,
} from "../../modules/shared/schema.ts"
import { jsonCodec } from "../../zod-utils.ts"
import {
  isPublishAccepted,
  type NostrDep,
  RELAY_MAX_WAIT_MS,
} from "./nostr-client.ts"
import {
  finalizeNostrEvent,
  nostrConversationKey,
  nostrPublicKey,
} from "./nostr-crypto.ts"

/**
 * Moves an account to another device (account/0012): the source shows a
 * `payky:pair` QR with an ephemeral pubkey and a session secret `s`, the
 * target answers over a Nostr relay, the user types the target's code into
 * the source, and only then does the master key travel, NIP-44-encrypted
 * between two throwaway keys. The same session moves a cash-register
 * certificate from a computer under its own purpose (eet/0016).
 *
 * Ephemeral keys and `s` live in the session's closure only — never in
 * storage, logs or errors — and are zeroed when it ends. JS cannot promise
 * that no copy survives (the hex strings and the conversation keys are
 * immutable), so the zeroing is best effort.
 */

/** An ephemeral kind no NIP lists, so relays forward it and store nothing. */
export const PAYKY_PAIR_KIND = 28_581

/** NIP-40, for relays that store ephemeral events anyway. */
const EXPIRATION_SECONDS = 180

export const QR_LIFETIME_MS = 120_000
export const CODE_ENTRY_MS = 120_000
export const CODE_ATTEMPTS = 3
export const ACK_WAIT_MS = 30_000
export const TARGET_PAYLOAD_WAIT_MS = 300_000
/**
 * How long the target waits for `ready`. A source past its QR's lifetime
 * that has not locked onto the target has stopped listening for good.
 */
export const TARGET_READY_WAIT_MS = QR_LIFETIME_MS
/** How often the target repeats its `hello`, and the source its payload. */
export const RESEND_MS = 5_000
/** Unaccepted `hello`s in a row, none ever accepted, that end the target. */
export const HELLO_ATTEMPTS = 3
/** Subscriptions dropped in a row, none answered, that end a session. */
export const RESUBSCRIBE_ATTEMPTS = 5
const RESUBSCRIBE_DELAY_MS = 1_000

const AbortReasonSchema = z.enum([
  "cancelled",
  "conflict",
  "codeMismatch",
  "timeout",
])
export type TransferAbortReason = z.output<typeof AbortReasonSchema>

/** What arrives on the target; a duplicate transport counts once. */
export const TransferPayloadSchema = z.object({
  masterKey: MasterKeySchema,
  accountName: NonEmptyString255Schema,
  transports: z
    .array(WssUrlSchema)
    .max(8)
    .transform((urls) => [...new Set(urls)]),
})
export type TransferPayload = z.output<typeof TransferPayloadSchema>

/**
 * The payload that sends `account` away, the same for the QR transfer and the
 * app-to-app request (account/0012, account/0008): its master key and name,
 * and its transports less any that are not `wss`, each once, at most eight.
 */
export const createTransferPayload = (account: {
  readonly masterKey: TransferPayload["masterKey"]
  readonly name: string
  readonly transports: ReadonlyArray<{ readonly url: string }>
}): TransferPayload => ({
  masterKey: account.masterKey,
  accountName: NonEmptyString255Schema.decode(account.name),
  transports: [
    ...new Set(
      account.transports.flatMap(({ url }) => {
        const parsed = WssUrlSchema.safeParse(url)
        return parsed.success ? [parsed.data] : []
      })
    ),
  ].slice(0, 8),
})

/**
 * What a session moves: the `payky:` type its QR carries, which also keys
 * its proofs and code, so a QR of one purpose never starts a session of
 * another (eet/0016), and the schema the target holds the payload to.
 */
export interface TransferPurpose<P> {
  readonly uriType: PaykyUriType
  readonly schema: z.ZodType<P>
}

export const accountTransferPurpose: TransferPurpose<TransferPayload> = {
  uriType: "pair",
  schema: TransferPayloadSchema,
}

const Hex32Schema = z.string().regex(/^[0-9a-f]{64}$/u)
const AbortMessageSchema = z.object({
  t: z.literal("abort"),
  reason: AbortReasonSchema,
})

/** Decoded per direction, so a message of the other one is dropped. */
const ToSourceJson = jsonCodec(
  z.discriminatedUnion("t", [
    // `deviceId` since access/0013; an older target sends none.
    z.object({
      t: z.literal("hello"),
      proof: Hex32Schema,
      deviceId: DeviceId.optional().catch(undefined),
    }),
    z.object({ t: z.literal("ack") }),
    AbortMessageSchema,
  ])
)
const ToTargetJson = jsonCodec(
  z.discriminatedUnion("t", [
    z.object({ t: z.literal("ready") }),
    // Validated on its own: a payload that fails ends the session, unlike a
    // message that does not decode at all.
    z.object({ t: z.literal("payload"), data: z.unknown() }),
    AbortMessageSchema,
  ])
)

type Message =
  | {
      readonly t: "hello"
      readonly proof: string
      readonly deviceId?: DeviceId | undefined
    }
  | { readonly t: "ready" }
  | { readonly t: "payload"; readonly data: unknown }
  | { readonly t: "ack" }
  | { readonly t: "abort"; readonly reason: TransferAbortReason }

const keyedHash = (
  label: string,
  sessionSecret: Uint8Array,
  sourcePubkey: string,
  targetPubkey: string
) =>
  hmac(
    sha256,
    sessionSecret,
    concatBytes(
      utf8ToBytes(label),
      hexToBytes(sourcePubkey),
      hexToBytes(targetPubkey)
    )
  )

/**
 * Proves a `hello` comes from someone who saw the QR; 64 hex. Keyed by the
 * purpose's type, `pair` by default, so the labels of account/0012 hold.
 */
export const computeHelloProof = (
  sessionSecret: Uint8Array,
  sourcePubkey: string,
  targetPubkey: string,
  uriType: PaykyUriType = "pair"
): string =>
  bytesToHex(
    keyedHash(
      `payky:${uriType}:hello:v1`,
      sessionSecret,
      sourcePubkey,
      targetPubkey
    )
  )

/** The six digits both sides compute and neither sends. */
export const computeTransferCode = (
  sessionSecret: Uint8Array,
  sourcePubkey: string,
  targetPubkey: string,
  uriType: PaykyUriType = "pair"
): string => {
  const hash = keyedHash(
    `payky:${uriType}:code:v1`,
    sessionSecret,
    sourcePubkey,
    targetPubkey
  )
  const value = new DataView(hash.buffer, hash.byteOffset).getUint32(0)
  return String(value % 1_000_000).padStart(6, "0")
}

/** `482913` as `482 913`. */
export const formatTransferCode = (code: string): string =>
  `${code.slice(0, 3)} ${code.slice(3)}`

const constantTimeEqual = (a: string, b: string): boolean => {
  if (a.length !== b.length) return false
  let difference = 0
  for (let index = 0; index < a.length; index++) {
    difference |= a.charCodeAt(index) ^ b.charCodeAt(index)
  }
  return difference === 0
}

/** The parts of a session the network touches. */
const createChannel = (
  { nostr, date }: NostrDep & DateDep,
  {
    relays,
    secretKey,
    onEvent,
    onClose,
  }: {
    readonly relays: ReadonlyArray<string>
    readonly secretKey: Uint8Array
    readonly onEvent: (event: Event) => void
    readonly onClose: () => void
  }
) => {
  const pubkey = nostrPublicKey(secretKey)
  const seen = new Set<string>()
  let closed = false
  let resubscribes = 0
  let resubscribeTimer: ReturnType<typeof setTimeout> | undefined
  // No `since`: the key is fresh, so nothing older is addressed to it, and a
  // `since` from a clock running behind would make relays drop events.
  const subscribe = (): { readonly close: () => void } =>
    nostr.pool.subscribeMany(
      [...relays],
      { kinds: [PAYKY_PAIR_KIND], "#p": [pubkey] },
      {
        onevent: (event) => {
          resubscribes = 0
          if (closed || seen.has(event.id)) return
          seen.add(event.id)
          onEvent(event)
        },
        oneose: () => {
          resubscribes = 0
        },
        // Every relay dropped the subscription: a phone that slept, a
        // network that changed. The session subscribes again under the same
        // key, since a new key would be a second device to the other side
        // (account/0012), and ends only when the relays stay unreachable.
        onclose: () => {
          if (closed) return
          if (resubscribes >= RESUBSCRIBE_ATTEMPTS) {
            onClose()
            return
          }
          resubscribes++
          resubscribeTimer = setTimeout(() => {
            if (!closed) subscription = subscribe()
          }, RESUBSCRIBE_DELAY_MS * resubscribes)
        },
      }
    )
  let subscription = subscribe()

  const send = async (to: string, message: Message): Promise<boolean> => {
    const now = Math.floor(date.now().getTime() / 1000)
    const event = finalizeNostrEvent(
      {
        kind: PAYKY_PAIR_KIND,
        created_at: now,
        tags: [
          ["p", to],
          ["expiration", String(now + EXPIRATION_SECONDS)],
        ],
        content: encrypt(
          JSON.stringify(message),
          nostrConversationKey(secretKey, to)
        ),
      },
      secretKey
    )
    return isPublishAccepted(
      await Promise.allSettled(
        nostr.pool.publish([...relays], event, { maxWait: RELAY_MAX_WAIT_MS })
      )
    )
  }

  /** The plaintext, or `null` when it is not encrypted to this key. */
  const open = (event: Event): string | null => {
    try {
      return decrypt(
        event.content,
        nostrConversationKey(secretKey, event.pubkey)
      )
    } catch {
      return null
    }
  }

  const close = () => {
    if (closed) return
    closed = true
    clearTimeout(resubscribeTimer)
    subscription.close()
    secretKey.fill(0)
  }

  return { pubkey, send, open, close }
}

interface TransferTargetOptions {
  readonly pair: PairUri
  /**
   * This device, so the source can set what it may do (access/0013) and
   * tell this device scanning again from a second one (account/0012).
   */
  readonly deviceId?: DeviceId | undefined
}

export type TransferSourceState =
  | {
      readonly phase: "waiting"
      readonly uri: string
      readonly expiresAt: number
    }
  | { readonly phase: "expired" }
  | {
      readonly phase: "locked"
      /**
       * Counts the locks, so a new one shows: the same device scanned the QR
       * again under a new key and shows a new code (account/0012).
       */
      readonly lock: number
      /** `null` once the QR expired; the locked session goes on. */
      readonly uri: string | null
      readonly expiresAt: number
      readonly attemptsLeft: number
      readonly mismatch: boolean
    }
  | { readonly phase: "sending" }
  | {
      readonly phase: "done"
      readonly acked: boolean
      /**
       * The device the account was sent to, when it said (access/0013), so
       * the source can set what it may do before it first starts.
       */
      readonly deviceId: DeviceId | null
    }
  | {
      readonly phase: "failed"
      readonly reason: TransferAbortReason | "network"
    }

export interface TransferSource {
  readonly submitCode: (code: string) => void
  readonly cancel: () => void
}

/**
 * The device with the account: shows the QR, locks onto the first device
 * whose `hello` proves it saw it, and sends the payload once the user typed
 * that device's code. A second device ends the session as a conflict; the
 * locked device scanning again under a new key moves the lock to it
 * (account/0012). Every state change goes to `onState`. Without a
 * `purpose` it sends an account.
 */
export function startTransferSource(
  deps: NostrDep & DateDep,
  options: {
    readonly payload: TransferPayload
    readonly onState: (state: TransferSourceState) => void
  }
): TransferSource
export function startTransferSource<P>(
  deps: NostrDep & DateDep,
  options: {
    readonly purpose: TransferPurpose<P>
    readonly payload: P
    readonly onState: (state: TransferSourceState) => void
  }
): TransferSource
export function startTransferSource(
  deps: NostrDep & DateDep,
  {
    purpose = accountTransferPurpose,
    payload,
    onState,
  }: {
    readonly purpose?: TransferPurpose<unknown>
    readonly payload: unknown
    readonly onState: (state: TransferSourceState) => void
  }
): TransferSource {
  const { uriType } = purpose
  const relays = deps.nostr.relays.slice(0, 2)
  const sessionSecret = randomBytes(16)
  const secretKey = generateSecretKey()
  const timers = new Set<ReturnType<typeof setTimeout>>()
  const helloPubkeys = new Set<string>()
  let state: TransferSourceState = {
    phase: "waiting",
    uri: encodeSessionUri(uriType, {
      pk: nostrPublicKey(secretKey),
      s: bytesToHex(sessionSecret),
      r: relays,
    }),
    expiresAt: deps.date.now().getTime() + QR_LIFETIME_MS,
  }
  let lockedPubkey: string | null = null
  let lockedDeviceId: DeviceId | null = null
  let codeConfirmed = false
  let payloadSent = false
  let codeTimer: ReturnType<typeof setTimeout> | undefined

  const finish = (next: TransferSourceState) => {
    for (const timer of timers) clearTimeout(timer)
    clearTimeout(codeTimer)
    channel.close()
    sessionSecret.fill(0)
    emit(next)
  }
  const isOver = () =>
    state.phase === "done" ||
    state.phase === "failed" ||
    state.phase === "expired"
  const emit = (next: TransferSourceState) => {
    state = next
    onState(next)
  }
  const after = (ms: number, callback: () => void) => {
    timers.add(setTimeout(callback, ms))
  }
  const abortAll = (pubkeys: Iterable<string>, reason: TransferAbortReason) => {
    for (const pubkey of pubkeys)
      void channel.send(pubkey, { t: "abort", reason })
  }

  /**
   * Locks onto `pubkey` and tells it so. Sent once; a target that missed it
   * repeats its `hello` and gets it again. A new lock keeps the attempts the
   * previous one left, so scanning again buys no extra guesses.
   */
  const lock = (pubkey: string, deviceId: DeviceId | null) => {
    lockedPubkey = pubkey
    lockedDeviceId = deviceId
    clearTimeout(codeTimer)
    emit({
      phase: "locked",
      lock: state.phase === "locked" ? state.lock + 1 : 1,
      uri:
        state.phase === "waiting" || state.phase === "locked"
          ? state.uri
          : null,
      expiresAt: deps.date.now().getTime() + CODE_ENTRY_MS,
      attemptsLeft:
        state.phase === "locked" ? state.attemptsLeft : CODE_ATTEMPTS,
      mismatch: false,
    })
    codeTimer = setTimeout(() => {
      if (codeConfirmed || isOver()) return
      abortAll([pubkey], "timeout")
      finish({ phase: "failed", reason: "timeout" })
    }, CODE_ENTRY_MS)
    void channel.send(pubkey, { t: "ready" })
  }

  const onHello = (
    pubkey: string,
    proof: string,
    deviceId: DeviceId | undefined
  ) => {
    if (codeConfirmed) return
    if (helloPubkeys.has(pubkey)) {
      // The locked device asking again: its `ready` was lost while it could
      // not hear the relays.
      if (pubkey === lockedPubkey) void channel.send(pubkey, { t: "ready" })
      return
    }
    if (
      !constantTimeEqual(
        proof,
        computeHelloProof(sessionSecret, channel.pubkey, pubkey, uriType)
      )
    ) {
      return
    }
    helloPubkeys.add(pubkey)

    if (lockedPubkey === null) {
      lock(pubkey, deviceId ?? null)
      return
    }
    // The locked device scanned the QR again under a new key, after its
    // first session ended on its side unseen here (account/0012). Its id
    // travels encrypted to this key, so only that device can claim it.
    if (lockedDeviceId !== null && deviceId === lockedDeviceId) {
      abortAll([lockedPubkey], "cancelled")
      lock(pubkey, lockedDeviceId)
      return
    }
    abortAll(helloPubkeys, "conflict")
    finish({ phase: "failed", reason: "conflict" })
  }

  const channel = createChannel(deps, {
    relays,
    secretKey,
    onEvent: (event) => {
      if (isOver()) return
      const text = channel.open(event)
      if (text === null) return
      const decoded = z.safeDecode(ToSourceJson, text)
      if (!decoded.success) return
      const message = decoded.data

      if (message.t === "hello") {
        onHello(event.pubkey, message.proof, message.deviceId)
        return
      }
      // Only the locked device may confirm or end the session.
      if (event.pubkey !== lockedPubkey) return
      if (message.t === "ack") {
        if (payloadSent)
          finish({ phase: "done", acked: true, deviceId: lockedDeviceId })
        return
      }
      // Once the code is confirmed the payload may be on its way, so the
      // session can no longer report that nothing was sent.
      if (!codeConfirmed) finish({ phase: "failed", reason: message.reason })
    },
    onClose: () => {
      if (isOver()) return
      if (payloadSent)
        finish({ phase: "done", acked: false, deviceId: lockedDeviceId })
      else finish({ phase: "failed", reason: "network" })
    },
  })

  onState(state)
  after(QR_LIFETIME_MS, () => {
    if (state.phase === "waiting") finish({ phase: "expired" })
    else if (state.phase === "locked") emit({ ...state, uri: null })
  })

  const submitCode = (code: string) => {
    if (state.phase !== "locked" || lockedPubkey === null) return
    const target = lockedPubkey
    const expected = computeTransferCode(
      sessionSecret,
      channel.pubkey,
      target,
      uriType
    )
    if (!constantTimeEqual(code.replace(/\s/gu, ""), expected)) {
      const attemptsLeft = state.attemptsLeft - 1
      if (attemptsLeft > 0) {
        emit({ ...state, attemptsLeft, mismatch: true })
        return
      }
      abortAll([target], "codeMismatch")
      finish({ phase: "failed", reason: "codeMismatch" })
      return
    }

    codeConfirmed = true
    emit({ phase: "sending" })
    const sendPayload = () =>
      channel.send(target, { t: "payload", data: payload })
    // Repeated until the ack, for a target that missed it while it could not
    // hear the relays; it reads the first one and nothing after it.
    const resendPayload = () => {
      after(RESEND_MS, () => {
        if (isOver()) return
        void sendPayload()
        resendPayload()
      })
    }
    void (async () => {
      const accepted = await sendPayload()
      if (isOver()) return
      if (!accepted) {
        finish({ phase: "failed", reason: "network" })
        return
      }
      payloadSent = true
      after(ACK_WAIT_MS, () => {
        if (!isOver())
          finish({ phase: "done", acked: false, deviceId: lockedDeviceId })
      })
      resendPayload()
    })()
  }

  const cancel = () => {
    if (isOver()) return
    if (lockedPubkey !== null && !codeConfirmed) {
      abortAll([lockedPubkey], "cancelled")
    }
    finish(
      codeConfirmed
        ? { phase: "done", acked: false, deviceId: lockedDeviceId }
        : { phase: "failed", reason: "cancelled" }
    )
  }

  return { submitCode, cancel }
}

export type TransferTargetState<P = TransferPayload> =
  | { readonly phase: "connecting" }
  | { readonly phase: "code"; readonly code: string }
  | { readonly phase: "received"; readonly payload: P }
  | {
      readonly phase: "failed"
      readonly reason: TransferAbortReason | "network" | "invalid"
    }

/**
 * The new device: answers a scanned QR with a `hello`, shows the code once
 * the source confirms it locked onto this device, and hands over the
 * payload. Anything not signed by the QR's key is dropped, and nothing at
 * all is read after a valid payload. Without a `purpose` it receives an
 * account; `pair` must come from a QR of the same purpose.
 */
export function startTransferTarget(
  deps: NostrDep & DateDep,
  options: TransferTargetOptions & {
    readonly onState: (state: TransferTargetState) => void
  }
): { readonly cancel: () => void }
export function startTransferTarget<P>(
  deps: NostrDep & DateDep,
  options: TransferTargetOptions & {
    readonly purpose: TransferPurpose<P>
    readonly onState: (state: TransferTargetState<P>) => void
  }
): { readonly cancel: () => void }
export function startTransferTarget(
  deps: NostrDep & DateDep,
  {
    purpose = accountTransferPurpose,
    pair,
    deviceId,
    onState: onTypedState,
  }: TransferTargetOptions & {
    readonly purpose?: TransferPurpose<unknown>
    readonly onState: (state: TransferTargetState<never>) => void
  }
): { readonly cancel: () => void } {
  const { uriType, schema } = purpose
  // Each overload pairs `onState` with the purpose whose schema checks the
  // payload it is handed.
  const onState = onTypedState as (state: TransferTargetState<unknown>) => void
  const sessionSecret = hexToBytes(pair.s)
  let state: TransferTargetState<unknown> = { phase: "connecting" }
  const timers = new Set<ReturnType<typeof setTimeout>>()
  let helloAccepted = false
  let helloRejections = 0

  const isOver = () => state.phase === "received" || state.phase === "failed"
  const after = (ms: number, callback: () => void) => {
    timers.add(setTimeout(callback, ms))
  }
  const finish = (next: TransferTargetState<unknown>) => {
    for (const timer of timers) clearTimeout(timer)
    channel.close()
    sessionSecret.fill(0)
    state = next
    onState(next)
  }

  const channel = createChannel(deps, {
    relays: pair.r,
    secretKey: generateSecretKey(),
    onEvent: (event) => {
      if (isOver() || event.pubkey !== pair.pk) return
      const text = channel.open(event)
      if (text === null) return
      const decoded = z.safeDecode(ToTargetJson, text)
      if (!decoded.success) return
      const message = decoded.data

      if (message.t === "abort") {
        finish({ phase: "failed", reason: message.reason })
        return
      }
      if (message.t === "ready") {
        if (state.phase !== "connecting") return
        state = {
          phase: "code",
          code: computeTransferCode(
            sessionSecret,
            pair.pk,
            channel.pubkey,
            uriType
          ),
        }
        onState(state)
        return
      }
      if (state.phase !== "code") return
      const payload = schema.safeParse(message.data)
      if (!payload.success) {
        finish({ phase: "failed", reason: "invalid" })
        return
      }
      // "Received", not "added": the user may still decline. Sent before
      // the channel closes and zeroes the key it signs with.
      void channel.send(pair.pk, { t: "ack" })
      finish({ phase: "received", payload: payload.data })
    },
    onClose: () => {
      if (!isOver()) finish({ phase: "failed", reason: "network" })
    },
  })

  const hello: Message = {
    t: "hello",
    proof: computeHelloProof(sessionSecret, pair.pk, channel.pubkey, uriType),
    ...(deviceId === undefined ? {} : { deviceId }),
  }
  // Repeated under the same key until `ready`: a `hello` lost on the way, or
  // a `ready` lost while this device could not hear the relays, is asked for
  // again, never under a new key, which the source would take for a second
  // device (account/0012). A source that already locked onto this key reads
  // the repeat as the same device. Only relays that refused every `hello` so
  // far end the session; a refusal after an accepted one is a passing fault.
  const sendHello = async () => {
    const accepted = await channel.send(pair.pk, hello)
    if (state.phase !== "connecting") return
    if (accepted) {
      helloAccepted = true
    } else if (!helloAccepted && ++helloRejections >= HELLO_ATTEMPTS) {
      finish({ phase: "failed", reason: "network" })
      return
    }
    after(RESEND_MS, () => {
      if (state.phase === "connecting") void sendHello()
    })
  }

  onState(state)
  after(TARGET_READY_WAIT_MS, () => {
    if (state.phase === "connecting")
      finish({ phase: "failed", reason: "timeout" })
  })
  after(TARGET_PAYLOAD_WAIT_MS, () => {
    if (!isOver()) finish({ phase: "failed", reason: "timeout" })
  })
  void sendHello()

  return {
    cancel: () => {
      if (isOver()) return
      void channel.send(pair.pk, { t: "abort", reason: "cancelled" })
      finish({ phase: "failed", reason: "cancelled" })
    },
  }
}
