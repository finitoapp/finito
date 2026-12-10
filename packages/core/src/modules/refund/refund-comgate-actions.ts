import {
  err,
  ok,
  sqliteFalse,
  sqliteTrue,
  type Task,
  type UpsertValues,
} from "@evolu/common"

import type { DateDep, EvoluOwnerDep, FetchDep } from "../../deps.ts"
import { defineError } from "../../error.ts"
import {
  type ComgateClientError,
  type ComgateCredentials,
  type ComgateTerminalApiDep,
  cancelComgateTerminalPayment,
  comgateTerminalRefusal,
  getComgateTerminalPayment,
  isComgateUnknownOutcome,
} from "../../integrations/comgate/comgate-terminal-client.ts"
import { cardSwitchioComgateLoginByIdQuery } from "../account/account-queries.ts"
import type { AccountId } from "../account/account-types.ts"
import type { DeviceId } from "../device/device-types.ts"
import {
  type ComgateLoginMissingError,
  createComgateLoginMissingError,
  type PaymentNotFoundError,
} from "../payment/payment-errors.ts"
import { paymentCardSwitchioRefundSourceQuery } from "../payment/payment-queries.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import {
  createRowId,
  runMutationWithCompletion,
} from "../shared/evolu-utils.ts"
import { type NonEmptyString255, TimestampMs } from "../shared/schema.ts"
import type { cardSwitchioRefundAttempt } from "./refund.ts"
import {
  loadWholeRefundPlan,
  type RefundAmountInvalidError,
  type RefundPaymentNotPaidError,
} from "./refund-actions.ts"
import {
  cardSwitchioRefundAttemptByIdQuery,
  cardSwitchioRefundAttemptsByPaymentIdQuery,
  refundsByPaymentIdQuery,
} from "./refund-queries.ts"
import {
  type CardSwitchioRefundAttemptRunningError,
  type CardSwitchioRefundNotAvailableError,
  type CardSwitchioRefundProgress,
  createCardSwitchioRefundAttemptRunningError,
  createCardSwitchioRefundNotAvailableError,
  reversalRefundId,
  settleApprovedCardSwitchioRefund,
} from "./refund-switchio-actions.ts"
import { comgateReversalTransId } from "./refund-switchio-utils.ts"
import type { CardSwitchioRefundAttemptId } from "./refund-types.ts"

/**
 * Reversing a card payment that went through a Comgate terminal
 * (comgate/0006): `DELETE terminalPayment/transId/{transId}` takes the whole
 * payment back, tip included, until the terminal's closing. It is the same
 * `reversal` a SwitchioPay attempt makes (refund/0008), on the same
 * `cardSwitchioRefundAttempt` and recorded by the same settlement, but
 * answered over HTTP: any device may settle it (comgate/0005), so the
 * Comgate job settles what nobody watches. It follows the payment's
 * protocol, not the account's (comgate/0002).
 */

type ComgateReversalDeps = EvoluDep &
  EvoluOwnerDep &
  DateDep &
  ComgateTerminalApiDep &
  FetchDep

/**
 * A pending reversal older than this is no longer waiting on its request,
 * which gives up after 30 s: nothing will answer it but Comgate's status.
 */
const COMGATE_REVERSAL_GRACE_MS = 60_000

/** Something of the payment was refunded already: a reversal returns it all. */
export const createComgatePaymentPartlyRefundedError = defineError(
  "ComgatePaymentPartlyRefunded"
)<{ readonly paymentId: PaymentId }>()
export type ComgatePaymentPartlyRefundedError = ReturnType<
  typeof createComgatePaymentPartlyRefundedError
>

/**
 * The account's Comgate login is another terminal's than the one that took
 * the payment, which could not reverse it.
 */
export const createComgateTerminalChangedError = defineError(
  "ComgateTerminalChanged"
)<{ readonly accountId: AccountId }>()
export type ComgateTerminalChangedError = ReturnType<
  typeof createComgateTerminalChangedError
>

/**
 * Comgate would not reverse the payment (1400): most likely the terminal
 * closed its batch since. No refund to the card is left (comgate/0006).
 */
export const createComgateReversalRefusedError = defineError(
  "ComgateReversalRefused"
)<{ readonly attemptId: CardSwitchioRefundAttemptId }>()
export type ComgateReversalRefusedError = ReturnType<
  typeof createComgateReversalRefusedError
>

type ComgateCredentialsError =
  | ComgateLoginMissingError
  | ComgateTerminalChangedError

export type ReverseComgateCardPaymentError =
  | PaymentNotFoundError
  | RefundPaymentNotPaidError
  | RefundAmountInvalidError
  | CardSwitchioRefundNotAvailableError
  | CardSwitchioRefundAttemptRunningError
  | ComgatePaymentPartlyRefundedError
  | ComgateCredentialsError
  | ComgateReversalRefusedError
  | ComgateClientError

export type SyncComgateCardReversalError =
  | ComgateCredentialsError
  | ComgateClientError

/**
 * The login of the payment's account, read whatever became of the account
 * since (comgate/0002), and only while it is still the terminal that took
 * the payment (`paymentCardSwitchio.terminalId`). A changed password is fine.
 */
const loadReversalCredentials =
  ({
    accountId,
    terminalId,
  }: {
    readonly accountId: AccountId
    readonly terminalId: NonEmptyString255 | null
  }): Task<ComgateCredentials, ComgateCredentialsError, EvoluDep> =>
  async (run) => {
    const [login] = await run.deps.evolu.loadQuery(
      cardSwitchioComgateLoginByIdQuery(accountId)
    )
    if (
      login === undefined ||
      login.comgateLogin === null ||
      login.comgateSecret === null
    ) {
      return err(createComgateLoginMissingError({ id: accountId }))
    }
    if (terminalId !== null && login.comgateLogin !== terminalId) {
      return err(createComgateTerminalChangedError({ accountId }))
    }
    return ok({ login: login.comgateLogin, secret: login.comgateSecret })
  }

/** Whether Comgate reports the payment reversed. */
const readReversed =
  ({
    credentials,
    transId,
  }: {
    readonly credentials: ComgateCredentials
    readonly transId: NonEmptyString255
  }): Task<boolean, ComgateClientError, ComgateTerminalApiDep & FetchDep> =>
  async (run) => {
    const payment = await run(
      getComgateTerminalPayment({ credentials, transId })
    )
    return payment.ok ? ok(payment.value.reversed) : payment
  }

/**
 * Reverses a payment that went through Comgate, the whole of it: goods and
 * tip, the tip written as its own refund (refund/0011). Refused before
 * anything is written for a payment that did not go through Comgate, one
 * partly refunded already (a reversal returns everything), one whose other
 * refund to the card is pending or unknown, and when the account's login is
 * missing or names another terminal.
 *
 * The attempt is written `pending` before Comgate is asked. Its answer:
 *
 * - success: the refunds and the money going out are written, as an
 *   approved SwitchioPay reversal's (`settleApprovedCardSwitchioRefund`);
 * - 1400: the payment can no longer be reversed, unless Comgate reports it
 *   reversed already (an earlier attempt whose answer was lost), which is
 *   then recorded; a status that cannot be read leaves the attempt
 *   `unknown`; otherwise it fails as `notReversible`;
 * - no answer, 1500 or a server error: `unknown`, settled from Comgate's
 *   `reversed` by {@link syncComgateCardReversal};
 * - any other refusal (a wrong login, another code): `declined`.
 */
export const reverseComgateCardPayment =
  ({
    paymentId,
    deviceId,
  }: {
    readonly paymentId: PaymentId
    /** This device, which starts the reversal. */
    readonly deviceId: DeviceId
  }): Task<
    CardSwitchioRefundProgress,
    ReverseComgateCardPaymentError,
    ComgateReversalDeps
  > =>
  async (run) => {
    const { evolu, evoluOwner } = run.deps
    const plan = await run(loadWholeRefundPlan(paymentId))
    if (!plan.ok) return plan
    const { goodsAmount, tipAmount } = plan.value

    const [[card], attempts, refunds] = await Promise.all([
      evolu.loadQuery(paymentCardSwitchioRefundSourceQuery(paymentId)),
      evolu.loadQuery(cardSwitchioRefundAttemptsByPaymentIdQuery(paymentId)),
      evolu.loadQuery(refundsByPaymentIdQuery(paymentId)),
    ])
    const comgateTransId =
      card === undefined ? null : comgateReversalTransId(card)
    if (card === undefined || comgateTransId === null) {
      return err(createCardSwitchioRefundNotAvailableError({ paymentId }))
    }
    if (refunds.length > 0) {
      return err(createComgatePaymentPartlyRefundedError({ paymentId }))
    }
    const running = attempts.find(({ status }) => status !== "failed")
    if (running !== undefined) {
      return err(
        createCardSwitchioRefundAttemptRunningError({
          paymentId,
          attemptId: running.id,
        })
      )
    }
    const credentials = await run(loadReversalCredentials(card))
    if (!credentials.ok) return credentials

    const attempt = {
      id: createRowId<"CardSwitchioRefundAttempt">(),
      paymentId,
      deviceId,
      transactionId: comgateTransId,
      comgateTransId,
      kind: "reversal",
      // The one id of a payment's reversal, as SwitchioPay's (refund/0008).
      refundId: reversalRefundId(paymentId),
      amount: goodsAmount,
      tipAmount: tipAmount === 0 ? null : tipAmount,
      linesJson: null,
      status: "pending",
      failureReason: null,
      startedAt: TimestampMs(run.deps.date.now().getTime()),
      isDeleted: sqliteFalse,
    } satisfies UpsertValues<typeof cardSwitchioRefundAttempt>
    await runMutationWithCompletion((options) => {
      const mutationOptions = { ...options, owner: evoluOwner }
      // A definite no of an earlier attempt is only kept to be shown.
      for (const { id } of attempts) {
        evolu.update(
          "cardSwitchioRefundAttempt",
          { id, isDeleted: sqliteTrue },
          mutationOptions
        )
      }
      evolu.upsert("cardSwitchioRefundAttempt", attempt, mutationOptions)
    })
    const toSettle = { ...attempt, isTip: null }

    const reversed = await run(
      cancelComgateTerminalPayment({
        credentials: credentials.value,
        transId: comgateTransId,
      })
    )
    if (reversed.ok) {
      return run(
        settleApprovedCardSwitchioRefund({ attempt: toSettle, answer: null })
      )
    }

    const { error } = reversed
    run.deps.console.warn("[refund] Comgate did not reverse the payment", {
      attemptId: attempt.id,
      error: error.type,
    })
    const markAttempt = (
      values: Pick<
        UpsertValues<typeof cardSwitchioRefundAttempt>,
        "status" | "failureReason"
      >
    ) =>
      runMutationWithCompletion((options) =>
        evolu.update(
          "cardSwitchioRefundAttempt",
          { id: attempt.id, ...values },
          { ...options, owner: evoluOwner }
        )
      )

    if (error.type === "ComgateNotCancellableError") {
      // An earlier reversal whose answer was lost is refused too: its money
      // is back, so it is recorded instead of offering nothing.
      const already = await run(
        readReversed({
          credentials: credentials.value,
          transId: comgateTransId,
        })
      )
      if (already.ok && already.value) {
        return run(
          settleApprovedCardSwitchioRefund({ attempt: toSettle, answer: null })
        )
      }
      // Unread, it may still be an earlier reversal's money: never a failure.
      if (!already.ok) {
        await markAttempt({ status: "unknown", failureReason: null })
        return ok({ status: "unresolved" })
      }
      await markAttempt({ status: "failed", failureReason: "notReversible" })
      return err(createComgateReversalRefusedError({ attemptId: attempt.id }))
    }
    if (
      error.type === "ComgateUnknownResultError" ||
      isComgateUnknownOutcome(error)
    ) {
      await markAttempt({ status: "unknown", failureReason: null })
      return ok({ status: "unresolved" })
    }
    // The terminal never got it (comgate/0006): nothing to show or settle,
    // staff try again once it is free.
    if (comgateTerminalRefusal(error) !== null) {
      await runMutationWithCompletion((options) =>
        evolu.update(
          "cardSwitchioRefundAttempt",
          { id: attempt.id, isDeleted: sqliteTrue },
          { ...options, owner: evoluOwner }
        )
      )
      return err(error)
    }
    await markAttempt({ status: "failed", failureReason: "declined" })
    return err(error)
  }

/**
 * Settles a Comgate reversal still `pending` or `unknown` from what Comgate
 * reports of the payment, on any device and as often as wanted (the payment
 * detail and the Comgate job both call it): `reversed` records the refunds,
 * under the reversal's one id, so two devices settling it at once record it
 * once.
 *
 * A payment not reversed is never read as a failed reversal: an answer lost
 * on its way may still be on the terminal. A pending attempt older than its
 * request could last becomes `unknown`, for staff to check in Comgate's
 * portal and dismiss; until then it blocks another reversal.
 */
export const syncComgateCardReversal =
  ({
    attemptId,
  }: {
    readonly attemptId: CardSwitchioRefundAttemptId
  }): Task<
    CardSwitchioRefundProgress,
    SyncComgateCardReversalError,
    ComgateReversalDeps
  > =>
  async (run) => {
    const { evolu, evoluOwner } = run.deps
    const [attempt] = await evolu.loadQuery(
      cardSwitchioRefundAttemptByIdQuery(attemptId)
    )
    const comgateTransId = attempt?.comgateTransId ?? null
    if (
      attempt === undefined ||
      attempt.status === "failed" ||
      comgateTransId === null
    ) {
      return ok({ status: "idle" })
    }
    const [card] = await evolu.loadQuery(
      paymentCardSwitchioRefundSourceQuery(attempt.paymentId)
    )
    if (card === undefined) return ok({ status: "unresolved" })
    const credentials = await run(loadReversalCredentials(card))
    if (!credentials.ok) return credentials

    const reversed = await run(
      readReversed({ credentials: credentials.value, transId: comgateTransId })
    )
    if (!reversed.ok) return reversed
    if (reversed.value) {
      return run(settleApprovedCardSwitchioRefund({ attempt, answer: null }))
    }

    if (
      attempt.status === "pending" &&
      run.deps.date.now().getTime() - attempt.startedAt >
        COMGATE_REVERSAL_GRACE_MS
    ) {
      await runMutationWithCompletion((options) =>
        evolu.update(
          "cardSwitchioRefundAttempt",
          { id: attemptId, status: "unknown" },
          { ...options, owner: evoluOwner }
        )
      )
    }
    return ok({ status: "unresolved" })
  }
