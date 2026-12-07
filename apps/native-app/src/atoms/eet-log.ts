import { resolveAccountTransports } from "@payky/core/evolu/device-account"
import { deriveEetLogOwner } from "@payky/core/modules/eet/eet-log-owner"
import { createSharedOwnerAtom } from "./shared-owner.ts"

/**
 * The active account's EET log owner (eet/0017), synced while it is read
 * exactly where the app owner syncs, as the reservation owner is: the
 * account's own transports, `${appOwnerId}` resolved with the app owner's
 * id, and none on a demo account. Only `AppEvoluConsumers` reads it, and
 * only while the account switches the log's sync on: the log's screens take
 * the owner's id from `useEetLogOwnerId`, which starts nothing, so with the
 * switch off a device keeps its own requests and nothing more.
 */
export const eetLogOwnerAtom = createSharedOwnerAtom({
  derive: deriveEetLogOwner,
  transports: ({ account, appOwnerId }) =>
    resolveAccountTransports(account, appOwnerId),
})
