import { documentPrintout } from "@payky/app-shared/document-printout"
import { documentImageQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import { documentImageOf } from "@payky/core/modules/legal-entity/legal-entity-utils"
import { documentPrintRows } from "@payky/core/modules/tax-document/tax-document-print-rows"
import type { IssuedDocument } from "@payky/core/modules/tax-document/tax-document-utils"
import { useRef, useState } from "react"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useToast } from "../../hooks/use-toast.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import { handOutDocumentPrintout } from "../../platform/hand-out-document-printout"

export interface DocumentHandOut {
  readonly isHandingOut: boolean
  readonly handOut: (issued: IssuedDocument) => Promise<void>
}

export function useHandOutDocument(): DocumentHandOut {
  const { t } = useTranslation()
  const toast = useToast()
  const [accountImage] = useEvoluQuery(documentImageQuery).data
  const [isHandingOut, setIsHandingOut] = useState(false)
  const handOutInFlight = useRef(false)

  return {
    isHandingOut,
    handOut: async (issued) => {
      if (handOutInFlight.current) return
      handOutInFlight.current = true
      setIsHandingOut(true)
      try {
        const handedOut = await handOutDocumentPrintout(
          documentPrintout(
            documentPrintRows(
              issued.content,
              issued.eetCode,
              documentImageOf(accountImage)
            )
          ),
          issued.content.number
        )
        if (!handedOut) toast.error(t("paymentDetail.taxDocument.shareFailed"))
      } finally {
        handOutInFlight.current = false
        setIsHandingOut(false)
      }
    },
  }
}
