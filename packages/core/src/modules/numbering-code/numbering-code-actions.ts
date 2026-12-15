import {
  type LockManagerDep,
  type MutationOptions,
  ok,
  type Run,
  type Task,
} from "@evolu/common"

import type { EvoluOwnerDep } from "../../deps.ts"
import {
  keepNumberingCode,
  keptNumberingCodeQuery,
} from "../../evolu/device-numbering-code.ts"
import type { DeviceId } from "../device/device-types.ts"
import type { DeviceAccountDep, EvoluDep } from "../shared/evolu-deps.ts"
import { runMutationWithCompletion } from "../shared/evolu-utils.ts"
import {
  type NumberingCodeIndex,
  NumberingCodeIndexSchema,
} from "../shared/numbering.ts"
import {
  largestNumberingCodeIndexQuery,
  numberingCodeHistoryQuery,
  numberingCodeHoldersQuery,
  numberingCodeOfDeviceQuery,
} from "./numbering-code-queries.ts"
import {
  createNumberingCodeId,
  usedNumberingCodeId,
} from "./numbering-code-utils.ts"

/*
 * The one writer of assignments and reservations (`numbering-code-isolation.test.ts`),
 * under one lock per account so tabs serialize allocation (device/0001).
 * The lock takes no other
 * lock, so the payment and document locks can hold it inside theirs.
 * Each code a device takes is also kept in its device database, which
 * outlives the app database when the account is removed and added again.
 */

export type NumberingCodeDeps = EvoluDep &
  EvoluOwnerDep &
  LockManagerDep &
  DeviceAccountDep

const underNumberingCodeLock = <T>(
  run: Run<NumberingCodeDeps>,
  take: () => Promise<T>
): Promise<T> =>
  run.deps.lockManager.request(
    `payky-numbering-code-${run.deps.evoluOwner.id}`,
    take
  )

const loadLargestCodeIndex = async (
  run: Run<NumberingCodeDeps>
): Promise<number> => {
  const maxima = await run.deps.evolu.loadQuery(largestNumberingCodeIndexQuery)
  return Math.max(...maxima.map((row) => row.largestCodeIndex ?? 0))
}

const loadKeptCode = async (
  run: Run<NumberingCodeDeps>,
  deviceId: DeviceId
): Promise<NumberingCodeIndex | null> => {
  const { deviceEvolu, deviceAccountId } = run.deps
  const [kept] = await deviceEvolu.loadQuery(
    keptNumberingCodeQuery(deviceAccountId, deviceId)
  )
  return kept?.codeIndex ?? null
}

/** Reserve every code permanently, including a code recovered locally. */
const writeCode = async (
  run: Run<NumberingCodeDeps>,
  deviceId: DeviceId,
  codeIndex: NumberingCodeIndex
): Promise<void> => {
  const { evolu, evoluOwner, deviceEvolu, deviceAccountId } = run.deps
  keepNumberingCode(deviceEvolu, {
    accountId: deviceAccountId,
    deviceId,
    codeIndex,
  })
  await runMutationWithCompletion((options: MutationOptions) => {
    const owned = { ...options, owner: evoluOwner }
    evolu.upsert(
      "usedNumberingCode",
      { id: usedNumberingCodeId(codeIndex), codeIndex },
      owned
    )
    evolu.upsert(
      "numberingCode",
      { id: createNumberingCodeId(deviceId), deviceId, codeIndex },
      owned
    )
  })
}

/**
 * Gives `deviceId` the code one above every code ever given: in the app
 * reservation history, and the one this device kept, which an
 * emptied app database has not seen again yet.
 */
const giveNextCode = async (
  run: Run<NumberingCodeDeps>,
  deviceId: DeviceId,
  kept: NumberingCodeIndex | null
): Promise<NumberingCodeIndex> => {
  const largest = await loadLargestCodeIndex(run)
  const next = Math.max(largest, kept ?? 0) + 1
  const codeIndex = NumberingCodeIndexSchema.safeDecode(next)
  // 9999 codes fit the specific symbol (payment/0039); every new device id
  // uses one for good, but no account reaches that many, so running out is
  // not a domain failure.
  if (!codeIndex.success) throw new Error(`No numbering code is left: ${next}`)
  await writeCode(run, deviceId, codeIndex.data)
  return codeIndex.data
}

/**
 * The code `deviceId` numbers under, taken at its first number (device/0001).
 *
 * Restore the local copy only before the account has synced its reservation.
 * Once reserved, a code with no holder stays retired.
 */
export const loadOrTakeNumberingCode =
  ({
    deviceId,
  }: {
    readonly deviceId: DeviceId
  }): Task<NumberingCodeIndex, never, NumberingCodeDeps> =>
  async (run) =>
    ok(
      await underNumberingCodeLock(run, async () => {
        const { evolu, deviceEvolu, deviceAccountId } = run.deps
        const [[own], kept] = await Promise.all([
          evolu.loadQuery(numberingCodeOfDeviceQuery(deviceId)),
          loadKeptCode(run, deviceId),
        ])
        if (own !== undefined) {
          if (own.codeIndex !== kept) {
            keepNumberingCode(deviceEvolu, {
              accountId: deviceAccountId,
              deviceId,
              codeIndex: own.codeIndex,
            })
          }
          return own.codeIndex
        }
        if (kept !== null) {
          const [history, holders] = await Promise.all([
            evolu.loadQuery(numberingCodeHistoryQuery(kept)),
            evolu.loadQuery(numberingCodeHoldersQuery(kept)),
          ])
          if (history.length === 0 && holders.length === 0) {
            await writeCode(run, deviceId, kept)
            return kept
          }
        }
        return await giveNextCode(run, deviceId, kept)
      })
    )

/** A PIN prompt can outlive the collision. A stale request changes nothing. */
export const takeNewNumberingCode =
  ({
    deviceId,
    expectedCode,
  }: {
    readonly deviceId: DeviceId
    readonly expectedCode: NumberingCodeIndex
  }): Task<NumberingCodeIndex | null, never, NumberingCodeDeps> =>
  async (run) =>
    ok(
      await underNumberingCodeLock(run, async () => {
        const { evolu } = run.deps
        const holders = await evolu.loadQuery(
          numberingCodeHoldersQuery(expectedCode)
        )
        if (
          !holders.some((row) => row.deviceId === deviceId) ||
          !holders.some(
            (row) => row.deviceId !== null && row.deviceId !== deviceId
          )
        )
          return null
        return giveNextCode(run, deviceId, await loadKeptCode(run, deviceId))
      })
    )
