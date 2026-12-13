import {
  type ReceiptPrinter,
  receiptPrinterOf,
  receiptPrinterQuery,
} from "@payky/core/evolu/device-account"
import { NonEmptyString255 } from "@payky/core/modules/shared/schema"
import { useDeviceEvoluQuery } from "../../../hooks/use-evolu-query.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import {
  receiptPrinterChoice,
  withBuiltInPrinter,
} from "../../../platform/receipt-printer.ts"

export function useReceiptPrinter(): ReceiptPrinter | null {
  const { t } = useTranslation()
  const stored = withBuiltInPrinter(
    receiptPrinterOf(useDeviceEvoluQuery(receiptPrinterQuery).data[0]),
    NonEmptyString255(t("settings.receiptPrinter.builtIn"))
  )
  const browserGaveItNoName =
    stored !== null &&
    stored.name === stored.address &&
    receiptPrinterChoice() === "browserPicker"
  return browserGaveItNoName
    ? {
        ...stored,
        name: NonEmptyString255(t("settings.receiptPrinter.browserPrinter")),
      }
    : stored
}
