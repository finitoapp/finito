import { pinPromptQueueAtom } from "@payky/app-shared/access-state"
import type { FiatCurrency } from "@payky/core/modules/shared/schema"
import { useFocusEffect } from "expo-router"
import { type PrimitiveAtom, useAtomValue, useStore } from "jotai"
import { useCallback, useEffectEvent } from "react"
import { routeLockedAtom } from "../../atoms/route-locked.ts"
import { useIsConfirmOpen } from "../../hooks/use-is-confirm-open.ts"
import { addHardwareKeyListener } from "../../platform/hardware-keys"
import type { DescribeKeypadInput } from "./amount-keypad.tsx"
import { initialKeypadKeyboardState, readKeypadKey } from "./keypad-keyboard.ts"

/**
 * Types the keypad amount on a physical keyboard, as web's
 * `AmountKeypad` does: a counter terminal often has one attached.
 * Enter charges what the Charge button would (`describe`: an empty amount
 * the keypad stands at, nothing while the button is off), reading the
 * amount from the atom when the key comes (`useStore().get`), so the
 * keypad still re-renders only its display. Keys
 * typed into a text field, while a confirmation is up or a charge is
 * pending, or while another screen is on top are not the keypad's; the
 * last through `useFocusEffect`, so covering the keypad does not render it
 * again. A scan's burst is undone rather than typed (`readKeypadKey`).
 */
export function useKeypadKeyboard({
  amountInputAtom,
  currency,
  pending,
  describe,
  onCharge,
  paused = false,
}: {
  readonly amountInputAtom: PrimitiveAtom<string>
  readonly currency: FiatCurrency
  readonly pending: boolean
  readonly describe: DescribeKeypadInput
  readonly onCharge: (minor: number) => void
  /** A sheet of the screen's own over the keypad takes the keys. */
  readonly paused?: boolean
}) {
  const store = useStore()
  // A PIN prompt over the keypad, or the gate's PIN screen over home, takes
  // the digits; they must not show here, and Enter must not charge them.
  const pinPromptOpen = useAtomValue(pinPromptQueueAtom).length > 0
  const routeLocked = useAtomValue(routeLockedAtom) === true
  const confirmOpen =
    useIsConfirmOpen() || pinPromptOpen || routeLocked || paused
  const charge = useEffectEvent(onCharge)
  const isPending = useEffectEvent(() => pending)
  const describeInput = useEffectEvent(describe)

  useFocusEffect(
    useCallback(() => {
      if (confirmOpen) return

      let state = initialKeypadKeyboardState
      return addHardwareKeyListener((event) => {
        if (event.inTextField || isPending()) return

        const amount = store.get(amountInputAtom)
        const result = readKeypadKey(state, event, amount, currency)
        state = result.state
        if (!result.handled) return

        event.preventDefault()
        if (result.amount !== amount) store.set(amountInputAtom, result.amount)
        if (!result.charge) return
        const submit = describeInput(result.amount)
        if (submit.amount !== null && !submit.disabled) charge(submit.amount)
      })
    }, [amountInputAtom, confirmOpen, currency, store])
  )
}
