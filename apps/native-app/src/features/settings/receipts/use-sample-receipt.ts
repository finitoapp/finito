import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import type { DocumentFooter } from "@payky/core/modules/app-settings/app-settings-types"
import { documentShowsEetCode } from "@payky/core/modules/app-settings/app-settings-utils"
import { establishmentQuery } from "@payky/core/modules/establishment/establishment-queries"
import {
  documentImageQuery,
  legalEntityQuery,
} from "@payky/core/modules/legal-entity/legal-entity-queries"
import { documentImageOf } from "@payky/core/modules/legal-entity/legal-entity-utils"
import { numberingCodesQuery } from "@payky/core/modules/numbering-code/numbering-code-queries"
import type { PrintRow } from "@payky/core/modules/shared/print-rows"
import { defaultTaxDocumentNumberFormat } from "@payky/core/modules/tax-document/tax-document-number-utils"
import { documentPrintRows } from "@payky/core/modules/tax-document/tax-document-print-rows"
import { taxDocumentNumberSeriesQuery } from "@payky/core/modules/tax-document/tax-document-queries"
import {
  sampleDocument,
  sampleEetCode,
} from "@payky/core/modules/tax-document/tax-document-sample"
import { useMemo, useState } from "react"
import { useEvoluQuery } from "../../../hooks/use-evolu-query.ts"
import { useNumberingCode } from "../../shared/use-numbering-code.ts"

/** What `useSampleReceipt` reads, for a screen to preload with its own. */
export const sampleReceiptQueries = [
  legalEntityQuery,
  settingsQuery,
  establishmentQuery,
  documentImageQuery,
  numberingCodesQuery,
  taxDocumentNumberSeriesQuery,
]

/**
 * The rows of the merchant's next document as it prints (`sampleDocument`,
 * tax-document/0025), dated when the screen opened and numbered in this
 * device's series in the account's format (tax-document/0026); null while
 * the identity is incomplete. `footer` stands in for the stored one, as
 * the footer's screen previews its draft. A sample POK shows while
 * documents show theirs (tax-document/0036).
 */
export function useSampleReceipt(options?: {
  readonly footer?: DocumentFooter | null
}): ReadonlyArray<PrintRow> | null {
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const [settings] = useEvoluQuery(settingsQuery).data
  const [establishment] = useEvoluQuery(establishmentQuery).data
  const [storedImage] = useEvoluQuery(documentImageQuery).data
  const codes = useEvoluQuery(numberingCodesQuery).data
  const [storedFormat] = useEvoluQuery(taxDocumentNumberSeriesQuery).data
  const [issuedAt] = useState(() => new Date())
  const codeIndex = useNumberingCode(codes)
  const footer =
    options?.footer === undefined
      ? (settings?.documentFooter ?? null)
      : options.footer
  const format = storedFormat ?? defaultTaxDocumentNumberFormat
  const showsEetCode = documentShowsEetCode(settings)

  return useMemo(() => {
    if (legalEntity === undefined) return null
    const sample = sampleDocument({
      identity: legalEntity,
      establishment,
      footer,
      issuedAt,
      codeIndex,
      format,
    })
    return sample === null
      ? null
      : documentPrintRows(
          sample,
          showsEetCode
            ? { type: "confirmed", pok: sampleEetCode }
            : { type: "none" },
          documentImageOf(storedImage)
        )
  }, [
    legalEntity,
    establishment,
    footer,
    issuedAt,
    storedImage,
    codeIndex,
    format,
    showsEetCode,
  ])
}
