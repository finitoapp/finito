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
import { Keyboard } from "react-native"
import { useConfirm } from "../../hooks/use-confirm.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"

/** A tip's share of the order, as "11 %", in whole percent. */
export const useFormatShare = () => {
  const { t } = useTranslation()
  const locale = useLocale()
  return (amount: NonNegativeInteger, tipAmount: NonNegativeInteger) =>
    t("settings.tips.percentages.value", {
      value: numberFormat(locale, { maximumFractionDigits: 0 }).format(
        calculateTipPercentage({ amount, tipAmount }) ?? 0
      ),
    })
}

export function useConfirmLargeTip() {
  const { t } = useTranslation()
  const locale = useLocale()
  const confirm = useConfirm()
  const formatShare = useFormatShare()
  const [settings] = useEvoluQuery(settingsQuery).data

  return async ({
    goodsAmount,
    tipAmount,
    currency,
    title,
    confirmLabel,
  }: {
    readonly goodsAmount: NonNegativeInteger
    readonly tipAmount: NonNegativeInteger
    readonly currency: FiatCurrency
    readonly title: string
    readonly confirmLabel: string
  }): Promise<boolean> => {
    const isLargeTip = isTipAboveConfirmLimit({
      amount: goodsAmount,
      tipAmount,
      percent:
        settings?.tipConfirmAbovePercent ?? defaultTipConfirmAbovePercent,
    })
    if (!isLargeTip) return true
    Keyboard.dismiss()
    return confirm({
      title,
      description: t("paymentTip.staff.confirm.description", {
        tip: formatMoney({ value: tipAmount, currency }, locale),
        share: formatShare(goodsAmount, tipAmount),
      }),
      confirmLabel,
      cancelLabel: t("paymentTip.staff.confirm.cancel"),
    })
  }
}
