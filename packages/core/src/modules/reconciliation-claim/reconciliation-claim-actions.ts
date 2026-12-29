import { type MutationOptions, ok, sqliteTrue, type Task } from "@evolu/common"

import type { DateDep, EvoluOwnerDep } from "../../deps.ts"
import type { AccountId } from "../account/account-types.ts"
import type { CreateAccountTransactionInput } from "../account-transaction/account-transaction-actions.ts"
import { accountTransactionAmountByIdQuery } from "../account-transaction/account-transaction-queries.ts"
import type {
  AccountTransactionId,
  AccountTransactionKind,
  CashCorrectableKind,
} from "../account-transaction/account-transaction-types.ts"
import { upsertBillClosedAt } from "../bill/bill-actions.ts"
import {
  loadBillClosedAtIfCovered,
  loadIsBillUnderpaidWithout,
} from "../bill/bill-guards.ts"
import type { BillId } from "../bill/bill-types.ts"
import type { DeviceId } from "../device/device-types.ts"
import {
  paymentBillCoverageByIdQuery,
  paymentReconciliationsQuery,
} from "../payment/payment-queries.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import {
  removeUndefinedValues,
  runMutationWithCompletion,
} from "../shared/evolu-utils.ts"
import {
  type Currency,
  type Integer,
  NonNegativeInteger,
  type TimestampMs,
  TimestampMsSchema,
} from "../shared/schema.ts"
import type { TaxDocumentId } from "../tax-document/tax-document-types.ts"
import {
  activeReconciliationClaimByAccountTransactionIdQuery,
  cashRegisterReconciliationCandidateByAccountTransactionIdQuery,
  cashuReconciliationCandidateByAccountTransactionIdQuery,
  cashuReconciliationCandidateByValuesQuery,
  ibanReconciliationCandidateByAccountTransactionIdQuery,
  ibanReconciliationCandidateByValuesQuery,
  sparkReconciliationCandidateByAccountTransactionIdQuery,
  sparkReconciliationCandidateByValuesQuery,
} from "./reconciliation-claim-queries.ts"
import type {
  ReconciliationClaimId,
  ReconciliationClaimWrite,
} from "./reconciliation-claim-types.ts"
import {
  confirmedTransferOf,
  createAutomaticReconciliationClaim,
  deriveManualReconciliationClaimId,
  repeatedTransferOf,
  type TransferClaim,
} from "./reconciliation-claim-utils.ts"

/**
 * Given a payment about to gain a claim, checks whether its bill's
 * `closedAt` cache should be refreshed in the same mutation batch as the
 * claim write — see `loadBillClosedAtIfCovered`. Reads the payment directly
 * through `payment-queries.ts` (not `payment-actions.ts`) to avoid a
 * circular dependency, since `payment-actions.ts` composes this module's
 * `claimManualReconciliation`.
 *
 * Exported so a caller that must write the claim in the same mutation batch
 * as something else (the account transaction it claims, in
 * `markPaymentPaid`) can run this read first and pass the result to
 * {@link upsertReconciliationClaimRows} directly, instead of always opening
 * a separate batch through {@link writeClaimAndCloseBillIfCovered}.
 */
export const loadBillClosedAtForPayment =
  (
    paymentId: PaymentId,
    /**
     * The transaction the claim points at, by value: what it is worth and
     * in which currency. Passed rather than read back because
     * `markPaymentPaid` and the sync jobs call this *before* writing it —
     * the row is not in the database yet.
     */
    claimedTransaction: {
      readonly id: AccountTransactionId
      readonly kind: AccountTransactionKind
      readonly amount: number
      readonly currency: Currency
    },
    /**
     * The payment's amount and tip as the caller's batch rewrites them along
     * with the claim (`markPaymentPaid`'s `chargedTipAmount`, payment/0018),
     * so the bill is judged on the payment as it will be, not as it was.
     */
    revision?: {
      readonly amount: NonNegativeInteger
      readonly tipAmount: NonNegativeInteger
    }
  ): Task<
    { readonly billId: BillId; readonly closedAt: TimestampMs } | null,
    never,
    EvoluDep & DateDep
  > =>
  async (run) => {
    const [paymentRow] = await run.deps.evolu.loadQuery(
      paymentBillCoverageByIdQuery(paymentId)
    )
    if (paymentRow === undefined) return ok(null)

    return ok(
      await run.ok(
        loadBillClosedAtIfCovered(
          { ...paymentRow, ...revision },
          claimedTransaction
        )
      )
    )
  }

/**
 * Finds the automatic claim a newly discovered FIO or Spark transaction
 * should receive before the transaction exists in Evolu, so the caller can
 * write both rows in one mutation batch.
 */
export const loadAutomaticReconciliationClaimForNewAccountTransaction =
  (
    accountTransaction: CreateAccountTransactionInput,
    accountTransactionId: AccountTransactionId
  ): Task<ReconciliationClaimWrite | null, never, EvoluDep & DateDep> =>
  async (run) => {
    const { iban, spark, cashu } = accountTransaction
    let paymentId: PaymentId | undefined

    if (cashu) {
      if (
        accountTransaction.amount < 0 ||
        accountTransaction.currency !== "BTC"
      )
        return ok(null)
      const candidates = await run.deps.evolu.loadQuery(
        cashuReconciliationCandidateByValuesQuery({
          accountId: accountTransaction.accountId,
          cashuOperationId: cashu.cashuOperationId,
          quoteId: cashu.quoteId ?? null,
          mintUrl: cashu.mintUrl,
        })
      )
      paymentId = candidates[0]?.paymentId
    } else if (
      iban?.variableSymbol !== null &&
      iban?.variableSymbol !== undefined
    ) {
      if (
        accountTransaction.amount < 0 ||
        accountTransaction.currency === "BTC"
      )
        return ok(null)
      const candidates = await run.deps.evolu.loadQuery(
        ibanReconciliationCandidateByValuesQuery({
          accountId: accountTransaction.accountId,
          amount: NonNegativeInteger(accountTransaction.amount),
          currency: accountTransaction.currency,
          variableSymbol: iban.variableSymbol,
          specificSymbol: iban.specificSymbol ?? null,
        })
      )
      paymentId = candidates[0]?.paymentId
    } else if (spark) {
      if (
        accountTransaction.amount < 0 ||
        accountTransaction.currency !== "BTC"
      )
        return ok(null)
      const candidates = await run.deps.evolu.loadQuery(
        sparkReconciliationCandidateByValuesQuery({
          accountId: accountTransaction.accountId,
          amount: NonNegativeInteger(accountTransaction.amount),
          lnInvoice: spark.lightning?.lnInvoice ?? null,
          sparkInvoice: spark.sparkInvoice?.sparkInvoice ?? null,
        })
      )
      paymentId = candidates[0]?.paymentId
    }

    return ok(
      paymentId === undefined
        ? null
        : createAutomaticReconciliationClaim(
            paymentId,
            accountTransactionId,
            run.deps.date.now()
          )
    )
  }

/**
 * Upserts a reconciliation claim and, if `billClosing` says it now fully
 * covers the claimed payment's bill, that bill's `closedAt` cache — both in
 * one call to the caller's own `MutationOptions`, so they land in whichever
 * mutation batch the caller is building. Pass the result of
 * {@link loadBillClosedAtForPayment} as `billClosing`.
 */
export const upsertReconciliationClaimRows = (
  evolu: EvoluDep["evolu"],
  claim: ReconciliationClaimWrite,
  billClosing: {
    readonly billId: BillId
    readonly closedAt: TimestampMs
  } | null,
  options: MutationOptions
): void => {
  evolu.upsert("reconciliationClaim", removeUndefinedValues(claim), options)

  if (billClosing !== null) {
    upsertBillClosedAt(evolu, billClosing.billId, billClosing.closedAt, options)
  }
}

/** A new claim with what it changes besides itself. */
export interface ClaimSettlement {
  readonly claim: ReconciliationClaimWrite
  /** Staff's confirmation of the same transfer, which the claim replaces. */
  readonly confirmed: TransferClaim | undefined
  readonly billClosing: {
    readonly billId: BillId
    readonly closedAt: TimestampMs
  } | null
}

/**
 * What a payment's new claim of `transaction` changes besides itself: it
 * replaces the confirmation by hand of a transfer the bank now lists
 * (payment/0047), whose money is counted already, or it may close the bill.
 */
export const loadClaimSettlement =
  (
    claim: ReconciliationClaimWrite,
    transaction: {
      readonly accountId: AccountId
      readonly kind: AccountTransactionKind
      readonly amount: Integer
      readonly currency: Currency
    }
  ): Task<ClaimSettlement, never, EvoluDep & DateDep> =>
  async (run) => {
    const confirmed = confirmedTransferOf(
      await run.deps.evolu.loadQuery(
        paymentReconciliationsQuery(claim.paymentId)
      ),
      {
        accountTransactionId: claim.accountTransactionId,
        accountId: transaction.accountId,
        transactionAmount: transaction.amount,
        transactionCurrency: transaction.currency,
      }
    )
    const billClosing =
      confirmed === undefined
        ? await run.ok(
            loadBillClosedAtForPayment(claim.paymentId, {
              ...transaction,
              id: claim.accountTransactionId,
            })
          )
        : null
    return ok({ claim, confirmed, billClosing })
  }

/** Writes what {@link loadClaimSettlement} found, in the caller's batch. */
export const upsertClaimSettlement = (
  evolu: EvoluDep["evolu"],
  { claim, confirmed, billClosing }: ClaimSettlement,
  options: MutationOptions
): void => {
  upsertReconciliationClaimRows(evolu, claim, billClosing, options)
  if (confirmed !== undefined) {
    replaceConfirmedTransfer(evolu, confirmed, claim, options)
  }
}

/**
 * Puts the bank's claim in the place of staff's confirmation of the same
 * transfer (payment/0047), in the caller's batch. The bank's claim takes
 * over when and on which device the payment was confirmed, so its sale stays
 * where it was; of two moments the earlier one. Nothing but the claim is
 * deleted, and always staff's, so devices that do it at once agree.
 */
const replaceConfirmedTransfer = (
  evolu: EvoluDep["evolu"],
  confirmed: TransferClaim,
  listed: Pick<
    ReconciliationClaimWrite,
    "id" | "accountTransactionId" | "claimedAt"
  >,
  options: MutationOptions
): void => {
  evolu.update(
    "reconciliationClaim",
    {
      id: confirmed.id,
      isDeleted: sqliteTrue,
      replacedByAccountTransactionId: listed.accountTransactionId,
    },
    options
  )
  evolu.update(
    "reconciliationClaim",
    {
      id: listed.id,
      claimedAt: TimestampMsSchema.decode(
        Math.min(confirmed.claimedAt, listed.claimedAt)
      ),
      deviceId: confirmed.deviceId,
    },
    options
  )
}

/**
 * Staff saying that a payment recorded as paid by two transfers was paid by
 * one, which they confirmed by hand and the bank listed (payment/0047). For
 * payments from before the sync did it itself, and for a confirmation and a
 * bank's claim that two devices made without seeing each other. Reopens the
 * bill the money counted twice closed. Does nothing once there is no such
 * pair.
 */
export const mergeRepeatedTransfer =
  (paymentId: PaymentId): Task<void, never, EvoluDep & EvoluOwnerDep> =>
  async (run) => {
    const { evolu, evoluOwner } = run.deps
    const [claims, [payment]] = await Promise.all([
      evolu.loadQuery(paymentReconciliationsQuery(paymentId)),
      evolu.loadQuery(paymentBillCoverageByIdQuery(paymentId)),
    ])
    const repeated = repeatedTransferOf(claims)
    if (repeated === null) return ok()
    const { confirmed, listed } = repeated

    const billId = payment?.billId ?? null
    const reopensBill =
      billId !== null &&
      (await run.ok(
        loadIsBillUnderpaidWithout(billId, confirmed.accountTransactionId)
      ))
    await runMutationWithCompletion((completion) => {
      const options = { ...completion, owner: evoluOwner }
      replaceConfirmedTransfer(evolu, confirmed, listed, options)
      if (reopensBill) upsertBillClosedAt(evolu, billId, null, options)
    })
    return ok()
  }

/**
 * Writes a reconciliation claim and, if it now fully covers the claimed
 * payment's bill, refreshes that bill's `closedAt` cache in the same
 * mutation batch — shared by `claimManualReconciliation` and
 * `reconcileAccountTransaction` so this isn't duplicated (and possibly
 * forgotten) at each call site.
 *
 * Unlike the old status-closing write this replaced, there is no
 * "recheck right after commit" step: `closedAt` is only ever a best-effort
 * cache (see `bill.ts`'s doc comment) — nothing that decides
 * money-correctness reads it, so under CRDT/multi-device concurrency it can
 * lag a split bill's true coverage for a while without being a correctness
 * problem, only a cosmetic one in `openBillsQuery`'s list. See
 * docs/bill-payment-states.md.
 */
const writeClaimAndCloseBillIfCovered =
  (
    claim: ReconciliationClaimWrite
  ): Task<void, never, EvoluDep & EvoluOwnerDep & DateDep> =>
  async (run) => {
    const { evoluOwner } = run.deps
    // Unlike the sync jobs and `markPaymentPaid`, this path claims a
    // transaction that already exists, so its amount has to be read back
    // before coverage can be told what the claim is worth.
    const [claimedTransaction] = await run.deps.evolu.loadQuery(
      accountTransactionAmountByIdQuery(claim.accountTransactionId)
    )
    const settlement: ClaimSettlement =
      claimedTransaction === undefined
        ? { claim, confirmed: undefined, billClosing: null }
        : await run.ok(loadClaimSettlement(claim, claimedTransaction))

    await runMutationWithCompletion((completion) =>
      upsertClaimSettlement(run.deps.evolu, settlement, {
        ...completion,
        owner: evoluOwner,
      })
    )

    return ok(undefined)
  }

export const claimManualReconciliation =
  ({
    paymentId,
    accountTransactionId,
    deviceId,
  }: {
    readonly paymentId: PaymentId
    readonly accountTransactionId: AccountTransactionId
    readonly deviceId: DeviceId | null
  }): Task<PaymentId, never, EvoluDep & EvoluOwnerDep & DateDep> =>
  async (run) => {
    const id = deriveManualReconciliationClaimId(
      paymentId,
      accountTransactionId
    )

    await run.ok(
      writeClaimAndCloseBillIfCovered({
        id,
        deviceId,
        paymentId,
        accountTransactionId,
        source: "manual",
        claimedAt: TimestampMsSchema.decode(run.deps.date.now().getTime()),
      })
    )

    return ok(paymentId)
  }

export const reconcileAccountTransaction =
  (
    accountTransactionId: AccountTransactionId
  ): Task<PaymentId | null, never, EvoluDep & EvoluOwnerDep & DateDep> =>
  async (run) => {
    const existingClaims = await run.deps.evolu.loadQuery(
      activeReconciliationClaimByAccountTransactionIdQuery(accountTransactionId)
    )
    const existingClaim = existingClaims[0]
    if (
      existingClaim?.paymentId !== null &&
      existingClaim?.paymentId !== undefined
    )
      return ok(existingClaim.paymentId)

    // Asked together rather than in sequence. Each candidate query filters on
    // `accountTransaction.kind`, which is a single non-nullable enum, so at
    // most one of the four can ever return a row: the kind decides, and the
    // `??` order below is only a total function over that, not a tie-break
    // (pinned by "picks the candidate matching the transaction's kind"). The
    // short-circuit it replaces therefore skipped nothing the kind filter
    // would not have — it only cost round trips, one per incoming transaction
    // on the sync jobs' hot path.
    const [
      ibanCandidates,
      sparkCandidates,
      cashRegisterCandidates,
      cashuCandidates,
    ] = await Promise.all(
      run.deps.evolu.loadQueries([
        ibanReconciliationCandidateByAccountTransactionIdQuery(
          accountTransactionId
        ),
        sparkReconciliationCandidateByAccountTransactionIdQuery(
          accountTransactionId
        ),
        cashRegisterReconciliationCandidateByAccountTransactionIdQuery(
          accountTransactionId
        ),
        cashuReconciliationCandidateByAccountTransactionIdQuery(
          accountTransactionId
        ),
      ])
    )
    const candidate =
      ibanCandidates[0] ??
      sparkCandidates[0] ??
      cashRegisterCandidates[0] ??
      cashuCandidates[0]
    if (!candidate) return ok(null)

    await run.ok(
      writeClaimAndCloseBillIfCovered({
        ...createAutomaticReconciliationClaim(
          candidate.paymentId,
          accountTransactionId,
          run.deps.date.now()
        ),
      })
    )

    return ok(candidate.paymentId)
  }

/**
 * Names a standing document of the claimed payment (tax-document/0024), in
 * the batch that issues it or finds it. Only the issuing calls it.
 */
export const markClaimsDocumented = (
  evolu: EvoluDep["evolu"],
  taxDocumentId: TaxDocumentId,
  claimIds: ReadonlyArray<ReconciliationClaimId>,
  options: MutationOptions
): void => {
  for (const id of claimIds) {
    evolu.update("reconciliationClaim", { id, taxDocumentId }, options)
  }
}

/**
 * Records that staff corrected the claimed money to cash (payment/0044), in
 * the batch that moves it. Only the correction calls it.
 */
export const markClaimCorrectedToCash = (
  evolu: EvoluDep["evolu"],
  {
    id,
    fromKind,
    correctedAt,
    deviceId,
  }: {
    readonly id: ReconciliationClaimId
    readonly fromKind: CashCorrectableKind
    readonly correctedAt: TimestampMs
    readonly deviceId: DeviceId | null
  },
  options: MutationOptions
): void => {
  evolu.update(
    "reconciliationClaim",
    {
      id,
      correctedToCashAt: correctedAt,
      correctedToCashDeviceId: deviceId,
      correctedToCashFromKind: fromKind,
    },
    options
  )
}
