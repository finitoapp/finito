import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { roundCashAmount } from "@payky/core/modules/payment/payment-cash-utils"
import { BanknoteIcon, LoaderCircleIcon } from "lucide-react"
import { PaymentBoxCard } from "@/features/payment-wait/payment-wait-box.tsx"
import type { CashPaymentTabProps } from "@/features/payment-wait/payment-wait-types.ts"
import { useLocale } from "@/hooks/use-locale.ts"
import { useTranslation } from "@/hooks/use-translation.ts"
import { formatMoney } from "@/lib/format-utils.ts"

export function CashPaymentTab({
  amount,
  currency,
  cashRegisterAccountId,
  preparingMessageKey,
}: CashPaymentTabProps & {
  readonly preparingMessageKey: TranslationKey | null
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const roundedAmount = roundCashAmount({ amount, currency })

  return (
    <PaymentBoxCard>
      <span className="flex size-16 items-center justify-center rounded-full bg-muted">
        <BanknoteIcon className="size-7" />
      </span>
      {preparingMessageKey !== null ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircleIcon className="animate-spin" />
          {t(preparingMessageKey)}
        </p>
      ) : cashRegisterAccountId === null ||
        cashRegisterAccountId === undefined ? (
        <p className="max-w-72 text-balance text-sm text-muted-foreground">
          {t("paymentWait.cashPaid.unavailable")}
        </p>
      ) : (
        <>
          <p className="text-lg font-semibold tracking-tight">
            {t("paymentWait.cashPaid.prompt")}
          </p>
          {roundedAmount === amount ? null : (
            <div className="flex flex-col gap-1">
              <p className="text-3xl font-semibold tracking-tight tabular-nums">
                {formatMoney({ value: roundedAmount, currency }, locale)}
              </p>
              <p className="text-sm text-muted-foreground">
                {t("paymentWait.cashPaid.rounded", {
                  amount: formatMoney({ value: amount, currency }, locale),
                })}
              </p>
            </div>
          )}
        </>
      )}
    </PaymentBoxCard>
  )
}
