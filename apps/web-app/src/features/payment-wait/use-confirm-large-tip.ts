import { numberFormat } from "@payky/app-shared/number-format"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { defaultTipConfirmAbovePercent } from "@payky/core/modules/app-settings/app-settings-tips"
import {
  calculateTipPercentage,
  isTipAboveConfirmLimit,
} from "@payky/core/modules/payment/payment-tip-utils"
import type {
  FiatCurrency,
  NonNegativeInteger,
} from "@payky/core/modules/shared/schema"
import { useConfirmDialog } from "@/hooks/use-confirm-dialog.ts"
import { useEvoluQuery } from "@/hooks/use-evolu-query.ts"
import { useLocale } from "@/hooks/use-locale.ts"
import { useTranslation } from "@/hooks/use-translation.ts"
import { formatMoney } from "@/lib/format-utils.ts"

export function useConfirmLargeTip() {
  const { t } = useTranslation()
  const locale = useLocale()
  const confirm = useConfirmDialog()
  const [settings] = useEvoluQuery(settingsQuery).data

  return async ({
    goodsAmount,
    tipAmount,
    currency,
    action,
  }: {
    readonly goodsAmount: NonNegativeInteger
    readonly tipAmount: NonNegativeInteger
    readonly currency: FiatCurrency
    readonly action: string
  }): Promise<boolean> => {
    const isLargeTip = isTipAboveConfirmLimit({
      amount: goodsAmount,
      tipAmount,
      percent:
        settings?.tipConfirmAbovePercent ?? defaultTipConfirmAbovePercent,
    })
    if (!isLargeTip) return true
    return confirm({
      title: action,
      description: t("paymentTip.staff.confirm.description", {
        tip: formatMoney({ value: tipAmount, currency }, locale),
        share: t("settings.tips.percentages.value", {
          value: numberFormat(locale, { maximumFractionDigits: 0 }).format(
            calculateTipPercentage({ amount: goodsAmount, tipAmount }) ?? 0
          ),
        }),
      }),
      confirmLabel: action,
      cancelLabel: t("paymentTip.staff.confirm.cancel"),
    })
  }
}
