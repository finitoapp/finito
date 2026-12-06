import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import Check from "lucide-react-native/icons/check"
import CreditCard from "lucide-react-native/icons/credit-card"
import RotateCw from "lucide-react-native/icons/rotate-cw"
import { useEffect, useEffectEvent, useRef } from "react"
import { Text, YStack } from "tamagui"
import { Button } from "../../components/ui/button.tsx"
import { useTranslation } from "../../hooks/use-translation.ts"
import { control, fontSize, fontWeight } from "../../theme/tokens.ts"

/**
 * The card tab, as web's `CardPaymentTab`: one 56-high button with a card
 * icon that opens the terminal; the page says what to do above the cancel.
 * While the last attempt's outcome is unknown, the device it went to can ask
 * SwitchioPay about it (payment/0019), as a refund's attempt can be asked
 * about in `payment-refunds.tsx`; web has no such lookup.
 *
 * Where the card account allows it, staff can also confirm the payment by
 * hand, when SwitchioPay failed or the card went through on another terminal
 * (payment/0035), as a transfer's "I received the transfer": a secondary
 * button under the terminal's, or, on a phone without SwitchioPay, the
 * tab's only button in the terminal's place. Finito only; web has none.
 */
export function CardPaymentTab({
  canPayCard,
  pending,
  errorKey,
  hasAccount,
  unresolvedTransactionId,
  onPayCard,
  asking,
  onAskTerminal,
  showTerminal,
  onMarkPaid,
  canMarkPaid,
  markPending,
  markErrorKey,
}: {
  readonly canPayCard: boolean
  readonly pending: boolean
  readonly errorKey: TranslationKey | null
  readonly hasAccount: boolean
  /** Set while the last attempt's outcome is unknown. */
  readonly unresolvedTransactionId: string | null
  readonly onPayCard: () => void
  /** Whether SwitchioPay is being asked about the unknown attempt. */
  readonly asking: boolean
  /** Asks SwitchioPay about the unknown attempt; null where it cannot. */
  readonly onAskTerminal: (() => void) | null
  /** False only where staff confirm by hand and SwitchioPay is missing. */
  readonly showTerminal: boolean
  /** Confirms the payment by hand; null while the account does not allow it. */
  readonly onMarkPaid: (() => void) | null
  readonly canMarkPaid: boolean
  readonly markPending: boolean
  readonly markErrorKey: TranslationKey | null
}) {
  const { t } = useTranslation()

  return (
    <YStack w="100%" gap={12} items="center" py={16}>
      {showTerminal ? (
        <Button
          size="lg"
          h={control.lg}
          px={32}
          iconStart={CreditCard}
          label={
            pending
              ? t("paymentWait.cardPaid.pending")
              : t("paymentWait.cardPaid.action")
          }
          pending={pending}
          disabled={!canPayCard || markPending}
          onPress={onPayCard}
        />
      ) : null}
      {onMarkPaid === null ? null : (
        <Button
          size="lg"
          variant={showTerminal ? "secondary" : "default"}
          h={showTerminal ? undefined : 56}
          px={showTerminal ? undefined : 32}
          iconStart={Check}
          label={
            markPending
              ? t("paymentWait.cardManual.pending")
              : t("paymentWait.cardManual.action")
          }
          pending={markPending}
          disabled={!canMarkPaid}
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
      {/* The attempt is written unresolved before the terminal opens, so
          while it runs the marker names the attempt itself. */}
      {unresolvedTransactionId !== null && !pending ? (
        <>
          <Text
            maxW={288}
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            fontWeight={fontWeight.medium}
            color="destructive"
            text="center"
            role="alert"
          >
            {t("paymentWait.cardPaid.unresolved", {
              transactionId: unresolvedTransactionId,
            })}
          </Text>
          {onAskTerminal === null ? null : (
            <Button
              variant="outline"
              iconStart={RotateCw}
              pending={asking}
              disabled={pending}
              label={t("paymentWait.cardPaid.check")}
              onPress={onAskTerminal}
            />
          )}
        </>
      ) : errorKey !== null ? (
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          fontWeight={fontWeight.medium}
          color="destructive"
          text="center"
          role="alert"
        >
          {t(errorKey)}
        </Text>
      ) : null}
      {hasAccount ? null : (
        <Text
          maxW={288}
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          color="muted-foreground"
          text="center"
        >
          {t("paymentWait.cardPaid.unavailable")}
        </Text>
      )}
    </YStack>
  )
}

/**
 * Opens the terminal once, the moment `armed` turns true: the card tab is
 * ready and the account's choice lets it open by itself (payment/0033).
 * The ref keeps a simulated remount from opening it twice; it rearms only
 * once `armed` has turned false. Draws nothing.
 */
export function CardAutoLaunch({
  armed,
  onLaunch,
}: {
  readonly armed: boolean
  readonly onLaunch: () => void
}) {
  const launched = useRef(false)
  const launch = useEffectEvent(onLaunch)
  useEffect(() => {
    if (!armed) {
      launched.current = false
      return
    }
    if (launched.current) return
    launched.current = true
    launch()
  }, [armed])
  return null
}
