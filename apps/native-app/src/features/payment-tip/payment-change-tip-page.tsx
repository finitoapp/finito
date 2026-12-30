import { sqliteTrue } from "@evolu/common"
import { changePaymentTipErrorKeys } from "@payky/app-shared/bill-checkout"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { readTipEntrySettings } from "@payky/core/modules/app-settings/app-settings-tips"
import { changePaymentTip } from "@payky/core/modules/payment/payment-actions"
import {
  paymentByIdQuery,
  paymentClaimsQuery,
} from "@payky/core/modules/payment/payment-queries"
import { calculatePaymentBaseAmount } from "@payky/core/modules/payment/payment-tip-utils"
import { PaymentId } from "@payky/core/modules/payment/payment-types"
import type { NonNegativeInteger } from "@payky/core/modules/shared/schema"
import { Redirect, router, useLocalSearchParams } from "expo-router"
import { useAtomValue } from "jotai"
import { useEffect, useMemo } from "react"
import { YStack } from "tamagui"
import { accountAtom } from "../../atoms/account.ts"
import { FadeHeader, goBack } from "../../components/fade-header.tsx"
import { RouteMessage } from "../../components/route-message.tsx"
import { Screen } from "../../components/screen.tsx"
import { nativeConsole } from "../../core/native-runtime.ts"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { usePreloadPaymentWait } from "../../hooks/use-preload-payment-wait.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import { isSwitchioSupported } from "../../platform/switchio.ts"
import { PaymentStaffTipForm } from "./payment-staff-tip.tsx"

/**
 * Changes the tip of a payment that waits for money, opened from its screen
 * (payment/0049). Finito only. The staff type the total the customer pays
 * even while the customer picks the tip in the tip step: the customer has
 * just told them. Back leaves the payment as it was; a total charges
 * another payment in its place (`changePaymentTip`), whose screen replaces
 * the old one's and opens on the same `method`.
 */
export function PaymentChangeTipPage() {
  const { t } = useTranslation()
  const { paymentId, method } = useLocalSearchParams<{
    paymentId?: string
    method?: string
  }>()
  const parsed = PaymentId.safeParse(paymentId)
  if (!parsed.success)
    return <RouteMessage>{t("paymentTip.invalidLink")}</RouteMessage>
  return <PaymentChangeTip paymentId={parsed.data} method={method} />
}

function PaymentChangeTip({
  paymentId,
  method,
}: {
  readonly paymentId: PaymentId
  readonly method: string | undefined
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const preloadPaymentWait = usePreloadPaymentWait()
  const { device } = useAtomValue(accountAtom)
  usePreloadEvoluQueries(
    useMemo(
      () => [
        paymentByIdQuery(paymentId),
        paymentClaimsQuery(paymentId),
        settingsQuery,
      ],
      [paymentId]
    )
  )
  const [payment] = useEvoluQuery(paymentByIdQuery(paymentId)).data
  const [settings] = useEvoluQuery(settingsQuery).data
  // Money that arrives while staff type ends the change: the payment's screen
  // underneath shows Paid.
  const paid = useEvoluQuery(paymentClaimsQuery(paymentId)).data.length > 0
  useEffect(() => {
    if (paid) goBack()
  }, [paid])

  if (payment === undefined)
    return <RouteMessage>{t("paymentWait.notFound")}</RouteMessage>
  if (settings === undefined) return null
  // Tips switched off: nothing to change, as in the tip step.
  if (settings.tipsEnabled !== sqliteTrue) return <Redirect href="/" />
  const { roundUpEnabled, confirmAbovePercent } = readTipEntrySettings(settings)

  const change = (tipAmount: NonNegativeInteger) =>
    runToast(async (run) => {
      const result = await run(
        changePaymentTip({
          paymentId,
          tipAmount,
          deviceId: device.id,
          cardTerminalLinked: isSwitchioSupported(),
        })
      )
      if (!result.ok) {
        nativeConsole.error("Failed to change the tip", result.error)
        return changePaymentTipErrorKeys[result.error.type]
      }
      preloadPaymentWait(result.value)
      router.dismissTo({
        pathname: "/payment/[paymentId]",
        params: {
          paymentId: result.value,
          ...(method === undefined ? {} : { method }),
        },
      })
    })

  return (
    <Screen>
      <FadeHeader title={t("paymentTip.change.title")} />
      <YStack flex={1}>
        <PaymentStaffTipForm
          amount={calculatePaymentBaseAmount(payment)}
          currency={payment.currency}
          roundUpEnabled={roundUpEnabled}
          confirmAbovePercent={confirmAbovePercent}
          current={payment}
          onCharge={({ tipAmount }) => change(tipAmount)}
        />
      </YStack>
    </Screen>
  )
}
