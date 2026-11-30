import {
  type AppOwner,
  isNonEmptyArray,
  type NonEmptyReadonlyArray,
  type OwnerId,
  type OwnerTransport,
  type ShardOwner,
  type SharedOwner,
} from "@evolu/common"
import {
  type AtomLifetime,
  renewAtomLifetime,
} from "@payky/app-shared/atom-lifetime"
import type { DeviceAccount } from "@payky/core/evolu/device-account"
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

/** What decides where an owner syncs: the active account and its owners. */
interface OwnerTransportsInput {
  readonly ownerId: OwnerId
  readonly appOwnerId: OwnerId
  readonly account: Pick<DeviceAccount, "demo" | "transports">
}

/**
 * A public owner's transports: `relay`'s for an account that
 * `syncsPublicOwners`, none otherwise.
 */
export const publicOwnerTransports =
  (relay: (ownerId: OwnerId) => NonEmptyReadonlyArray<OwnerTransport>) =>
  ({ ownerId, account }: OwnerTransportsInput): ReadonlyArray<OwnerTransport> =>
    syncsPublicOwners(account) ? relay(ownerId) : []

/**
 * An atom holding the owner that `derive` hangs off the active account's
 * Evolu owner, a public `SharedOwner` or a private `ShardOwner`, synced with
 * `transports` for as long as the atom is read: a screen writes under it, and
 * `AppEvoluConsumers` keeps it read while the feature's switch is on, so a
 * save still leaves for the relay after the merchant moves on. The previous
 * account's owner is released as soon as a new one starts, as
 * `cashuShardStoreAtom` releases its store. No transports leave it local.
 */
export const createSharedOwnerAtom = <Owner extends SharedOwner | ShardOwner>({
  derive,
  transports,
}: {
  readonly derive: (appOwner: AppOwner) => Owner
  readonly transports: (
    input: OwnerTransportsInput
  ) => ReadonlyArray<OwnerTransport>
}) => {
  const lifetimeAtom = atom<AtomLifetime>(() => ({ current: null }))
  return atom(async (get, options) => {
    const signal = renewAtomLifetime(get(lifetimeAtom), options.signal)
    const account = await get(accountAtom)
    const evolu = await get(evoluAtom)
    const owner = derive(evolu.appOwner)
    const ownerTransports = transports({
      ownerId: owner.id,
      appOwnerId: evolu.appOwner.id,
      account,
    })
    if (isNonEmptyArray(ownerTransports) && !signal.aborted) {
      // biome-ignore lint/correctness/useHookAtTopLevel: Evolu's useOwner starts an owner's sync, it is no React hook
      const unuse = evolu.useOwner(owner, ownerTransports)
      signal.addEventListener("abort", unuse, { once: true })
    }
    return owner
  })
}
