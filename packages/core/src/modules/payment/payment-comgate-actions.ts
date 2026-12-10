import { err, ok, type Task } from "@evolu/common"

import type { DateDep, EvoluOwnerDep, FetchDep } from "../../deps.ts"
import {
  ComgateCurrencySchema,
  type ComgateTerminalApiDep,
  createComgateTerminalPayment,
  getComgateTerminalPayment,
  getComgateTerminalStatus,
  isComgateUnknownOutcome,
} from "../../integrations/comgate/comgate-terminal-client.ts"
import { createComgateCurrencyUnsupportedError } from "../account/account-actions.ts"
import {
  cardSwitchioAccountByIdQuery,
  cardSwitchioComgateLoginByIdQuery,
} from "../account/account-queries.ts"
import type { AccountId } from "../account/account-types.ts"
import {
  cardSwitchioProtocol,
  comgateCredentialsOf,
} from "../account/account-utils.ts"
import type { DeviceId } from "../device/device-types.ts"
import { paymentNumberByPaymentIdQuery } from "../payment-number/payment-number-queries.ts"
import type { EvoluDep } from "../shared/evolu-deps.ts"
import { runMutationWithCompletion } from "../shared/evolu-utils.ts"
import { NonEmptyString255 } from "../shared/schema.ts"
import {
  loadPayment,
  optionalNonEmptyString255,
  recordSwitchioApproval,
} from "./payment-actions.ts"
import {
  createCardSwitchioAccountNotFoundError,
  createCardSwitchioNotComgateError,
  createComgateLoginMissingError,
  createComgateTerminalUnavailableError,
  createSwitchioAttemptUnresolvedError,
  type PayPaymentWithComgateCardError,
  type SyncComgateCardPaymentError,
} from "./payment-errors.ts"
import {
  loadAccountWithCurrencyCheck,
  requirePayablePayment,
} from "./payment-guards.ts"
import { paymentCardSwitchioByIdQuery } from "./payment-queries.ts"
import { createVariableSymbolFromSerialNumber } from "./payment-symbol-utils.ts"
import type { PaymentId } from "./payment-types.ts"

/**
 * Card payments on a terminal driven over Comgate's REST API, the `comgate`
 * protocol of a card account (comgate/0001). The attempt lives on
 * `paymentCardSwitchio` (its doc comment has the states): it is written
 * before Comgate is asked, and whoever polls it — the payment screen or the
 * background job, on any device (comgate/0005) — settles it.
 */

type ComgatePaymentDeps = EvoluDep &
  EvoluOwnerDep &
  DateDep &
  ComgateTerminalApiDep &
  FetchDep

/** Where a payment's Comgate attempt stands after one poll. */
export type ComgateCardPaymentProgress =
  /** No attempt to follow. */
  | { readonly status: "idle" }
  /** The terminal waits for the card. */
  | { readonly status: "pending" }
  | { readonly status: "paid" }
  /** The terminal took no money; Comgate's reason, when it gave one. */
  | { readonly status: "failed"; readonly reason: string | null }
  /** The answer to creating it was lost: the card may be charged (comgate/0003). */
  | { readonly status: "unknown" }

/** Comgate's free-text reason, cut to what the column takes, never mid-character. */
const toFailureReason = (reason: string | null) => {
  if (reason === null) return null
  const cut = reason.trim().slice(0, 255)
  return optionalNonEmptyString255(
    /[\uD800-\uDBFF]$/u.test(cut) ? cut.slice(0, -1) : cut
  )
}

/**
 * Sends a payment to the account's Comgate terminal.
 *
 * Refuses before anything is written when the payment can no longer take
 * money, while the previous attempt is still unsettled — another needs
 * `retryUnresolved`, staff's confirmation that they checked the Comgate
 * portal (comgate/0003) — and when Comgate reports the terminal `OFFLINE` or
 * `BUSY`, which charged nothing (comgate/0004). A status call that fails
 * refuses with its error too; `UNKNOWN` goes ahead, as the terminal may well
 * answer.
 *
 * The attempt is written unresolved *before* the payment is created, so a
 * lost answer leaves it unknown (comgate/0003); a definite refusal settles
 * it. On success it returns `pending` with Comgate's id written, and the
 * outcome comes from {@link syncComgateCardPayment}. `price` is the whole
 * charge, tip included, as Comgate takes it.
 */
export const payPaymentWithComgateCard =
  ({
    paymentId,
    accountId,
    deviceId,
    retryUnresolved = false,
  }: {
    readonly paymentId: PaymentId
    readonly accountId: AccountId
    readonly deviceId?: DeviceId | null
    readonly retryUnresolved?: boolean
  }): Task<
    ComgateCardPaymentProgress,
    PayPaymentWithComgateCardError,
    ComgatePaymentDeps
  > =>
  async (run) => {
    const { evoluOwner } = run.deps
    const paymentResult = await run(loadPayment(paymentId))
    if (!paymentResult.ok) return paymentResult
    const payment = paymentResult.value

    const accountResult = loadAccountWithCurrencyCheck({
      rows: await run.deps.evolu.loadQuery(
        cardSwitchioAccountByIdQuery(accountId)
      ),
      notFoundError: createCardSwitchioAccountNotFoundError({ id: accountId }),
      accountKind: "cardSwitchio",
      accountId,
      expectedCurrency: payment.currency,
    })
    if (!accountResult.ok) return accountResult
    const account = accountResult.value
    if (cardSwitchioProtocol(account) !== "comgate") {
      return err(createCardSwitchioNotComgateError({ id: accountId }))
    }
    const credentials = comgateCredentialsOf(account)
    if (credentials === null) {
      return err(createComgateLoginMissingError({ id: accountId }))
    }
    const currency = ComgateCurrencySchema.safeParse(payment.currency)
    if (!currency.success) {
      return err(
        createComgateCurrencyUnsupportedError({
          id: accountId,
          currency: payment.currency,
        })
      )
    }

    const payable = await run(requirePayablePayment(payment))
    if (!payable.ok) return payable

    const [[previous], [paymentNumber]] = await Promise.all([
      run.deps.evolu.loadQuery(paymentCardSwitchioByIdQuery(paymentId)),
      run.deps.evolu.loadQuery(paymentNumberByPaymentIdQuery(paymentId)),
    ])
    const unresolved = previous?.unresolvedTransactionId ?? null
    if (unresolved !== null && !retryUnresolved) {
      return err(
        createSwitchioAttemptUnresolvedError({
          id: paymentId,
          transactionId: unresolved,
        })
      )
    }

    const terminal = await run(getComgateTerminalStatus(credentials))
    if (!terminal.ok) return terminal
    if (terminal.value === "OFFLINE" || terminal.value === "BUSY") {
      return err(
        createComgateTerminalUnavailableError({
          id: accountId,
          status: terminal.value,
        })
      )
    }

    const transactionId = NonEmptyString255(
      `${paymentId}-${run.deps.date.now().getTime()}`
    )
    await runMutationWithCompletion((options) =>
      run.deps.evolu.upsert(
        "paymentCardSwitchio",
        {
          id: paymentId,
          accountId,
          transactionId,
          unresolvedTransactionId: transactionId,
          comgateTransId: null,
          failureReason: null,
          deviceId: deviceId ?? null,
          protocol: "comgate",
        },
        { ...options, owner: evoluOwner }
      )
    )

    const created = await run(
      createComgateTerminalPayment({
        credentials,
        price: payment.amount,
        tip: payment.tipAmount,
        currency: currency.data,
        ...(paymentNumber === undefined
          ? {}
          : {
              refId: createVariableSymbolFromSerialNumber(
                paymentNumber.serialNumber
              ),
            }),
      })
    )

    // Only while the row still holds this attempt: another device may have
    // started a newer one (with staff's confirmation) meanwhile.
    const [row] = await run.deps.evolu.loadQuery(
      paymentCardSwitchioByIdQuery(paymentId)
    )
    const current = row?.unresolvedTransactionId === transactionId

    if (!created.ok) {
      const unknown = isComgateUnknownOutcome(created.error)
      run.deps.console.warn("[payment] Comgate did not create the payment", {
        paymentId,
        transactionId,
        error: created.error.type,
        unknown,
      })
      if (!unknown && current) {
        await runMutationWithCompletion((options) =>
          run.deps.evolu.update(
            "paymentCardSwitchio",
            { id: paymentId, unresolvedTransactionId: null },
            { ...options, owner: evoluOwner }
          )
        )
      }
      return created
    }

    const comgateTransId = optionalNonEmptyString255(created.value.transId)
    if (current && comgateTransId !== null) {
      await runMutationWithCompletion((options) =>
        run.deps.evolu.update(
          "paymentCardSwitchio",
          { id: paymentId, comgateTransId },
          { ...options, owner: evoluOwner }
        )
      )
    }
    return ok({ status: "pending" })
  }

/**
 * One poll of the payment's Comgate attempt, settling it once Comgate has a
 * final answer. Safe from any device and as often as wanted — the payment
 * screen and the background job both call it (comgate/0005): it acts only
 * on the attempt the row still holds, and an approval is recorded under an
 * id derived from the payment and account, so a repeated `PAID`, or one
 * after staff confirmed the payment by hand (payment/0035), records the
 * money once.
 *
 * The login is read from the attempt's account whatever became of it since
 * (`cardSwitchioComgateLoginByIdQuery`, comgate/0002, payment/0022).
 */
export const syncComgateCardPayment =
  ({
    paymentId,
  }: {
    readonly paymentId: PaymentId
  }): Task<
    ComgateCardPaymentProgress,
    SyncComgateCardPaymentError,
    ComgatePaymentDeps
  > =>
  async (run) => {
    const { evoluOwner } = run.deps
    const [row] = await run.deps.evolu.loadQuery(
      paymentCardSwitchioByIdQuery(paymentId)
    )
    const transactionId = row?.transactionId ?? null
    if (
      row === undefined ||
      transactionId === null ||
      row.unresolvedTransactionId !== transactionId
    ) {
      return ok({ status: "idle" })
    }
    const { comgateTransId } = row
    if (comgateTransId === null) return ok({ status: "unknown" })

    const [login] = await run.deps.evolu.loadQuery(
      cardSwitchioComgateLoginByIdQuery(row.accountId)
    )
    if (
      login === undefined ||
      login.comgateLogin === null ||
      login.comgateSecret === null
    ) {
      return err(createComgateLoginMissingError({ id: row.accountId }))
    }

    const polled = await run(
      getComgateTerminalPayment({
        credentials: { login: login.comgateLogin, secret: login.comgateSecret },
        transId: comgateTransId,
      })
    )
    if (!polled.ok) return polled
    const payment = polled.value

    if (payment.status === "PAID") {
      // The card was charged: the money is recorded whatever the row holds
      // now, the attempt only while the row holds no newer open attempt
      // (`recordSwitchioApproval`), under the Comgate id it was charged with
      // (comgate/0002).
      const recorded = await run(
        recordSwitchioApproval({
          paymentId,
          accountId: row.accountId,
          deviceId: row.deviceId,
          transactionId,
          comgateTransId,
          result: {
            responseCode: null,
            authCode: null,
            sequenceNumber: null,
            maskedPan: payment.cardNumber,
            cardLabel: null,
            terminalId: login.comgateLogin,
            terminalDateTime: null,
            refundId: null,
          },
        })
      )
      return recorded.ok ? ok({ status: "paid" }) : recorded
    }

    if (payment.status === "CANCELLED") {
      const failureReason = toFailureReason(payment.paymentErrorReason)
      const [current] = await run.deps.evolu.loadQuery(
        paymentCardSwitchioByIdQuery(paymentId)
      )
      if (
        current?.unresolvedTransactionId === transactionId &&
        current.comgateTransId === comgateTransId
      ) {
        await runMutationWithCompletion((options) =>
          run.deps.evolu.update(
            "paymentCardSwitchio",
            { id: paymentId, unresolvedTransactionId: null, failureReason },
            { ...options, owner: evoluOwner }
          )
        )
      }
      return ok({ status: "failed", reason: failureReason })
    }

    // `PENDING`, or `AUTHORIZED` on its way to `PAID`.
    return ok({ status: "pending" })
  }
