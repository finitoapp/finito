import {
  receiptPrinterOf,
  receiptPrinterQuery,
} from "@payky/core/evolu/device-account"
import { encodePrint } from "@payky/core/integrations/escpos/escpos-encoder"
import { documentPrintRows } from "@payky/core/modules/tax-document/tax-document-print-rows"
import type { IssuedDocument } from "@payky/core/modules/tax-document/tax-document-utils"
import { useRef, useState } from "react"
import { useDeviceEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useFeatureEnabled } from "../../hooks/use-feature-enabled.ts"
import { useToast } from "../../hooks/use-toast.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import { printOnReceiptPrinter } from "../../platform/receipt-printer.ts"

export interface DocumentPrint {
  readonly isPrinting: boolean
  readonly print: (issued: IssuedDocument) => Promise<void>
}

export function usePrintDocument(): DocumentPrint | null {
  const { t } = useTranslation()
  const toast = useToast()
  const [isPrinting, setIsPrinting] = useState(false)
  const printInFlight = useRef(false)
  const isFeatureOn = useFeatureEnabled("receiptPrinterEnabled")
  const printer = receiptPrinterOf(
    useDeviceEvoluQuery(receiptPrinterQuery).data[0]
  )

  if (!isFeatureOn || printer === null) return null

  return {
    isPrinting,
    print: async (issued) => {
      if (printInFlight.current) return
      printInFlight.current = true
      setIsPrinting(true)
      const printed = await printOnReceiptPrinter(
        printer.address,
        encodePrint([
          {
            charset: printer.charset,
            rows: documentPrintRows(issued.content, issued.eetCode),
          },
        ])
      )
      printInFlight.current = false
      setIsPrinting(false)
      if (!printed.ok) {
        toast.error(t("paymentDetail.taxDocument.printFailed"))
      } else if (printed.value === "printed") {
        toast.success(t("paymentDetail.taxDocument.printSent"))
      }
    },
  }
}
