import {
  type DocumentPrintout,
  documentPrintoutInTheApp,
  documentPrintoutInTheAppId,
} from "@payky/app-shared/document-printout"

export const handOutDocumentPrintout = async (
  printout: DocumentPrintout
): Promise<boolean> => {
  document.getElementById(documentPrintoutInTheAppId)?.remove()
  const printed = document.createElement("div")
  printed.id = documentPrintoutInTheAppId
  printed.innerHTML = documentPrintoutInTheApp(printout)
  document.body.append(printed)
  window.addEventListener("afterprint", () => printed.remove(), { once: true })
  window.print()
  return true
}
