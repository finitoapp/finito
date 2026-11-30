import {
  createMasterKey,
  type MasterKey,
} from "@payky/core/modules/shared/key-derivation"
import { createStore, type PrimitiveAtom } from "jotai"
import { describe, expect, test, vi } from "vitest"

const fake = vi.hoisted(() => ({
  registered: [] as Array<{ ownerId: string; relays: Array<unknown> }>,
  released: [] as string[],
}))

const env = vi.hoisted(() => ({ EXPO_PUBLIC_PAYKY_E2E: false }))
vi.mock("../core/native-env.ts", () => ({ nativeEnv: env }))
vi.mock("./account.ts", async () => {
  const { atom } = await import("jotai")
  return { accountAtom: atom({ masterKey: "", demo: null as string | null }) }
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
        transports: ReadonlyArray<{ readonly url: string }>
      ) => {
        fake.registered.push({
          ownerId: owner.id,
          relays: transports.map((transport) => transport.url),
        })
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
  }>
}
const { offerOwnerAtom } = await import("./offer.ts")
const { businessSiteOwnerAtom } = await import("./business-site.ts")

const setUp = (demo: string | null) => {
  fake.registered.length = 0
  fake.released.length = 0
  const store = createStore()
  store.set(accountAtom, { masterKey: createMasterKey(), demo })
  return store
}

describe("the offer owner", () => {
  test("a demo account syncs no offer owner", async () => {
    const store = setUp("seeded")
    await store.get(offerOwnerAtom)
    expect(fake.registered).toEqual([])
  })

  test("an e2e build syncs no offer owner", async () => {
    env.EXPO_PUBLIC_PAYKY_E2E = true
    try {
      const store = setUp(null)
      await store.get(offerOwnerAtom)
      expect(fake.registered).toEqual([])
    } finally {
      env.EXPO_PUBLIC_PAYKY_E2E = false
    }
  })

  test("a real account syncs its offer owner, apart from the site owner, through the site's relay", async () => {
    const store = setUp(null)
    const owner = await store.get(offerOwnerAtom)
    const siteOwner = await store.get(businessSiteOwnerAtom)
    expect(owner.id).not.toBe(siteOwner.id)
    expect(fake.registered[0]).toEqual({
      ownerId: owner.id,
      relays: [`wss://evolu.linky.fit/?ownerId=${owner.id}`],
    })
  })

  test("an account switch releases the previous account's offer owner", async () => {
    const store = setUp(null)
    const unsubscribe = store.sub(offerOwnerAtom, () => {})
    const first = await store.get(offerOwnerAtom)
    store.set(accountAtom, { masterKey: createMasterKey(), demo: null })
    const second = await store.get(offerOwnerAtom)
    unsubscribe()
    expect(second.id).not.toBe(first.id)
    expect(fake.registered.map((entry) => entry.ownerId)).toEqual([
      first.id,
      second.id,
    ])
    expect(fake.released).toEqual([first.id])
  })
})
