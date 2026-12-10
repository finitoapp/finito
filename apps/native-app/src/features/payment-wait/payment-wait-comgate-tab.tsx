import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import {
  type ComgateTerminalRefusal,
  comgateTerminalRefusal,
} from "@payky/core/integrations/comgate/comgate-terminal-client"
import type { AccountId } from "@payky/core/modules/account/account-types"
import {
  type ComgateCardPaymentProgress,
  payPaymentWithComgateCard,
  syncComgateCardPayment,
} from "@payky/core/modules/payment/payment-comgate-actions"
import type {
  PayPaymentWithComgateCardError,
  SyncComgateCardPaymentError,
} from "@payky/core/modules/payment/payment-errors"
import { createVariableSymbolFromSerialNumber } from "@payky/core/modules/payment/payment-symbol-utils"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { paymentNumberByPaymentIdQuery } from "@payky/core/modules/payment-number/payment-number-queries"
import { useQuery } from "@tanstack/react-query"
import { useAtomValue } from "jotai"
import Check from "lucide-react-native/icons/check"
import CreditCard from "lucide-react-native/icons/credit-card"
import { useRef, useState } from "react"
import { ActivityIndicator } from "react-native"
import { Text, XStack, YStack } from "tamagui"
import { accountAtom } from "../../atoms/account.ts"
import { Button } from "../../components/ui/button.tsx"
import { nativeConsole } from "../../core/native-runtime.ts"
import { useAppRun } from "../../hooks/use-app-run.ts"
import { useConfirm } from "../../hooks/use-confirm.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import { control, fontSize, fontWeight } from "../../theme/tokens.ts"
import { CardAutoLaunch } from "./payment-wait-card-tab.tsx"

/** Why a payment was not sent to the terminal; a lost answer shows from the row. */
const startErrorKeys = {
  PaymentNotFound: "paymentWait.cardPaid.error.generic",
  PaymentNotPayable: "paymentWait.cardPaid.error.notPayable",
  SwitchioAttemptUnresolved: "paymentWait.cardPaid.error.generic",
  CardSwitchioAccountNotFound: "paymentWait.cardPaid.error.generic",
  CardSwitchioNotComgate: "paymentWait.cardPaid.error.generic",
  ComgateLoginMissing: "paymentWait.comgate.error.login",
  ComgateCurrencyUnsupported: "paymentWait.cardPaid.error.generic",
  AccountCurrencyMismatch: "paymentWait.cardPaid.error.generic",
  ComgateTerminalUnavailable: "paymentWait.comgate.error.offline",
  ComgateResultError: "paymentWait.comgate.error.refused",
  ComgateUnauthorizedError: "paymentWait.comgate.error.login",
  ComgateHttpError: "paymentWait.comgate.error.unreachable",
  ComgateApiError: "paymentWait.comgate.error.unreachable",
  ComgateNoResponseError: "paymentWait.comgate.error.unreachable",
} satisfies Record<PayPaymentWithComgateCardError["type"], TranslationKey>

const terminalRefusalKeys = {
  busy: "paymentWait.comgate.error.busy",
  notConnected: "paymentWait.comgate.error.offline",
} satisfies Record<ComgateTerminalRefusal, TranslationKey>

const startErrorKey = (
  error: PayPaymentWithComgateCardError
): TranslationKey => {
  if (error.type === "ComgateTerminalUnavailable") {
    return error.status === "BUSY"
      ? terminalRefusalKeys.busy
      : terminalRefusalKeys.notConnected
  }
  const refusal =
    error.type === "ComgateResultError" ? comgateTerminalRefusal(error) : null
  return refusal === null
    ? startErrorKeys[error.type]
    : terminalRefusalKeys[refusal]
}

type PollOutcome =
  | { readonly kind: "progress"; readonly progress: ComgateCardPaymentProgress }
  | {
      readonly kind: "error"
      readonly type: SyncComgateCardPaymentError["type"]
    }

/**
 * The card tab of an account on the `comgate` protocol (comgate/0001),
 * Finito's APK only: the button sends the payment to the terminal over
 * Comgate's REST API, from any device, so no SwitchioPay is needed. The
 * attempt lives on the payment's row (`paymentCardSwitchio`), so this draws
 * what is there and polls while the terminal waits for the card; the
 * background job settles it too, so closing the screen loses nothing
 * (comgate/0005). Comgate cannot call a payment off: staff cancel it on the
 * terminal, and the payment screen's own cancel stays as it is.
 *
 * A lost answer to sending it is an unknown outcome (comgate/0003): staff
 * look it up in the Comgate portal by its reference, the variable symbol
 * sent as `refId`, before sending it again or confirming it by hand
 * (payment/0035). Web has no counterpart: Payky takes no Comgate payment.
 */
export function ComgatePaymentTab({
  paymentId,
  accountId,
  payable,
  transactionId,
  unresolvedTransactionId,
  comgateTransId,
  failureReason,
  autoLaunch,
  onAutoLaunched,
  onMarkPaid,
  canMarkPaid,
  markPending,
  markErrorKey,
}: {
  readonly paymentId: PaymentId
  /** The card account the payment was prepared with, once it was. */
  readonly accountId: AccountId | null | undefined
  /** The payment is still waiting for money. */
  readonly payable: boolean
  readonly transactionId: string | null
  readonly unresolvedTransactionId: string | null
  readonly comgateTransId: string | null
  /** Comgate's reason the last attempt took no money, when it gave one. */
  readonly failureReason: string | null
  /** Sends the payment by itself once true (payment/0033). */
  readonly autoLaunch: boolean
  readonly onAutoLaunched: () => void
  /** Confirms the payment by hand; null while the account does not allow it. */
  readonly onMarkPaid: (() => void) | null
  readonly canMarkPaid: boolean
  readonly markPending: boolean
  readonly markErrorKey: TranslationKey | null
}) {
  const { t } = useTranslation()
  const appRun = useAppRun()
  const runToast = useRunToast()
  const confirm = useConfirm()
  const deviceId = useAtomValue(accountAtom).device.id
  const [paymentNumber] = useEvoluQuery(
    paymentNumberByPaymentIdQuery(paymentId)
  ).data
  const refId =
    paymentNumber === undefined
      ? ""
      : createVariableSymbolFromSerialNumber(paymentNumber.serialNumber)
  const [sending, setSending] = useState(false)
  // Two taps can land before React re-renders `sending`.
  const sendingRef = useRef(false)
  const [errorKey, setErrorKey] = useState<TranslationKey | null>(null)

  const prepared = accountId !== null && accountId !== undefined
  const attemptOpen = unresolvedTransactionId !== null
  const waiting =
    attemptOpen &&
    unresolvedTransactionId === transactionId &&
    comgateTransId !== null
  // While this device sends, the row already holds the attempt without
  // Comgate's id; on any other device, and after a lost answer, that is
  // an unknown outcome.
  const unknown = attemptOpen && !waiting && !sending

  // One poll every two seconds while the terminal waits and this screen is open.
  const poll = useQuery({
    queryKey: ["comgate", "payment-sync", paymentId, comgateTransId],
    enabled: waiting,
    refetchInterval: 2000,
    queryFn: async (): Promise<PollOutcome> => {
      await using run = appRun()
      const result = await run(syncComgateCardPayment({ paymentId }))
      return result.ok
        ? { kind: "progress", progress: result.value }
        : { kind: "error", type: result.error.type }
    },
  })
  // A refused login never moves the attempt along, so it shows while waiting.
  const pollLoginRefused =
    waiting &&
    poll.data?.kind === "error" &&
    (poll.data.type === "ComgateUnauthorizedError" ||
      poll.data.type === "ComgateLoginMissing")

  const send = async () => {
    if (accountId === null || accountId === undefined) return
    if (!payable || waiting || sendingRef.current) return
    sendingRef.current = true
    try {
      // The terminal may already have charged the card: another attempt only
      // after staff checked the Comgate portal (comgate/0003).
      const retryUnresolved = attemptOpen
      if (
        retryUnresolved &&
        !(await confirm({
          title: t("paymentWait.comgate.retryUnresolved.title"),
          description: t("paymentWait.comgate.retryUnresolved.description", {
            refId,
          }),
          confirmLabel: t("paymentWait.comgate.retryUnresolved.confirm"),
          cancelLabel: t("paymentWait.comgate.retryUnresolved.cancel"),
          variant: "destructive",
        }))
      )
        return
      setErrorKey(null)
      setSending(true)
      await runToast(async (run) => {
        const result = await run(
          payPaymentWithComgateCard({
            paymentId,
            accountId,
            deviceId,
            retryUnresolved,
          })
        )
        if (!result.ok) {
          // The type only: Comgate's answer stays out of the log.
          nativeConsole.warn("Comgate did not take the payment", {
            type: result.error.type,
          })
          setErrorKey(startErrorKey(result.error))
        }
      })
    } finally {
      sendingRef.current = false
      setSending(false)
    }
  }

  // The reason is on the row, whichever device read it; a decline Comgate
  // gave no reason for shows only where this screen polled it.
  const declinedKey: TranslationKey | null = attemptOpen
    ? null
    : failureReason !== null
      ? "paymentWait.comgate.declined"
      : poll.data?.kind === "progress" && poll.data.progress.status === "failed"
        ? "paymentWait.comgate.declinedNoReason"
        : null
  const message: TranslationKey | null = pollLoginRefused
    ? "paymentWait.comgate.error.login"
    : unknown
      ? "paymentWait.comgate.unknown"
      : (errorKey ?? declinedKey)

  return (
    <YStack w="100%" gap={12} items="center" py={16}>
      {/* The terminal waits for the card: Comgate settles it, and sending
          it again could charge the card twice, so only an unknown outcome
          or a settled attempt offers the button. */}
      {waiting ? (
        <XStack items="center" gap={8} aria-live="polite">
          <ActivityIndicator />
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            fontWeight={fontWeight.medium}
          >
            {t("paymentWait.comgate.waiting")}
          </Text>
        </XStack>
      ) : (
        <Button
          size="lg"
          h={control.lg}
          px={32}
          iconStart={CreditCard}
          label={t(
            unknown ? "paymentWait.comgate.retry" : "paymentWait.comgate.action"
          )}
          pending={sending}
          disabled={!payable || !prepared || markPending}
          onPress={() => {
            void send()
          }}
        />
      )}
      {onMarkPaid === null ? null : (
        <Button
          size="lg"
          variant="secondary"
          iconStart={Check}
          label={
            markPending
              ? t("paymentWait.cardManual.pending")
              : t("paymentWait.cardManual.action")
          }
          pending={markPending}
          disabled={!canMarkPaid || sending}
          onPress={onMarkPaid}
        />
      )}
      {markErrorKey === null ? null : (
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          fontWeight={fontWeight.medium}
          color="destructive"
          text="center"
          role="alert"
        >
          {t(markErrorKey)}
        </Text>
      )}
      {message === null ? null : (
        <Text
          maxW={288}
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          fontWeight={fontWeight.medium}
          color="destructive"
          text="center"
          role="alert"
        >
          {message === "paymentWait.comgate.declined" && failureReason !== null
            ? t(message, { reason: failureReason })
            : message === "paymentWait.comgate.unknown"
              ? t(message, { refId })
              : t(message)}
        </Text>
      )}
      <CardAutoLaunch
        armed={autoLaunch && prepared && payable}
        onLaunch={() => {
          onAutoLaunched()
          void send()
        }}
      />
    </YStack>
  )
}
