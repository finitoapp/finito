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
import {
  BanknoteIcon,
  LandmarkIcon,
  LoaderCircleIcon,
  type LucideIcon,
} from "lucide-react"
import type { ReactNode } from "react"
import { Button } from "@/components/ui/button.tsx"
import { ReceivedMoreAction } from "@/features/payment-wait/payment-wait-received-more.tsx"
import { useTranslation } from "@/hooks/use-translation.ts"

const methodIcons = {
  cash: BanknoteIcon,
  transfer: LandmarkIcon,
} as const satisfies Record<ReceivedMoneyMethod, LucideIcon>

export function PaymentActions({ children }: { readonly children: ReactNode }) {
  return <div className="flex flex-col gap-2 pb-6">{children}</div>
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
  const MethodIcon = methodIcons[method]
  const disabled = !canConfirm || pending || cancelPending

  return (
    <PaymentActions>
      {errorKey ? (
        <p className="text-center text-sm font-medium text-destructive">
          {t(errorKey)}
        </p>
      ) : null}
      <Button
        type="button"
        size="lg"
        disabled={disabled}
        onClick={() =>
          onConfirm(leastReceivedAmount({ method, amount, currency }))
        }
      >
        {pending ? (
          <LoaderCircleIcon className="animate-spin" />
        ) : (
          <MethodIcon />
        )}
        {t(
          pending
            ? "paymentWait.received.pending"
            : receivedMoneyKeys[method].received
        )}
      </Button>
      <ReceivedMoreAction
        method={method}
        amount={amount}
        tipAmount={tipAmount}
        currency={currency}
        disabled={disabled}
        onConfirm={onConfirm}
      />
      <div className="mt-2 flex flex-col">{children}</div>
    </PaymentActions>
  )
}
