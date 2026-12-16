import {
  err,
  type InferRow,
  type LockManagerDep,
  type MutationOptions,
  ok,
  sqliteFalse,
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
import { markSalesClosed } from "../payment/payment-actions.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import { markClaimsClosed } from "../reconciliation-claim/reconciliation-claim-actions.ts"
import { markRefundsClosed } from "../refund/refund-actions.ts"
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
  type PaymentDocumentFactsRow,
  paymentsDocumentFactsQuery,
  type RefundCorrectionFactsRow,
  refundsToCorrectAmongQuery,
} from "../tax-document/tax-document-queries.ts"
import {
  type AccountDocumentFacts,
  derivePaymentDocumentState,
  standingDocumentRows,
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
  closingFactQueries,
  closingSettingsQuery,
  closingsQuery,
  paymentMovementsOfPaymentQuery,
} from "./closing-queries.ts"
import type { BitcoinOwner, ClosingId } from "./closing-types.ts"
import {
  ClosingContentJson,
  ClosingEntryContentJson,
  type ClosingFacts,
  type ClosingPlan,
  closingContentOf,
  closingReadsOf,
  type DocumentHold,
  documentHolds,
  effectiveOpening,
  planClosing,
} from "./closing-utils.ts"

export type ClosingReadDeps = EvoluDep &
  DateDep &
  DeviceIdDep &
  DeviceAccountDep

export type ClosingDeps = ClosingReadDeps & EvoluOwnerDep & LockManagerDep

/** Marks closings verified on this device (closing/0009), in the app database's local-only table. */
const markClosingsVerified = (
  { evolu, evoluOwner }: EvoluDep & EvoluOwnerDep,
  closingIds: ReadonlyArray<ClosingId>,
  options?: MutationOptions
): void => {
  for (const id of closingIds) {
    evolu.upsert(
      "_closingVerified",
      { id, isDeleted: sqliteFalse },
      { ...options, owner: evoluOwner }
    )
  }
}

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
 * The payments whose sale waits for its document (closing/0004), or for
 * staff's answer whether it gets one (closing/0011).
 */
const documentHoldsOf = (
  payments: ReadonlyArray<PaymentDocumentFactsRow>,
  account: AccountDocumentFacts
): ReadonlyMap<PaymentId, DocumentHold> =>
  new Map(
    payments.flatMap((payment) => {
      const { type } = derivePaymentDocumentState(
        toPaymentDocumentFacts(payment, account)
      )
      const hold = documentHolds[type]
      return hold === null ? [] : [[payment.id, hold] as const]
    })
  )

const deviceStateOf = (
  row: InferRow<ReturnType<typeof closingDeviceStateQuery>> | undefined
): ClosingFacts["deviceState"] =>
  row === undefined ||
  row.lastClosingId === null ||
  row.year === null ||
  row.lastSerial === null
    ? null
    : {
        lastClosingId: row.lastClosingId,
        year: row.year,
        lastSerial: row.lastSerial,
      }

/**
 * Everything a press reads (closing/0001), in three steps each bounded by
 * what is not closed yet (closing/0009): the closings and what this device
 * verified; then the movements from the effective opening's cutoff (or the
 * start day's for the first press) that name no closing or an open one, and
 * the entries of the payments of closings not verified; then the documents'
 * and the refunds' facts of just those.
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
    const queries = closingFactQueries[readFor]
    const now = date.now()
    const [
      closings,
      orphanRows,
      verifiedRows,
      [deviceState],
      account,
      deviceNames,
      [eetSettings],
      [settings],
    ] = await Promise.all([
      evolu.loadQuery(queries.closings),
      evolu.loadQuery(queries.orphans),
      evolu.loadQuery(queries.verified),
      deviceEvolu.loadQuery(closingDeviceStateQuery(deviceAccountId, readFor)),
      run.ok(loadAccountDocumentFacts()),
      evolu.loadQuery(closingDeviceNamesQuery),
      evolu.loadQuery(eetSettingsQuery),
      evolu.loadQuery(closingSettingsQuery),
    ])
    const orphans = orphanRows.map(({ closingId }) => closingId)
    const verified = new Set<string>(verifiedRows.map(({ id }) => id))
    const reads = closingReadsOf({
      since:
        effectiveOpening(closings)?.cutoffAt ??
        startDayCutoff(startDay ?? defaultStartDay(now)) ??
        TimestampMs(now.getTime()),
      closings,
      orphans,
      verified,
    })
    const [payments, refunds, doubleTakeEntries] = await Promise.all([
      evolu.loadQuery(queries.payments(reads)),
      evolu.loadQuery(queries.refunds(reads)),
      evolu.loadQuery(queries.doubleTakes(reads.unverified)),
    ])
    const [undocumented, uncorrected] = await Promise.all([
      evolu.loadQuery(
        paymentsDocumentFactsQuery(
          payments.flatMap((payment) =>
            standingDocumentRows(payment.documents).length === 0
              ? [payment.id]
              : []
          )
        )
      ),
      evolu.loadQuery(
        refundsToCorrectAmongQuery(refunds.map((refund) => refund.id))
      ),
    ])
    return ok({
      now,
      deviceId,
      startDay,
      closings,
      orphans,
      verified,
      payments,
      refunds,
      doubleTakeEntries,
      documentHolds: documentHoldsOf(undocumented, account),
      ...refundCorrectionsOf(uncorrected),
      vatPayer: isVatPayer(account.legalEntity),
      taxRates: account.taxRates,
      deviceNames: new Map(deviceNames.map(({ id, name }) => [id, name])),
      tipOwner: eetSettings?.tipOwner ?? "business",
      bitcoinOwner: settings?.bitcoinOwner ?? "business",
      deviceState: deviceStateOf(deviceState),
    })
  }

/**
 * What a press made now would write: the screen shows it and the press
 * writes exactly it (closing/0001).
 *
 * When a closing became verifiable, the facts are read again past any
 * screen's cache, through queries of their own that neither a screen nor
 * the press loads, and the closings that still are are marked verified on
 * this device (closing/0009).
 */
export const previewClosing =
  ({
    startDay = null,
  }: {
    /** The first press's start day (`yyyy-MM-dd`); `null` reads as the 1st of this month. */
    readonly startDay?: string | null
  } = {}): Task<ClosingPlan, never, ClosingReadDeps & EvoluOwnerDep> =>
  async (run) => {
    const plan = planClosing(
      await run.ok(loadClosingFacts({ readFor: "screen", startDay }))
    )
    if (plan.verifiable.length > 0) {
      const { verifiable } = planClosing(
        await run.ok(loadClosingFacts({ readFor: "verify", startDay }))
      )
      // A batch that writes nothing never completes, so the preview would
      // hang when another preview marked them first or a closing synced in.
      if (verifiable.length > 0)
        await runMutationWithCompletion((options) => {
          markClosingsVerified(run.deps, verifiable, options)
        })
    }
    return ok(plan)
  }

/**
 * One payment's part of the preview, for its detail (closing/0008): the
 * plan over its own rows, which says whether the next press takes its sale
 * or what holds it back. Reads no other payment.
 */
export const previewPaymentClosing =
  (
    paymentId: PaymentId
  ): Task<
    Pick<ClosingPlan, "opening" | "entries" | "heldBack" | "afterCutoff">,
    never,
    ClosingReadDeps
  > =>
  async (run) => {
    const { evolu, deviceEvolu, deviceAccountId, deviceId, date } = run.deps
    const now = date.now()
    const [
      closings,
      [deviceState],
      account,
      payments,
      undocumented,
      deviceNames,
    ] = await Promise.all([
      evolu.loadQuery(closingsQuery),
      deviceEvolu.loadQuery(closingDeviceStateQuery(deviceAccountId, "screen")),
      run.ok(loadAccountDocumentFacts()),
      evolu.loadQuery(paymentMovementsOfPaymentQuery(paymentId)),
      evolu.loadQuery(paymentsDocumentFactsQuery([paymentId])),
      evolu.loadQuery(closingDeviceNamesQuery),
    ])
    return ok(
      planClosing({
        now,
        deviceId,
        startDay: null,
        closings,
        orphans: [],
        verified: new Set(),
        payments,
        refunds: [],
        doubleTakeEntries: [],
        documentHolds: documentHoldsOf(undocumented, account),
        correctionWaits: new Set(),
        correctsNothing: new Set(),
        vatPayer: isVatPayer(account.legalEntity),
        taxRates: account.taxRates,
        deviceNames: new Map(deviceNames.map(({ id, name }) => [id, name])),
        tipOwner: "business",
        bitcoinOwner: "business",
        deviceState: deviceStateOf(deviceState),
      })
    )
  }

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
  // What the closing took names it, in the same batch (closing/0009). The
  // batch is one transaction here, but not on another device: Evolu sends
  // a protocol message only the CRDT messages that fit its size limit and
  // the rest in later sync rounds (`createProtocolMessageFromCrdtMessages`
  // in @evolu/common's src/local-first/Protocol.ts), applying each message
  // in its own transaction (`writeMessages` in Db.ts). So a device can hold
  // a hint before its closing or its entries, which is why a hint naming
  // a closing missing or not whole leaves its movement a candidate.
  const owned = { ...options, owner: evoluOwner }
  markSalesClosed(
    evolu,
    plan.closingId,
    plan.entries.flatMap((entry) =>
      entry.kind === "sale" ? [entry.paymentId] : []
    ),
    owned
  )
  markRefundsClosed(
    evolu,
    plan.closingId,
    plan.entries.flatMap((entry) =>
      entry.kind === "refund" && entry.refundId !== null ? [entry.refundId] : []
    ),
    owned
  )
  markClaimsClosed(
    evolu,
    plan.closingId,
    plan.entries.flatMap((entry) => entry.claimIds),
    owned
  )
  for (const hint of plan.lateHints) {
    switch (hint.table) {
      case "payment":
        markSalesClosed(evolu, hint.closingId, [hint.id], owned)
        break
      case "refund":
        markRefundsClosed(evolu, hint.closingId, [hint.id], owned)
        break
      case "reconciliationClaim":
        markClaimsClosed(evolu, hint.closingId, [hint.id], owned)
        break
    }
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
          markClosingsVerified(run.deps, plan.verifiable, options)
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
