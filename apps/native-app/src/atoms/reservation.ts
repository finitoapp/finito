import { resolveAccountTransports } from "@payky/core/evolu/device-account"
import { deriveReservationOwner } from "@payky/core/modules/reservation/reservation-owner"
import { createSharedOwnerAtom } from "./shared-owner.ts"

/**
 * The active account's reservation owner in the app Evolu (reservation/0001),
 * synced while it is read exactly where the app owner syncs: the account's
 * own transports, `${appOwnerId}` resolved with the app owner's id so it
 * rides the app owner's relay rooms and connections, and none on a demo
 * account. An e2e build syncs it as it syncs the app owner. The reservation
 * screens write under it, and `AppEvoluConsumers` keeps it read while the
 * account's reservations switch is on.
 */
export const reservationOwnerAtom = createSharedOwnerAtom({
  derive: deriveReservationOwner,
  transports: ({ account, appOwnerId }) =>
    resolveAccountTransports(account, appOwnerId),
})
