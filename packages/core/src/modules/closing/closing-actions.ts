import {
  err,
  type LockManagerDep,
  type MutationOptions,
  ok,
  type Task,
} from "@evolu/common"
import { z } from "zod"

import type { DateDep, DeviceIdDep, EvoluOwnerDep } from "../../deps.ts"
import { defineError } from "../../error.ts"
import {
  closingDeviceStateQuery,
  keepClosingDeviceState,
} from "../../evolu/device-closing.ts"
import { eetSettingsQuery } from "../eet/eet-queries.ts"
import { isVatPayer } from "../legal-entity/legal-entity-utils.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import type { RefundId } from "../refund/refund-types.ts"
import type { DeviceAccountDep, EvoluDep } from "../shared/evolu-deps.ts"
import {
  removeUndefinedValues,
  runMutationWithCompletion,
} from "../shared/evolu-utils.ts"
import { NonEmptyString255, TimestampMs } from "../shared/schema.ts"
import { loadAccountDocumentFacts } from "../tax-document/tax-document-actions.ts"
import { pragueDay } from "../tax-document/tax-document-content-utils.ts"
import {
  deriveRefundCorrectionState,
  refundCorrectsNothing,
  toRefundCorrectionFacts,
} from "../tax-document/tax-document-correction-utils.ts"
import {
  type RefundCorrectionFactsRow,
  refundsToCorrectQuery,
  undocumentedPaymentsFactsQuery,
} from "../tax-document/tax-document-queries.ts"
import {
  derivePaymentDocumentState,
  toPaymentDocumentFacts,
} from "../tax-document/tax-document-utils.ts"
import {
  closingSettingsId,
  createClosingEntryId,
  defaultStartDay,
  startDayCutoff,
} from "./closing-number-utils.ts"
import {
  type ClosingReadFor,
  closingDeviceNamesQuery,
  closingSettingsQuery,
  closingsForPressQuery,
  closingsQuery,
  doubleTakeEntriesForPressQuery,
  doubleTakeEntriesQuery,
  paymentMovementsForPressQuery,
  paymentMovementsQuery,
  refundMovementsForPressQuery,
  refundMovementsQuery,
} from "./closing-queries.ts"
import type { BitcoinOwner, ClosingId } from "./closing-types.ts"
import {
  ClosingContentJson,
  ClosingEntryContentJson,
  type ClosingFacts,
  type ClosingPlan,
  closingContentOf,
  effectiveOpening,
  planClosing,
} from "./closing-utils.ts"

export type ClosingReadDeps = EvoluDep &
  DateDep &
  DeviceIdDep &
  DeviceAccountDep

export type ClosingDeps = ClosingReadDeps & EvoluOwnerDep & LockManagerDep

const queriesFor = {
  screen: {
    closings: closingsQuery,
    payments: paymentMovementsQuery,
    refunds: refundMovementsQuery,
    doubleTakes: doubleTakeEntriesQuery,
  },
  press: {
    closings: closingsForPressQuery,
    payments: paymentMovementsForPressQuery,
    refunds: refundMovementsForPressQuery,
    doubleTakes: doubleTakeEntriesForPressQuery,
  },
} satisfies Record<ClosingReadFor, unknown>

/**
 * Which uncorrected refunds wait for their corrective document, and which
 * returned only money above the goods, so one would correct nothing
 * (closing/0002, closing/0007).
 */
export const refundCorrectionsOf = (
  refunds: ReadonlyArray<RefundCorrectionFactsRow>
): Pick<ClosingFacts, "correctionWaits" | "correctsNothing"> => {
  const facts = refunds.map(toRefundCorrectionFacts)
  return {
    correctionWaits: new Set<RefundId>(
      facts.flatMap((refund) =>
        deriveRefundCorrectionState(refund).type === "due"
          ? [refund.refund.id]
          : []
      )
    ),
    correctsNothing: new Set<RefundId>(
      facts.flatMap((refund) =>
        refundCorrectsNothing(refund) ? [refund.refund.id] : []
      )
    ),
  }
}

/**
 * Everything a press reads (closing/0001). The movements are read from the
 * effective opening's cutoff, or from the start day's for the first press.
 *
 * ponytail: which sales wait for their document comes from the documents'
 * own queries, which a screen may keep loaded and Evolu may answer from
 * its cache (tax-document/0004); a stale answer holds a sale back one press
 * too long or lets it in without its document, whose VAT then comes from
 * its lines. Give those queries a press variant if that ever shows.
 */
const loadClosingFacts =
  ({
    readFor,
    startDay,
  }: {
    readonly readFor: ClosingReadFor
    readonly startDay: string | null
  }): Task<ClosingFacts, never, ClosingReadDeps> =>
  async (run) => {
    const { evolu, deviceEvolu, deviceAccountId, deviceId, date } = run.deps
    const queries = queriesFor[readFor]
    const now = date.now()
    const [
      closings,
      [deviceState],
      account,
      undocumented,
      uncorrected,
      deviceNames,
      [eetSettings],
      [settings],
    ] = await Promise.all([
      evolu.loadQuery(queries.closings),
      deviceEvolu.loadQuery(closingDeviceStateQuery(deviceAccountId, readFor)),
      run.ok(loadAccountDocumentFacts()),
      evolu.loadQuery(undocumentedPaymentsFactsQuery),
      evolu.loadQuery(refundsToCorrectQuery),
      evolu.loadQuery(closingDeviceNamesQuery),
      evolu.loadQuery(eetSettingsQuery),
      evolu.loadQuery(closingSettingsQuery),
    ])
    const since =
      effectiveOpening(closings)?.cutoffAt ??
      startDayCutoff(startDay ?? defaultStartDay(now)) ??
      TimestampMs(now.getTime())
    const [payments, refunds, doubleTakeEntries] = await Promise.all([
      evolu.loadQuery(queries.payments(since)),
      evolu.loadQuery(queries.refunds(since)),
      evolu.loadQuery(queries.doubleTakes),
    ])
    return ok({
      now,
      deviceId,
      startDay,
      closings,
      payments,
      refunds,
      doubleTakeEntries,
      documentWaits: new Set<PaymentId>(
        undocumented.flatMap((payment) => {
          const { type } = derivePaymentDocumentState(
            toPaymentDocumentFacts(payment, account)
          )
          return type === "waits" || type === "due" ? [payment.id] : []
        })
      ),
      ...refundCorrectionsOf(uncorrected),
      vatPayer: isVatPayer(account.legalEntity),
      taxRates: account.taxRates,
      deviceNames: new Map(deviceNames.map(({ id, name }) => [id, name])),
      tipOwner: eetSettings?.tipOwner ?? "business",
      bitcoinOwner: settings?.bitcoinOwner ?? "business",
      deviceState:
        deviceState === undefined ||
        deviceState.lastClosingId === null ||
        deviceState.year === null ||
        deviceState.lastSerial === null
          ? null
          : {
              lastClosingId: deviceState.lastClosingId,
              year: deviceState.year,
              lastSerial: deviceState.lastSerial,
            },
    })
  }

/**
 * What a press made now would write: the screen shows it and the press
 * writes exactly it (closing/0001).
 */
export const previewClosing =
  ({
    startDay = null,
  }: {
    /** The first press's start day (`yyyy-MM-dd`); `null` reads as the 1st of this month. */
    readonly startDay?: string | null
  } = {}): Task<ClosingPlan, never, ClosingReadDeps> =>
  async (run) =>
    ok(
      planClosing(
        await run.ok(loadClosingFacts({ readFor: "screen", startDay }))
      )
    )

const createInvalidStartDayError = defineError("InvalidStartDay")<{
  readonly startDay: string
}>()
export type InvalidStartDayError = ReturnType<typeof createInvalidStartDayError>

const createLastClosingNotSyncedError = defineError("LastClosingNotSynced")<{
  /**
   * The closing the press waits for (`ClosingPlan.syncing`): this device's
   * last, missing here or not whole, or the latest closing, not whole.
   */
  readonly closingId: string
}>()
export type LastClosingNotSyncedError = ReturnType<
  typeof createLastClosingNotSyncedError
>

const createClosingDeviceIsAnotherError = defineError(
  "ClosingDeviceIsAnother"
)<{ readonly closingDeviceId: string }>()
export type ClosingDeviceIsAnotherError = ReturnType<
  typeof createClosingDeviceIsAnotherError
>

const createClosingIdTakenError = defineError("ClosingIdTaken")<{
  readonly closingId: string
}>()
/** A row of the closing's id is here without its number: still syncing. */
export type ClosingIdTakenError = ReturnType<typeof createClosingIdTakenError>

export type CloseNowError =
  | InvalidStartDayError
  | LastClosingNotSyncedError
  | ClosingDeviceIsAnotherError
  | ClosingIdTakenError

const upsertClosing = (
  { evolu, evoluOwner, deviceId }: ClosingDeps,
  plan: ClosingPlan,
  { ownerDepositConfirmed }: { readonly ownerDepositConfirmed: boolean },
  options: MutationOptions
): void => {
  if (plan.opening?.isNew === true) {
    evolu.upsert(
      "closing",
      {
        id: plan.opening.id,
        kind: "opening",
        deviceId,
        cutoffAt: plan.opening.cutoffAt,
      },
      { ...options, owner: evoluOwner }
    )
  }
  evolu.upsert(
    "closing",
    {
      id: plan.closingId,
      kind: "closing",
      deviceId,
      year: plan.year,
      serial: plan.serial,
      cutoffAt: plan.cutoffAt,
      previousClosingId: plan.previous?.id ?? plan.opening?.id ?? null,
      contentJson: z.encode(
        ClosingContentJson,
        closingContentOf(plan, { ownerDepositConfirmed })
      ),
    },
    { ...options, owner: evoluOwner }
  )
  for (const entry of plan.entries) {
    evolu.upsert(
      "closingEntry",
      removeUndefinedValues({
        id: createClosingEntryId(plan.closingId, entry.movementKey),
        closingId: plan.closingId,
        movementKey: NonEmptyString255(entry.movementKey),
        kind: entry.kind,
        paymentId: entry.paymentId,
        refundId: entry.refundId ?? undefined,
        reconciliationClaimId: entry.reconciliationClaimId ?? undefined,
        correctsClosingId: entry.correctsClosingId ?? undefined,
        contentJson: z.encode(ClosingEntryContentJson, entry.content),
      }),
      { ...options, owner: evoluOwner }
    )
  }
}

/**
 * The press (closing/0001): closes every movement before now that no
 * closing holds and nothing holds back, on the closing device, in one
 * batch with the opening on the first press, and books a correction for
 * every movement two closings took (closing/0002).
 *
 * It waits while the last closing has not synced whole and refuses on a
 * device that is not the closing device; the owner's `override` presses
 * through both (closing/0001, closing/0005). The device keeps the serial
 * before the closing is written, so a crash between skips a serial and
 * never gives it twice (tax-document/0004).
 */
export const closeNow =
  ({
    startDay = null,
    override = false,
    ownerDepositConfirmed = false,
  }: {
    /** The first press's start day (`yyyy-MM-dd`, not after today); `null` reads as the 1st of this month. */
    readonly startDay?: string | null
    /** Close although the last closing has not synced whole, or another device is the closing device; the owner's. */
    readonly override?: boolean
    readonly ownerDepositConfirmed?: boolean
  } = {}): Task<ClosingId, CloseNowError, ClosingDeps> =>
  async (run) => {
    const { lockManager, deviceAccountId, deviceEvolu } = run.deps
    return await lockManager.request(
      `payky-closing-${deviceAccountId}`,
      async () => {
        const facts = await run.ok(
          loadClosingFacts({ readFor: "press", startDay })
        )
        const plan = planClosing(facts)
        if (
          plan.opening === null ||
          (plan.opening.isNew &&
            plan.opening.startDay > pragueDay(new Date(plan.cutoffAt)))
        ) {
          return err(
            createInvalidStartDayError({
              startDay: startDay ?? plan.opening?.startDay ?? "",
            })
          )
        }
        if (plan.syncing !== null && !override) {
          return err(
            createLastClosingNotSyncedError({ closingId: plan.syncing })
          )
        }
        if (plan.needsTakeover && !override && plan.closingDeviceId !== null) {
          return err(
            createClosingDeviceIsAnotherError({
              closingDeviceId: plan.closingDeviceId,
            })
          )
        }
        if (facts.closings.some((closing) => closing.id === plan.closingId)) {
          return err(createClosingIdTakenError({ closingId: plan.closingId }))
        }
        await runMutationWithCompletion((options) => {
          keepClosingDeviceState(
            deviceEvolu,
            {
              accountId: deviceAccountId,
              lastClosingId: plan.closingId,
              year: plan.year,
              lastSerial: plan.serial,
            },
            options
          )
        })
        await runMutationWithCompletion((options) => {
          upsertClosing(run.deps, plan, { ownerDepositConfirmed }, options)
        })
        return ok(plan.closingId)
      }
    )
  }

/** Whose the bitcoin received from the next closing on is (closing/0006). */
export const setClosingBitcoinOwner =
  (owner: BitcoinOwner): Task<void, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const { evolu, evoluOwner } = run.deps
    await runMutationWithCompletion((options) => {
      evolu.upsert(
        "closingSettings",
        { id: closingSettingsId, bitcoinOwner: owner },
        { ...options, owner: evoluOwner }
      )
    })
    return ok()
  }
