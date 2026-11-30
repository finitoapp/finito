import {
  type AtomLifetime,
  renewAtomLifetime,
} from "@payky/app-shared/atom-lifetime"
import {
  businessSiteTransports,
  deriveBusinessSiteOwner,
} from "@payky/core/modules/business-site/business-site-owner"
import { atom } from "jotai"
import { nativeEnv } from "../core/native-env.ts"
import { accountAtom } from "./account.ts"
import { evoluAtom } from "./evolu.ts"

const businessSiteOwnerLifetimeAtom = atom<AtomLifetime>(() => ({
  current: null,
}))

/**
 * Whether an account's site owner syncs and its site registers. A demo
 * account's never does, since it never syncs (demo-data/0001), and neither
 * does an e2e build's, which keeps the site local as the fake mint keeps the
 * Cashu wallet: no run claims an address on the real relay.
 */
export const syncsBusinessSite = (account: {
  readonly demo: string | null
}): boolean => account.demo === null && !nativeEnv.EXPO_PUBLIC_PAYKY_E2E

/**
 * The active account's site owner in the app Evolu, synced with the relay the
 * business site reads (`businessSiteTransports`) for as long as it is read:
 * the Website tab writes under it, and `AppEvoluConsumers` keeps it read
 * while the account is active and its website switch is on
 * (business-site/0007), so a save still leaves for the relay after the
 * merchant moves on. The previous account's owner is released as soon as a
 * new one starts, as `cashuShardStoreAtom` releases its store. Only an
 * account that `syncsBusinessSite` syncs it.
 */
export const businessSiteOwnerAtom = atom(async (get, options) => {
  const signal = renewAtomLifetime(
    get(businessSiteOwnerLifetimeAtom),
    options.signal
  )
  const account = await get(accountAtom)
  const evolu = await get(evoluAtom)
  const owner = deriveBusinessSiteOwner(account.masterKey)
  if (syncsBusinessSite(account) && !signal.aborted) {
    // biome-ignore lint/correctness/useHookAtTopLevel: Evolu's useOwner starts an owner's sync, it is no React hook
    const unuse = evolu.useOwner(owner, businessSiteTransports(owner.id))
    signal.addEventListener("abort", unuse, { once: true })
  }
  return owner
})
