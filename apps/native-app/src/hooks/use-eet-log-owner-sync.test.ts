import { createAppOwner, type OwnerTransport } from "@evolu/common"
import { deriveEetLogOwner } from "@payky/core/modules/eet/eet-log-owner"
import {
  createMasterKey,
  deriveEvoluOwnerSecret,
} from "@payky/core/modules/shared/key-derivation"
import { describe, expect, test, vi } from "vitest"

vi.mock("../atoms/account.ts", () => ({ accountAtom: {} }))
vi.mock("../atoms/evolu.ts", () => ({ evoluAtom: {} }))

const { syncEetLogOwner } = await import("./use-eet-log-owner-sync.ts")

// An account's backends as a new one starts with them: Linky's plain relay and
// the live relay, whose room is the app owner's id.
const accountTransports = [
  { type: "WebSocket", url: "wss://evolu.linky.fit" },
  // biome-ignore lint/suspicious/noTemplateCurlyInString: the stored placeholder, as the device database holds it
  { type: "WebSocket", url: "wss://live.finito.fit/${appOwnerId}" },
] as const

/** An Evolu that records which owners it syncs and which it stops. */
const createFakeEvolu = () => {
  const registered: Array<{
    readonly ownerId: string
    readonly transports: ReadonlyArray<OwnerTransport>
  }> = []
  const released: string[] = []
  return {
    registered,
    released,
    evolu: {
      appOwner: createAppOwner(deriveEvoluOwnerSecret(createMasterKey())),
      useOwner: (
        owner: { readonly id: string },
        transports?: ReadonlyArray<OwnerTransport>
      ) => {
        registered.push({ ownerId: owner.id, transports: transports ?? [] })
        return () => {
          released.push(owner.id)
        }
      },
    },
  }
}

describe("the EET log owner's sync", () => {
  test("a real account syncs it through its own backends, in the app owner's rooms, until stopped", () => {
    const { evolu, registered, released } = createFakeEvolu()
    const owner = deriveEetLogOwner(evolu.appOwner)

    const stop = syncEetLogOwner(evolu, {
      demo: null,
      transports: accountTransports,
    })

    expect(owner.id).not.toBe(evolu.appOwner.id)
    expect(registered).toEqual([
      {
        ownerId: owner.id,
        transports: [
          { type: "WebSocket", url: "wss://evolu.linky.fit/" },
          {
            type: "WebSocket",
            url: `wss://live.finito.fit/${evolu.appOwner.id}`,
          },
        ],
      },
    ])
    expect(released).toEqual([])

    stop?.()
    expect(released).toEqual([owner.id])
  })

  test("a demo account, or one with every backend off, syncs nothing", () => {
    const { evolu, registered } = createFakeEvolu()

    expect(
      syncEetLogOwner(evolu, { demo: "seeded", transports: accountTransports })
    ).toBeUndefined()
    expect(syncEetLogOwner(evolu, { demo: null, transports: [] })).toBe(
      undefined
    )
    expect(registered).toEqual([])
  })
})
