import {
  receiptPrinterOf,
  receiptPrinterQuery,
} from "@payky/core/evolu/device-account"
import { documentImageQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import { documentImageOf } from "@payky/core/modules/legal-entity/legal-entity-utils"
import { NonEmptyString255 } from "@payky/core/modules/shared/schema"
import { documentPrintRows } from "@payky/core/modules/tax-document/tax-document-print-rows"
import type { IssuedDocument } from "@payky/core/modules/tax-document/tax-document-utils"
import { useAtomValue } from "jotai"
import { useRef, useState } from "react"
import { evoluAtom } from "../../atoms/evolu.ts"
import { useDeviceEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useToast } from "../../hooks/use-toast.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import {
  printOnReceiptPrinter,
  withBuiltInPrinter,
} from "../../platform/receipt-printer.ts"

export interface DocumentPrint {
  readonly isPrinting: boolean
  readonly print: (issued: IssuedDocument) => Promise<void>
}

export function usePrintDocument(): DocumentPrint | null {
  const { t } = useTranslation()
  const toast = useToast()
  const [isPrinting, setIsPrinting] = useState(false)
  const printInFlight = useRef(false)
  const evolu = useAtomValue(evoluAtom)
  const printer = withBuiltInPrinter(
    receiptPrinterOf(useDeviceEvoluQuery(receiptPrinterQuery).data[0]),
    NonEmptyString255(t("settings.receiptPrinter.builtIn"))
  )

  if (printer === null) return null

  return {
    isPrinting,
    print: async (issued) => {
      if (printInFlight.current) return
      printInFlight.current = true
      setIsPrinting(true)
      try {
        const [accountImage] = await evolu.loadQuery(documentImageQuery)
        const printed = await printOnReceiptPrinter(printer.address, [
          {
            charset: printer.charset,
            rows: documentPrintRows(
              issued.content,
              issued.eetCode,
              documentImageOf(accountImage)
            ),
          },
        ])
        if (!printed.ok) {
          toast.error(t("paymentDetail.taxDocument.printFailed"))
        } else if (printed.value === "printed") {
          toast.success(t("paymentDetail.taxDocument.printSent"))
        }
      } finally {
        printInFlight.current = false
        setIsPrinting(false)
      }
    },
  }
}
