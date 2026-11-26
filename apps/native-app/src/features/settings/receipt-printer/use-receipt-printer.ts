import {
  type ReceiptPrinter,
  receiptPrinterOf,
  receiptPrinterQuery,
} from "@payky/core/evolu/device-account"
import { NonEmptyString255 } from "@payky/core/modules/shared/schema"
import { useDeviceEvoluQuery } from "../../../hooks/use-evolu-query.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { receiptPrinterChoice } from "../../../platform/receipt-printer.ts"

export function useReceiptPrinter(): ReceiptPrinter | null {
  const { t } = useTranslation()
  const stored = receiptPrinterOf(
    useDeviceEvoluQuery(receiptPrinterQuery).data[0]
  )
  return stored !== null && receiptPrinterChoice() === "browserPicker"
    ? {
        ...stored,
        name: NonEmptyString255(t("settings.receiptPrinter.browserPrinter")),
      }
    : stored
}
