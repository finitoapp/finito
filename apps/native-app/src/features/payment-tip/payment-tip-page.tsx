import { sqliteTrue } from "@evolu/common"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import {
  parseTipFixedAmounts,
  parseTipPercentages,
  readTipEntrySettings,
} from "@payky/core/modules/app-settings/app-settings-tips"
import type { BillId } from "@payky/core/modules/bill/bill-types"
import { calculatePaymentAmounts } from "@payky/core/modules/payment/payment-tip-utils"
import type {
  FiatCurrency,
  NonNegativeInteger,
} from "@payky/core/modules/shared/schema"
import { Redirect, router, useLocalSearchParams } from "expo-router"
import { useRef, useState } from "react"
import { YStack } from "tamagui"
import { FadeHeader } from "../../components/fade-header.tsx"
import { RouteMessage } from "../../components/route-message.tsx"
import { Screen } from "../../components/screen.tsx"
import { useCreateTerminalPayment } from "../../hooks/use-create-terminal-payment.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import { TipChoices } from "../shared/tip-choices.tsx"
import { PaymentStaffTipForm } from "./payment-staff-tip.tsx"
import { parseTipSearch } from "./tip-search.ts"

/**
 * Web's tip step: the order total, preset tips, custom tip or none. While
 * the staff type the tip (payment/0036), the total the customer pays instead
 * (`PaymentStaffTipForm`), which web does not offer yet.
 */
export function PaymentTipPage() {
  const { t } = useTranslation()
  const params = useLocalSearchParams()
  const search = parseTipSearch(params)
  const [settings] = useEvoluQuery(settingsQuery).data
  const createTerminalPayment = useCreateTerminalPayment()

  if (search === null)
    return <RouteMessage>{t("paymentTip.invalidLink")}</RouteMessage>
  if (settings === undefined) return null
  // Tips switched off: nothing to choose, back to the keypad (as web).
  if (settings.tipsEnabled !== sqliteTrue) return <Redirect href="/" />

  const entry = readTipEntrySettings(settings)
  if (entry.entry === "staff")
    return (
      <Screen>
        <FadeHeader title={t("paymentTip.staff.title")} />
        <YStack flex={1}>
          <PaymentStaffTipForm
            amount={search.amount}
            currency={search.currency}
            roundUpEnabled={entry.roundUpEnabled}
            confirmAbovePercent={entry.confirmAbovePercent}
            onCharge={(amounts) =>
              createTerminalPayment({
                ...amounts,
                currency: search.currency,
                billId: search.billId,
                fromTipScreen: true,
              })
            }
          />
        </YStack>
      </Screen>
    )

  return (
    <PaymentTipForm
      {...search}
      fixedAmounts={parseTipFixedAmounts(settings.presetTipFixedAmountsJson)}
      percentages={parseTipPercentages(settings.presetTipPercentagesJson)}
    />
  )
}

/**
 * Web's `PaymentTipForm`: the order total and the presets, custom tip and
 * no tip (`TipChoices`, which the tips settings preview too); the custom tip
 * has a keypad screen of its own (`PaymentCustomTipPage`).
 */
function PaymentTipForm({
  amount,
  currency,
  billId,
  fixedAmounts,
  percentages,
}: {
  readonly amount: NonNegativeInteger
  readonly currency: FiatCurrency
  readonly billId: BillId | null
  readonly fixedAmounts: ReadonlyArray<number>
  readonly percentages: ReadonlyArray<number>
}) {
  const { t } = useTranslation()
  const createTerminalPayment = useCreateTerminalPayment()
  const [pending, setPending] = useState(false)
  const pendingRef = useRef(false)

  // One tap confirms: the ref closes the window before `pending` re-renders,
  // so a double tap cannot create two payments.
  const confirm = async (tipAmount: NonNegativeInteger) => {
    if (pendingRef.current) return
    pendingRef.current = true
    setPending(true)
    try {
      await createTerminalPayment({
        ...calculatePaymentAmounts({ amount, tipAmount }),
        currency,
        billId,
        fromTipScreen: true,
      })
    } finally {
      pendingRef.current = false
      setPending(false)
    }
  }

  return (
    <Screen>
      <FadeHeader title={t("paymentTip.orderTotal")} />
      <TipChoices
        titleInBar
        amount={amount}
        currency={currency}
        fixedAmounts={fixedAmounts}
        percentages={percentages}
        disabled={pending}
        onTip={(tipAmount) => void confirm(tipAmount)}
        onCustom={() =>
          // Replaces this screen, so the payment then replaces both.
          router.replace({
            pathname: "/payment/custom-tip",
            params: {
              amount: String(amount),
              currency,
              ...(billId === null ? {} : { billId }),
            },
          })
        }
      />
    </Screen>
  )
}
