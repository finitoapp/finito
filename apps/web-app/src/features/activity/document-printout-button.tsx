import { Capacitor } from "@capacitor/core"
import {
  type DocumentPrintout,
  documentPrintout,
  documentPrintoutInTheApp,
  documentPrintoutInTheAppId,
} from "@payky/app-shared/document-printout"
import { useEetSending } from "@payky/app-shared/use-eet-sending"
import { documentImageQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import { documentImageOf } from "@payky/core/modules/legal-entity/legal-entity-utils"
import { documentPrintRows } from "@payky/core/modules/tax-document/tax-document-print-rows"
import type { IssuedDocument } from "@payky/core/modules/tax-document/tax-document-utils"
import { Button } from "@/components/ui/button.tsx"
import { useEvoluQuery } from "@/hooks/use-evolu-query.ts"
import { useTranslation } from "@/hooks/use-translation.ts"

const printInTheBrowser = (printout: DocumentPrintout): void => {
  document.getElementById(documentPrintoutInTheAppId)?.remove()
  const printed = document.createElement("div")
  printed.id = documentPrintoutInTheAppId
  printed.innerHTML = documentPrintoutInTheApp(printout)
  document.body.append(printed)
  window.addEventListener("afterprint", () => printed.remove(), { once: true })
  window.print()
}

export function DocumentPrintoutButton({
  issued,
}: {
  readonly issued: IssuedDocument
}) {
  const { t } = useTranslation()
  const [accountImage] = useEvoluQuery(documentImageQuery).data
  const sending = useEetSending(issued.eet)

  if (Capacitor.isNativePlatform()) return null

  return (
    <Button
      variant="outline"
      disabled={sending}
      onClick={() =>
        printInTheBrowser(
          documentPrintout(
            documentPrintRows(
              issued.content,
              issued.eet,
              documentImageOf(accountImage)
            )
          )
        )
      }
    >
      {t(
        sending
          ? "paymentDetail.taxDocument.sendingToEet"
          : "paymentDetail.taxDocument.printInBrowser"
      )}
    </Button>
  )
}
