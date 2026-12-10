import type { IndexesConfig } from "@evolu/common/local-first"
import { AccountId } from "../account/account-types.ts"
import { DeviceId } from "../device/device-types.ts"
import {
  FiatCurrencySchema,
  type InferTable,
  IntegerSchema,
  NonEmptyString255Schema,
  NonNegativeIntegerSchema,
  TimestampMsSchema,
} from "../shared/schema.ts"
import { CardSwitchioClosureId } from "./card-switchio-closure-types.ts"

/**
 * A card terminal's batch closed from this app. Only successful closures are
 * kept, on either protocol of the card account:
 *
 * - An ECR closure (`terminalId` null) belongs to the device whose
 *   SwitchioPay closed it (payment/0008): the result names no terminal, and
 *   the row's id is minted before SwitchioPay is launched, so the same
 *   result taken twice (its promise, then the restored copy) writes one row.
 * - A Comgate closure belongs to the terminal, its Comgate login
 *   (`terminalId`), and may be run from any device of the account
 *   (comgate/0007); `deviceId` is the device that ran it. Its id derives
 *   from the login and the batch number, so the same answer written twice
 *   is one row. Comgate reports no shift, adjustments or terminal time.
 */
export const cardSwitchioClosure = {
  id: CardSwitchioClosureId,
  /** The `cardSwitchio` account the batch belongs to. */
  accountId: AccountId,
  deviceId: DeviceId,
  /** The account's currency when the batch was closed; the result names none. */
  currency: FiatCurrencySchema,
  batchNumber: NonNegativeIntegerSchema,
  /** Null for a Comgate closure. */
  shiftNumber: NonNegativeIntegerSchema.nullable(),
  debitsCount: NonNegativeIntegerSchema,
  /** What the cards were charged, tips included, in minor units. */
  debitsAmount: IntegerSchema,
  creditsCount: NonNegativeIntegerSchema,
  creditsAmount: IntegerSchema,
  /** Null for a Comgate closure, as `adjsAmount`. */
  adjsCount: NonNegativeIntegerSchema.nullable(),
  /** Adjustments may be signed. */
  adjsAmount: IntegerSchema.nullable(),
  /** The terminal's own time, verbatim; its format is the terminal's. */
  terminalDateTime: NonEmptyString255Schema.nullable(),
  /** The Comgate terminal's login (comgate/0007); null for an ECR closure. */
  terminalId: NonEmptyString255Schema.nullable(),
  /** When this app recorded the closure, by its own clock. */
  closedAt: TimestampMsSchema,
} as const

export const cardSwitchioClosureIndexes = ((create) => [
  create("cardSwitchioClosure_deviceId_closedAt")
    .on("cardSwitchioClosure")
    .columns(["deviceId", "closedAt"]),
  create("cardSwitchioClosure_accountId_terminalId_closedAt")
    .on("cardSwitchioClosure")
    .columns(["accountId", "terminalId", "closedAt"]),
]) satisfies IndexesConfig

export type CardSwitchioClosureRow = InferTable<typeof cardSwitchioClosure>
