import { type Filter, matchFilter } from "nostr-tools/filter"
import type { Event } from "nostr-tools/pure"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { MasterKey } from "../../modules/shared/key-derivation.ts"
import { parsePairUri } from "../../modules/shared/payky-uri.ts"
import { NonEmptyString255 } from "../../modules/shared/schema.ts"
import {
  startTransferSource,
  startTransferTarget,
  type TransferSourceState,
  type TransferTargetState,
} from "../nostr/nostr-account-transfer.ts"
import type { NostrDep } from "../nostr/nostr-client.ts"
import {
  type EetCertificateTransferPayload,
  EetCertificateTransferPayloadSchema,
  parseEetCertificateTransferUri,
  startEetCertificateTransferSource,
  startEetCertificateTransferTarget,
} from "./eet-certificate-transfer.ts"

const payload: EetCertificateTransferPayload = {
  p12: "MIIKbAIBAzCCCiYGCSqGSIb3DQEHAaCCChcEggoTMIIKDzCCBXQ=",
  password: "aB3dE7gH",
}

/** One relay in memory that hands every published event to its subscribers. */
const createRelay = () => {
  const published: Event[] = []
  const subscriptions: {
    readonly filter: Filter
    readonly onevent: (event: Event) => void
    closed: boolean
  }[] = []
  const deps = {
    nostr: {
      relays: ["wss://relay.test"],
      pool: {
        get: async () => null,
        listConnectionStatus: () => new Map(),
        subscribeManyEose: () => ({ close: () => undefined }),
        publish: (relays, event) => {
          published.push(event)
          for (const subscription of subscriptions) {
            if (!subscription.closed && matchFilter(subscription.filter, event))
              setTimeout(() => {
                if (!subscription.closed) subscription.onevent(event)
              }, 0)
          }
          return relays.map(async () => "ok")
        },
        subscribeMany: (_relays, filter, params) => {
          const subscription = {
            filter,
            onevent: (event: Event) => params.onevent?.(event),
            closed: false,
          }
          subscriptions.push(subscription)
          return {
            close: () => {
              subscription.closed = true
            },
          }
        },
      },
    },
    date: { now: () => new Date() },
  } satisfies NostrDep & { date: { now: () => Date } }
  return { deps, published }
}

const flush = () => vi.advanceTimersByTimeAsync(1)

const qrOf = (states: ReadonlyArray<TransferSourceState>) => {
  const first = states[0]
  if (first?.phase !== "waiting") throw new Error("No QR")
  return first.uri
}

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe("certificate transfer", () => {
  test("sends the certificate to the phone whose code was typed", async () => {
    const relay = createRelay()
    const sourceStates: TransferSourceState[] = []
    const source = startEetCertificateTransferSource(relay.deps, {
      payload,
      onState: (state) => sourceStates.push(state),
    })
    const uri = qrOf(sourceStates)
    expect(uri.startsWith("payky:eet-cert?v=1&")).toBe(true)
    const pair = parseEetCertificateTransferUri(uri)
    if (!pair.ok) throw new Error("Bad QR")

    const targetStates: TransferTargetState<EetCertificateTransferPayload>[] =
      []
    startEetCertificateTransferTarget(relay.deps, {
      pair: pair.value,
      onState: (state) => targetStates.push(state),
    })
    await flush()
    const code = targetStates.find((state) => state.phase === "code")
    if (code?.phase !== "code") throw new Error("No code shown")

    source.submitCode(code.code)
    await flush()
    await flush()

    expect(targetStates.at(-1)).toEqual({ phase: "received", payload })
    expect(sourceStates.at(-1)).toEqual({
      phase: "done",
      acked: true,
      deviceId: null,
    })
    // Nothing on the relay reads as the certificate or its password.
    for (const event of relay.published) {
      expect(event.content).not.toContain(payload.password)
      expect(event.content).not.toContain(payload.p12)
    }
  })

  test("a certificate QR never starts an account session, nor the other way", async () => {
    const relay = createRelay()
    const certificateSource: TransferSourceState[] = []
    startEetCertificateTransferSource(relay.deps, {
      payload,
      onState: (state) => certificateSource.push(state),
    })
    const certificateQr = qrOf(certificateSource)
    expect(parsePairUri(certificateQr).ok).toBe(false)
    const certificatePair = parseEetCertificateTransferUri(certificateQr)
    if (!certificatePair.ok) throw new Error("Bad QR")
    // A phone that ignored the QR's type and answered as an account target.
    startTransferTarget(relay.deps, {
      pair: certificatePair.value,
      onState: () => undefined,
    })

    const accountSource: TransferSourceState[] = []
    startTransferSource(relay.deps, {
      payload: {
        masterKey: MasterKey("000102030405060708090a0b0c0d0e0f"),
        accountName: NonEmptyString255("Shop"),
        transports: [],
      },
      onState: (state) => accountSource.push(state),
    })
    const accountQr = qrOf(accountSource)
    expect(parseEetCertificateTransferUri(accountQr).ok).toBe(false)
    const accountPair = parsePairUri(accountQr)
    if (!accountPair.ok) throw new Error("Bad QR")
    startEetCertificateTransferTarget(relay.deps, {
      pair: accountPair.value,
      onState: () => undefined,
    })
    await flush()

    // Each source drops the other purpose's hello: its proof does not hold.
    expect(certificateSource.at(-1)?.phase).toBe("waiting")
    expect(accountSource.at(-1)?.phase).toBe("waiting")
  })
})

describe("certificate transfer payload", () => {
  test.each([
    ["an empty password", { ...payload, password: "" }],
    ["a password over 64 characters", { ...payload, password: "a".repeat(65) }],
    ["a file that is not base64", { ...payload, p12: "not base64!" }],
    ["a file over the cap", { ...payload, p12: "A".repeat(60_004) }],
  ])("rejects %s", (_name, candidate) => {
    expect(
      EetCertificateTransferPayloadSchema.safeParse(candidate).success
    ).toBe(false)
  })

  test("takes a CA EET certificate's size and password", () => {
    const p12 = "A".repeat(Math.ceil((7 * 1024) / 3) * 4)
    expect(
      EetCertificateTransferPayloadSchema.parse({ p12, password: "aB3dE7gH" })
    ).toEqual({ p12, password: "aB3dE7gH" })
  })
})
