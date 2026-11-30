import type {
  AppOwner,
  NonEmptyReadonlyArray,
  OwnerId,
  OwnerTransport,
  SharedOwner,
} from "@evolu/common"
import {
  type AtomLifetime,
  renewAtomLifetime,
} from "@payky/app-shared/atom-lifetime"
import { atom } from "jotai"
import { nativeEnv } from "../core/native-env.ts"
import { accountAtom } from "./account.ts"
import { evoluAtom } from "./evolu.ts"

/**
 * Whether an account's public owners (the business site's, the opening
 * hours') sync, and its site registers. A demo account's never do, since it
 * never syncs (demo-data/0001), and neither do an e2e build's, which keeps
 * them local as the fake mint keeps the Cashu wallet: no run claims an
 * address or writes hours on the real relay.
 */
export const syncsPublicOwners = (account: {
  readonly demo: string | null
}): boolean => account.demo === null && !nativeEnv.EXPO_PUBLIC_PAYKY_E2E

/**
 * An atom holding the active account's `SharedOwner` that `derive` hangs off
 * its Evolu owner, synced with `transports` for as long as the atom is read:
 * a screen writes under it, and `AppEvoluConsumers` keeps it read while the
 * feature's switch is on, so a save still leaves for the relay after the
 * merchant moves on. The previous account's owner is released as soon as a
 * new one starts, as `cashuShardStoreAtom` releases its store. Only an
 * account that `syncsPublicOwners` syncs it.
 */
export const createSharedOwnerAtom = ({
  derive,
  transports,
}: {
  readonly derive: (appOwner: AppOwner) => SharedOwner
  readonly transports: (
    ownerId: OwnerId
  ) => NonEmptyReadonlyArray<OwnerTransport>
}) => {
  const lifetimeAtom = atom<AtomLifetime>(() => ({ current: null }))
  return atom(async (get, options) => {
    const signal = renewAtomLifetime(get(lifetimeAtom), options.signal)
    const account = await get(accountAtom)
    const evolu = await get(evoluAtom)
    const owner = derive(evolu.appOwner)
    if (syncsPublicOwners(account) && !signal.aborted) {
      // biome-ignore lint/correctness/useHookAtTopLevel: Evolu's useOwner starts an owner's sync, it is no React hook
      const unuse = evolu.useOwner(owner, transports(owner.id))
      signal.addEventListener("abort", unuse, { once: true })
    }
    return owner
  })
}
