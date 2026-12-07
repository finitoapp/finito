import { type AppOwner, deriveShardOwner, type ShardOwner } from "@evolu/common"

/**
 * The account's EET log owner, which holds only the `eetAttempt` table
 * (eet/0017). Derived as the reservation owner is, SLIP-21 over the app
 * owner's encryption key on a path of its own, so every device of the account
 * and a restore from the recovery phrase derive the same one. A private
 * `ShardOwner`, synced only while the account switches the log's sync on
 * (`eetSettings.logSyncEnabled`); otherwise its rows stay on the device that
 * wrote them. The path is pinned: another one would leave every account's log
 * under an owner nothing reads.
 */
export const deriveEetLogOwner = (appOwner: AppOwner): ShardOwner =>
  deriveShardOwner(appOwner, ["eet-log"])
