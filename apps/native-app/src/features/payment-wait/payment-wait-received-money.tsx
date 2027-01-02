import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import {
  leastReceivedAmount,
  type ReceivedMoneyMethod,
  receivedMoneyKeys,
} from "@payky/app-shared/received-amount"
import type {
  FiatCurrency,
  NonNegativeInteger,
} from "@payky/core/modules/shared/schema"
import Banknote from "lucide-react-native/icons/banknote"
import Landmark from "lucide-react-native/icons/landmark"
import type { ReactNode } from "react"
import { Text, YStack } from "tamagui"
import { screenPaddingX } from "../../components/screen.tsx"
import { Button } from "../../components/ui/button.tsx"
import { useTranslation } from "../../hooks/use-translation.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"
import { ReceivedMoreAction } from "./payment-wait-received-more.tsx"

const confirmIcons = {
  cash: Banknote,
  transfer: Landmark,
} as const satisfies Record<ReceivedMoneyMethod, unknown>

export function PaymentActions({ children }: { readonly children: ReactNode }) {
  return (
    <YStack gap={8} px={screenPaddingX} pb={16}>
      {children}
    </YStack>
  )
}

export function ReceivedMoneyActions({
  method,
  amount,
  tipAmount,
  currency,
  canConfirm,
  pending,
  cancelPending,
  errorKey,
  onConfirm,
  children,
}: {
  readonly method: ReceivedMoneyMethod
  readonly amount: NonNegativeInteger
  readonly tipAmount: NonNegativeInteger
  readonly currency: FiatCurrency
  readonly canConfirm: boolean
  readonly pending: boolean
  readonly cancelPending: boolean
  readonly errorKey: TranslationKey | null
  readonly onConfirm: (receivedAmount: NonNegativeInteger) => void
  readonly children: ReactNode
}) {
  const { t } = useTranslation()

  return (
    <PaymentActions>
      {errorKey === null ? null : (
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
      )}
      <Button
        size="lg"
        iconStart={confirmIcons[method]}
        label={t(
          pending
            ? "paymentWait.received.pending"
            : receivedMoneyKeys[method].received
        )}
        pending={pending}
        disabled={!canConfirm || cancelPending}
        onPress={() =>
          onConfirm(leastReceivedAmount({ method, amount, currency }))
        }
      />
      <ReceivedMoreAction
        method={method}
        amount={amount}
        tipAmount={tipAmount}
        currency={currency}
        disabled={!canConfirm || pending || cancelPending}
        onConfirm={onConfirm}
      />
      <YStack pt={8}>{children}</YStack>
    </PaymentActions>
  )
}
