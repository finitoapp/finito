import { createPaymentErrorKeys } from "@payky/app-shared/bill-checkout"
import type { BillId } from "@payky/core/modules/bill/bill-types"
import { createPreparedPayment } from "@payky/core/modules/payment/payment-preparation-actions"
import { calculatePaymentBaseAmount } from "@payky/core/modules/payment/payment-tip-utils"
import {
  type FiatCurrency,
  type NonNegativeInteger,
  PositiveInteger,
} from "@payky/core/modules/shared/schema"
import { useNavigate } from "@tanstack/react-router"
import { useStore } from "jotai"
import { useCallback } from "react"
import { accountAtom } from "@/atoms/account.ts"
import {
  generalItemOfKeypadSaleAtom,
  terminalAmountInputAtom,
} from "@/atoms/terminal-amount.ts"
import { useConsole } from "@/hooks/use-console.ts"
import { useRunToast } from "@/hooks/use-run-toast.ts"
import { isCardTerminalLinked } from "@/platform/switchio.ts"

/**
 * Prepares a payment and navigates to it. Failure is logged and toasted here
 * rather than signalled back: all three callers wanted the same toast, so the
 * boolean bought nothing and a fourth caller forgetting to check it would have
 * failed silently.
 *
 * A payment without a bill charges what home's keypad holds (directly or
 * through the tip screen), so creating one clears that amount for the next
 * customer; until then it survives leaving home.
 *
 * `fromTipScreen` replaces the tip screen in history instead of stacking
 * the payment on it: back from the payment must not land on a tip screen,
 * where one tap creates a second payment beside the pending one. The bill,
 * home's keypad, show a pending payment instead of charging again.
 */
export function useCreateTerminalPayment() {
  const runToast = useRunToast()
  const console = useConsole()
  const navigate = useNavigate()
  const jotaiStore = useStore()

  return useCallback(
    async ({
      amount,
      currency,
      tipAmount,
      billId = null,
      fromTipScreen = false,
    }: {
      readonly amount: NonNegativeInteger
      readonly currency: FiatCurrency
      readonly tipAmount: NonNegativeInteger
      readonly billId?: BillId | null
      readonly fromTipScreen?: boolean
    }): Promise<void> => {
      const { device } = await jotaiStore.get(accountAtom)

      await runToast(async (run) => {
        // The one general item asked for at the keypad sold all the goods.
        const generalItem = jotaiStore.get(generalItemOfKeypadSaleAtom)
        const goods = calculatePaymentBaseAmount({ amount, tipAmount })
        const result = await run(
          createPreparedPayment({
            deviceId: device.id,
            billId,
            tableId: null,
            amount,
            currency,
            tipAmount,
            canceledAt: null,
            keypadLines:
              billId === null && generalItem !== null && goods > 0
                ? [
                    {
                      kind: "builtIn",
                      ...generalItem,
                      amount: PositiveInteger(goods),
                    },
                  ]
                : [],
            cardTerminalLinked: isCardTerminalLinked(),
          })
        )

        if (!result.ok) {
          console.error("Failed to create prepared payment", result.error)
          return createPaymentErrorKeys[result.error.type]
        }

        if (billId === null) {
          jotaiStore.set(terminalAmountInputAtom, "")
          jotaiStore.set(generalItemOfKeypadSaleAtom, null)
        }
        await navigate({
          to: "/payment/$paymentId",
          params: {
            paymentId: result.value,
          },
          replace: fromTipScreen,
        })
      })
    },
    [console, jotaiStore, navigate, runToast]
  )
}
