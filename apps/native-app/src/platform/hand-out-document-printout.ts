import {
  type DocumentPrintout,
  documentPrintoutHtml,
} from "@payky/app-shared/document-printout"
import { File } from "expo-file-system"
import { printToFileAsync } from "expo-print"
import { z } from "zod"
import { shareFile } from "./share-file"

const pointsPerMm = 72 / 25.4

const printedPdf = async (
  printout: DocumentPrintout
): Promise<Uint8Array | null> => {
  const pdf = await printToFileAsync({
    html: documentPrintoutHtml(printout),
    width: Math.round(printout.widthMm * pointsPerMm),
    height: Math.ceil(printout.heightMm * pointsPerMm),
    textZoom: 100,
    base64: true,
  })
  try {
    return pdf.base64 === undefined
      ? null
      : z.util.base64ToUint8Array(pdf.base64)
  } finally {
    new File(pdf.uri).delete()
  }
}

export const handOutDocumentPrintout = async (
  printout: DocumentPrintout,
  number: string
): Promise<boolean> => {
  try {
    const bytes = await printedPdf(printout)
    if (bytes === null) return false
    const outcome = await shareFile({
      filename: `${number}.pdf`,
      mimeType: "application/pdf",
      bytes,
    })
    return outcome === "handedOff"
  } catch {
    return false
  }
}
