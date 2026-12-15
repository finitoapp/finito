import {
  type LockManagerDep,
  type MutationOptions,
  ok,
  type Run,
  type Task,
} from "@evolu/common"

import type { EvoluOwnerDep } from "../../deps.ts"
import {
  keepLastPaymentSerial,
  lastPaymentSerialQuery,
} from "../../evolu/device-payment-serial.ts"
import type { DeviceId } from "../device/device-types.ts"
import {
  loadOrTakeNumberingCode,
  type NumberingCodeDeps,
} from "../numbering-code/numbering-code-actions.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import { nextSerial } from "../shared/numbering.ts"
import type { DateString } from "../shared/schema.ts"
import type { PaymentNumberRow } from "./payment-number.ts"
import { largestPaymentSerialQuery } from "./payment-number-queries.ts"

/**
 * Marks a run whose payments all number in the code-less series, whatever
 * device they record (payment/0039): the CLI's. Its own replica and its
 * in-process lock coordinate with no real device, so numbering under a
 * device's code there could give that device's number twice the same day,
 * or give the device a code while it takes another offline.
 */
export interface CodelessPaymentNumberingDep {
  readonly codelessPaymentNumbering: true
}

export const codelessPaymentNumbering: CodelessPaymentNumberingDep = {
  codelessPaymentNumbering: true,
}

/**
 * A run numbers payments under the code of the device each records
 * (`NumberingCodeDeps`), or, marked so, under no code at all.
 */
export type PaymentNumberDeps =
  | NumberingCodeDeps
  | (EvoluDep & EvoluOwnerDep & LockManagerDep & CodelessPaymentNumberingDep)

const numbersUnderDeviceCodes = (
  run: Run<PaymentNumberDeps>
): run is Run<NumberingCodeDeps> => !("codelessPaymentNumbering" in run.deps)

/** Reserves a serial locally before the synced row is written; a failed write leaves a gap. */
const loadNextPaymentNumber = async (
  run: Run<PaymentNumberDeps>,
  {
    id,
    date,
    deviceId,
  }: {
    readonly id: PaymentId
    readonly date: DateString
    readonly deviceId: DeviceId | null
  }
): Promise<PaymentNumberRow> => {
  if (deviceId === null || !numbersUnderDeviceCodes(run)) {
    const [largest] = await run.deps.evolu.loadQuery(
      largestPaymentSerialQuery(null, date)
    )
    return {
      id,
      date,
      codeIndex: null,
      serialNumber: nextSerial(largest?.largestSerialNumber ?? null, null),
    }
  }

  const { deviceAccountId, deviceEvolu, evolu } = run.deps
  const codeIndex = await run.ok(loadOrTakeNumberingCode({ deviceId }))
  const [[largest], [kept]] = await Promise.all([
    evolu.loadQuery(largestPaymentSerialQuery(codeIndex, date)),
    deviceEvolu.loadQuery(
      lastPaymentSerialQuery(deviceAccountId, codeIndex, date)
    ),
  ])
  const serialNumber = nextSerial(
    largest?.largestSerialNumber ?? null,
    kept?.lastSerial ?? null
  )
  keepLastPaymentSerial(deviceEvolu, {
    accountId: deviceAccountId,
    codeIndex,
    date,
    lastSerial: serialNumber,
  })
  return { id, date, codeIndex, serialNumber }
}

/**
 * Takes the next payment number and hands it to `write`, all under one lock
 * per account, so two tabs never take one serial (payment/0039). `write`
 * must complete the write inside it, since the next holder reads the serial
 * back; it gets the number to fold into its own batch with
 * `upsertPaymentNumberRows`, as `createPayment` does. Codeless payments
 * number from the synced rows alone.
 */
export const withNextPaymentNumber =
  <T>(
    input: {
      readonly id: PaymentId
      readonly date: DateString
      readonly deviceId: DeviceId | null
    },
    write: (paymentNumber: PaymentNumberRow) => Promise<T>
  ): Task<T, never, PaymentNumberDeps> =>
  async (run) =>
    ok(
      await run.deps.lockManager.request(
        `payky-payment-number-${run.deps.evoluOwner.id}`,
        async () => write(await loadNextPaymentNumber(run, input))
      )
    )

/**
 * Upserts `paymentNumber` for an already-computed payment number. Takes the
 * caller's own `MutationOptions` so the write can join an existing mutation
 * batch instead of always opening a new one.
 */
export const upsertPaymentNumberRows = (
  evolu: EvoluDep["evolu"],
  paymentNumber: PaymentNumberRow,
  options: MutationOptions
): void => {
  evolu.upsert("paymentNumber", paymentNumber, options)
}
