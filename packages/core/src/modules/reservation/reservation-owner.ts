import { type AppOwner, deriveShardOwner, type ShardOwner } from "@evolu/common"

/**
 * The account's reservation owner, which holds only the `reservation` table
 * (reservation/0001). Derived as the site, offer and opening hours owners
 * are, SLIP-21 over the app owner's encryption key on a path of its own, so
 * every device of the account and a restore from the recovery phrase derive
 * the same one. A private `ShardOwner`, not a `SharedOwner`: the rows hold
 * guests' names, phones and e-mails, so its readonly half is never handed
 * out. It syncs through the account's own transports, as the app owner does.
 */
export const deriveReservationOwner = (appOwner: AppOwner): ShardOwner =>
  deriveShardOwner(appOwner, ["reservation"])
