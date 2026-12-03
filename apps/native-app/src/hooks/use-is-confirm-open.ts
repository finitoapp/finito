import { taxRatePromptQueueAtom } from "@payky/app-shared/tax-rate-prompt"
import { useAtomValue } from "jotai"
import { confirmQueueAtom } from "../atoms/confirm.ts"

/** Whether a confirmation is on screen, as web's `useIsConfirmDialogOpen`. */
export const useIsConfirmOpen = (): boolean => {
  const confirming = useAtomValue(confirmQueueAtom).length > 0
  const askingTaxRate = useAtomValue(taxRatePromptQueueAtom).length > 0
  return confirming || askingTaxRate
}
