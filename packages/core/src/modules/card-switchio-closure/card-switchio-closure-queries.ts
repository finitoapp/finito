import { type InferRow, type KyselyNotNull, sqliteTrue } from "@evolu/common"

import { createQuery } from "../../evolu/schema.ts"
import type { AccountId } from "../account/account-types.ts"
import type { DeviceId } from "../device/device-types.ts"
import { cacheQuery } from "../shared/evolu-utils.ts"
import type { NonEmptyString255, TimestampMs } from "../shared/schema.ts"
import type { CardSwitchioClosureId } from "./card-switchio-closure-types.ts"

const closureColumns = [
  "cardSwitchioClosure.id",
  "cardSwitchioClosure.accountId",
  "cardSwitchioClosure.deviceId",
  "cardSwitchioClosure.currency",
  "cardSwitchioClosure.batchNumber",
  "cardSwitchioClosure.shiftNumber",
  "cardSwitchioClosure.debitsCount",
  "cardSwitchioClosure.debitsAmount",
  "cardSwitchioClosure.creditsCount",
  "cardSwitchioClosure.creditsAmount",
  "cardSwitchioClosure.adjsCount",
  "cardSwitchioClosure.adjsAmount",
  "cardSwitchioClosure.terminalDateTime",
  "cardSwitchioClosure.terminalId",
  "cardSwitchioClosure.closedAt",
  "device.name as deviceName",
] as const

interface ClosureNotNull {
  readonly accountId: KyselyNotNull
  readonly deviceId: KyselyNotNull
  readonly currency: KyselyNotNull
  readonly batchNumber: KyselyNotNull
  readonly debitsCount: KyselyNotNull
  readonly debitsAmount: KyselyNotNull
  readonly creditsCount: KyselyNotNull
  readonly creditsAmount: KyselyNotNull
  readonly closedAt: KyselyNotNull
}

/** Every SwitchioPay (ECR) closure of every device, the newest first. */
export const cardSwitchioClosuresQuery = cacheQuery((limit: number) =>
  createQuery((db) =>
    db
      .selectFrom("cardSwitchioClosure")
      .leftJoin("device", "device.id", "cardSwitchioClosure.deviceId")
      .select(closureColumns)
      .where("cardSwitchioClosure.isDeleted", "is not", sqliteTrue)
      .where("cardSwitchioClosure.closedAt", "is not", null)
      .where("cardSwitchioClosure.terminalId", "is", null)
      .orderBy("cardSwitchioClosure.closedAt", "desc")
      .orderBy("cardSwitchioClosure.id")
      .limit(limit)
      .$narrowType<ClosureNotNull>()
  )
)

/**
 * The closures of one Comgate terminal, by its login, under one card
 * account, the newest first (comgate/0007): any device may have run them.
 */
export const comgateTerminalClosuresQuery =
  ({
    accountId,
    terminalId,
  }: {
    readonly accountId: AccountId
    readonly terminalId: NonEmptyString255
  }) =>
  (limit: number) =>
    createQuery((db) =>
      db
        .selectFrom("cardSwitchioClosure")
        .leftJoin("device", "device.id", "cardSwitchioClosure.deviceId")
        .select(closureColumns)
        .where("cardSwitchioClosure.accountId", "=", accountId)
        .where("cardSwitchioClosure.terminalId", "=", terminalId)
        .where("cardSwitchioClosure.isDeleted", "is not", sqliteTrue)
        .where("cardSwitchioClosure.closedAt", "is not", null)
        .orderBy("cardSwitchioClosure.closedAt", "desc")
        .orderBy("cardSwitchioClosure.id")
        .limit(limit)
        .$narrowType<ClosureNotNull>()
    )

/**
 * Whether one phone closed its SwitchioPay batch after a moment, by that
 * phone's own clock (refund/0008): the ECR closures it recorded since. Its
 * own writes, so never stale on the phone itself. A Comgate closure run
 * from the phone closed no SwitchioPay batch of its own.
 */
export const cardSwitchioClosuresOfDeviceSinceQuery = cacheQuery(
  ({
    deviceId,
    since,
  }: {
    readonly deviceId: DeviceId
    readonly since: TimestampMs
  }) =>
    createQuery((db) =>
      db
        .selectFrom("cardSwitchioClosure")
        .select(["id", "closedAt"])
        .where("deviceId", "=", deviceId)
        .where("terminalId", "is", null)
        .where("closedAt", ">", since)
        .where("isDeleted", "is not", sqliteTrue)
        .limit(1)
    )
)

export type CardSwitchioClosureListRow = InferRow<
  ReturnType<typeof cardSwitchioClosuresQuery>
>

/**
 * The latest SwitchioPay (ECR) closure of each device that has ever closed a
 * batch, with the device's name: the business's terminals, as far as this
 * app knows them.
 */
export const lastCardSwitchioClosurePerDeviceQuery = createQuery((db) =>
  db
    .selectFrom("cardSwitchioClosure")
    .leftJoin("device", "device.id", "cardSwitchioClosure.deviceId")
    .select(closureColumns)
    .where("cardSwitchioClosure.isDeleted", "is not", sqliteTrue)
    .where("cardSwitchioClosure.closedAt", "is not", null)
    .where("cardSwitchioClosure.deviceId", "is not", null)
    .where("cardSwitchioClosure.terminalId", "is", null)
    // A removed device is no terminal to close any more; one that registers
    // again comes back. A closure by a device whose row has not synced yet
    // is still shown, as an unknown device.
    .where("device.isDeleted", "is not", sqliteTrue)
    .where((eb) =>
      eb.not(
        eb.exists(
          eb
            .selectFrom("cardSwitchioClosure as newer")
            .select("newer.id")
            .whereRef("newer.deviceId", "=", "cardSwitchioClosure.deviceId")
            .where("newer.terminalId", "is", null)
            .where("newer.isDeleted", "is not", sqliteTrue)
            .where((eb) =>
              eb.or([
                eb(
                  "newer.closedAt",
                  ">",
                  eb.ref("cardSwitchioClosure.closedAt")
                ),
                eb.and([
                  eb(
                    "newer.closedAt",
                    "=",
                    eb.ref("cardSwitchioClosure.closedAt")
                  ),
                  eb("newer.id", ">", eb.ref("cardSwitchioClosure.id")),
                ]),
              ])
            )
        )
      )
    )
    .orderBy("device.name")
    .orderBy("cardSwitchioClosure.deviceId")
    .$narrowType<ClosureNotNull>()
)

export type LastCardSwitchioClosureRow = InferRow<
  typeof lastCardSwitchioClosurePerDeviceQuery
>

/** One closure, on either protocol, by its id. */
export const cardSwitchioClosureByIdQuery = cacheQuery(
  (id: CardSwitchioClosureId) =>
    createQuery((db) =>
      db
        .selectFrom("cardSwitchioClosure")
        .leftJoin("device", "device.id", "cardSwitchioClosure.deviceId")
        .select(closureColumns)
        .where("cardSwitchioClosure.id", "=", id)
        .where("cardSwitchioClosure.isDeleted", "is not", sqliteTrue)
        .where("cardSwitchioClosure.closedAt", "is not", null)
        .$narrowType<ClosureNotNull>()
    )
)
