import type { OwnerTransport } from "@evolu/common"
import {
  createMasterKey,
  type MasterKey,
} from "@payky/core/modules/shared/key-derivation"
import { createStore, type PrimitiveAtom } from "jotai"
import { describe, expect, test, vi } from "vitest"

const fake = vi.hoisted(() => ({
  registered: [] as Array<{
    ownerId: string
    transports: ReadonlyArray<unknown>
  }>,
  released: [] as string[],
}))

const env = vi.hoisted(() => ({ EXPO_PUBLIC_PAYKY_E2E: false }))
vi.mock("../core/native-env.ts", () => ({ nativeEnv: env }))
vi.mock("./account.ts", async () => {
  const { atom } = await import("jotai")
  return {
    accountAtom: atom({
      masterKey: "",
      demo: null as string | null,
      transports: [] as ReadonlyArray<unknown>,
    }),
  }
})
vi.mock("./evolu.ts", async () => {
  const { atom } = await import("jotai")
  const { createAppOwner } = await import("@evolu/common")
  const { deriveEvoluOwnerSecret } = await import(
    "@payky/core/modules/shared/key-derivation"
  )
  const { accountAtom } = await import("./account.ts")
  return {
    // As the real one: the active account's Evolu, under its Evolu owner.
    evoluAtom: atom(async (get) => ({
      appOwner: createAppOwner(
        deriveEvoluOwnerSecret((await get(accountAtom)).masterKey as MasterKey)
      ),
      useOwner: (
        owner: { readonly id: string },
        transports: ReadonlyArray<OwnerTransport>
      ) => {
        fake.registered.push({ ownerId: owner.id, transports })
        return () => fake.released.push(owner.id)
      },
    })),
  }
})

// The mock's own atom, writable, which the real module's type is not.
const { accountAtom } = (await import("./account.ts")) as unknown as {
  readonly accountAtom: PrimitiveAtom<{
    readonly masterKey: MasterKey
    readonly demo: string | null
    readonly transports: ReadonlyArray<{
      readonly type: "WebSocket"
      readonly url: string
    }>
  }>
}
const { evoluAtom } = await import("./evolu.ts")
const { reservationOwnerAtom } = await import("./reservation.ts")

// An account's backends as a new one starts with them: Linky's plain relay and
// the live relay, whose room is the app owner's id.
const accountTransports = [
  { type: "WebSocket", url: "wss://evolu.linky.fit" },
  // biome-ignore lint/suspicious/noTemplateCurlyInString: the stored placeholder, as the device database holds it
  { type: "WebSocket", url: "wss://live.finito.fit/${appOwnerId}" },
] as const

const setUp = (
  demo: string | null,
  transports: ReadonlyArray<{
    readonly type: "WebSocket"
    readonly url: string
  }> = accountTransports
) => {
  fake.registered.length = 0
  fake.released.length = 0
  const store = createStore()
  store.set(accountAtom, { masterKey: createMasterKey(), demo, transports })
  return store
}

describe("the reservation owner", () => {
  test("a real account syncs it through its own backends, in the app owner's rooms", async () => {
    const store = setUp(null)
    const owner = await store.get(reservationOwnerAtom)
    const { appOwner } = await store.get(evoluAtom)

    expect(owner.type).toBe("ShardOwner")
    expect(owner.id).not.toBe(appOwner.id)
    expect(fake.registered).toEqual([
      {
        ownerId: owner.id,
        transports: [
          { type: "WebSocket", url: "wss://evolu.linky.fit/" },
          { type: "WebSocket", url: `wss://live.finito.fit/${appOwner.id}` },
        ],
      },
    ])
  })

  test("an e2e build syncs it as it syncs the app owner", async () => {
    env.EXPO_PUBLIC_PAYKY_E2E = true
    try {
      const store = setUp(null)
      const owner = await store.get(reservationOwnerAtom)
      expect(fake.registered.map((entry) => entry.ownerId)).toEqual([owner.id])
    } finally {
      env.EXPO_PUBLIC_PAYKY_E2E = false
    }
  })

  test("a demo account, or one with every backend off, syncs nothing", async () => {
    await setUp("seeded").get(reservationOwnerAtom)
    expect(fake.registered).toEqual([])

    await setUp(null, []).get(reservationOwnerAtom)
    expect(fake.registered).toEqual([])
  })

  test("an account switch releases the previous account's reservation owner", async () => {
    const store = setUp(null)
    const unsubscribe = store.sub(reservationOwnerAtom, () => {})
    const first = await store.get(reservationOwnerAtom)
    store.set(accountAtom, {
      masterKey: createMasterKey(),
      demo: null,
      transports: accountTransports,
    })
    const second = await store.get(reservationOwnerAtom)
    unsubscribe()
    expect(second.id).not.toBe(first.id)
    expect(fake.registered.map((entry) => entry.ownerId)).toEqual([
      first.id,
      second.id,
    ])
    expect(fake.released).toEqual([first.id])
  })
})
