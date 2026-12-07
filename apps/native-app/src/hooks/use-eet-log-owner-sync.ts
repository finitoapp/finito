import { isNonEmptyArray, type UnuseOwner } from "@evolu/common"
import {
  type DeviceAccount,
  resolveAccountTransports,
} from "@payky/core/evolu/device-account"
import type { Evolu } from "@payky/core/evolu/schema"
import { deriveEetLogOwner } from "@payky/core/modules/eet/eet-log-owner"
import { useAtomValue } from "jotai"
import { useEffect } from "react"
import { accountAtom } from "../atoms/account.ts"
import { evoluAtom } from "../atoms/evolu.ts"

/**
 * Starts syncing the account's EET log owner (eet/0017) exactly where the
 * app owner syncs, as the reservation owner does: the account's own
 * transports, `${appOwnerId}` resolved with the app owner's id. Returns what
 * stops it, or nothing for an account that syncs nowhere (a demo account,
 * every backend off).
 */
export const syncEetLogOwner = (
  evolu: Pick<Evolu, "appOwner" | "useOwner">,
  account: Pick<DeviceAccount, "demo" | "transports">
): UnuseOwner | undefined => {
  const transports = resolveAccountTransports(account, evolu.appOwner.id)
  if (!isNonEmptyArray(transports)) return undefined
  // biome-ignore lint/correctness/useHookAtTopLevel: Evolu's useOwner starts an owner's sync, it is no React hook
  return evolu.useOwner(deriveEetLogOwner(evolu.appOwner), transports)
}

/**
 * Keeps the EET log owner syncing while the calling component is mounted and
 * stops it the moment it unmounts, so switching the log's sync off stops it
 * at once. The owners `createSharedOwnerAtom` keeps sync until the account
 * switches instead, since screens hold them to write under; nothing holds
 * this one: the log's screens only derive its id (`useEetLogOwnerId`) and
 * core writes under it without syncing it. Evolu shares the relay connection
 * with the app owner by reference count, so stopping this owner leaves the
 * app owner's sync alone.
 */
export function useEetLogOwnerSync(): void {
  const evolu = useAtomValue(evoluAtom)
  const account = useAtomValue(accountAtom)
  useEffect(() => syncEetLogOwner(evolu, account), [evolu, account])
}
