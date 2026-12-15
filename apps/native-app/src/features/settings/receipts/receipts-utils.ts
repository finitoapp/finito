import { sqliteTrue } from "@evolu/common"
import type { AresPremisesAddress } from "@payky/core/integrations/ares/ares-client"
import {
  RECEIPT_LINE_WIDTH,
  separatorLine,
  wrapPrintLine,
} from "@payky/core/integrations/escpos/escpos-encoder"
import type { EstablishmentRow } from "@payky/core/modules/establishment/establishment"
import { establishmentAddressOf } from "@payky/core/modules/establishment/establishment-utils"
import type { LegalEntityRow } from "@payky/core/modules/legal-entity/legal-entity"
import {
  missingIdentityValues,
  type RequiredIdentityValue,
} from "@payky/core/modules/legal-entity/legal-entity-utils"
import { isSamePostalAddress } from "@payky/core/modules/shared/postal-address"
import type { PrintRaster } from "@payky/core/modules/shared/print-raster"
import type { PrintRow } from "@payky/core/modules/shared/print-rows"
import { NonEmptyString255Schema } from "@payky/core/modules/shared/schema"

/**
 * What turning the documents switch on Receipts does (settings/0011): off
 * switches them off, on switches them on while the identity is complete
 * and opens the setup wizard while it is not.
 */
export const documentsSwitchStep = (
  legalEntity:
    | Pick<LegalEntityRow, RequiredIdentityValue | "vatPayer">
    | undefined,
  on: boolean
): "switchOff" | "switchOn" | "wizard" => {
  if (!on) return "switchOff"
  return missingIdentityValues(legalEntity).length > 0 ? "wizard" : "switchOn"
}

type AddressParts = Pick<
  EstablishmentRow,
  "addressLine" | "city" | "postalCode"
>

/**
 * The wizard's premises (settings/0011): at the sídlo and not printed, one
 * of ARES's premises by its place in `premisesOffered`, or another address
 * typed in.
 */
export type PremisesChoice = "seat" | "other" | `ares:${number}`

/** ARES's premises apart from the sídlo, which "seat" already stands for. */
export const premisesOffered = (
  premises: ReadonlyArray<AresPremisesAddress>,
  seat: AddressParts | undefined
): ReadonlyArray<AresPremisesAddress> => {
  const registered = establishmentAddressOf(seat)
  return registered === null
    ? premises
    : premises.filter((address) => !isSamePostalAddress(address, registered))
}

/**
 * The choice the wizard opens with: the premises printed now, picked from
 * ARES's when it is one of them, else the sídlo, since a document names
 * no premises by default (business-identity/0007).
 */
export const initialPremisesChoice = (
  establishment:
    | (AddressParts & Pick<EstablishmentRow, "printOnDocuments">)
    | undefined,
  offered: ReadonlyArray<AresPremisesAddress>
): PremisesChoice => {
  if (establishment?.printOnDocuments !== sqliteTrue) return "seat"
  const printed = establishmentAddressOf(establishment)
  if (printed === null) return "other"
  const index = offered.findIndex((address) =>
    isSamePostalAddress(address, printed)
  )
  return index === -1 ? "other" : `ares:${index}`
}

/**
 * What switching documents on in the wizard saves for the premises: an
 * address printed, printing off for the sídlo, or nothing while another
 * address misses a part.
 */
export const premisesToSave = (
  choice: PremisesChoice,
  offered: ReadonlyArray<AresPremisesAddress>,
  typed: {
    readonly addressLine: string
    readonly city: string
    readonly postalCode: string
  }
):
  | { readonly type: "print"; readonly address: AresPremisesAddress }
  | { readonly type: "off" }
  | { readonly type: "incomplete" } => {
  if (choice === "seat") return { type: "off" }
  if (choice === "other") {
    const addressLine = NonEmptyString255Schema.safeParse(typed.addressLine)
    const city = NonEmptyString255Schema.safeParse(typed.city)
    const postalCode = NonEmptyString255Schema.safeParse(typed.postalCode)
    return addressLine.success && city.success && postalCode.success
      ? {
          type: "print",
          address: {
            addressLine: addressLine.data,
            city: city.data,
            postalCode: postalCode.data,
          },
        }
      : { type: "incomplete" }
  }
  const address = offered[Number(choice.slice("ares:".length))]
  return address === undefined
    ? { type: "incomplete" }
    : { type: "print", address }
}

/** A line of the receipt preview, as wide as the paper (32 characters). */
export type PaperLine =
  | {
      readonly type: "text"
      readonly text: string
      readonly bold: boolean
      readonly large: boolean
    }
  | { readonly type: "image"; readonly raster: PrintRaster }

const padded = (text: string, align: "left" | "center" | "right"): string => {
  if (align === "left") return text.padEnd(RECEIPT_LINE_WIDTH)
  if (align === "right") return text.padStart(RECEIPT_LINE_WIDTH)
  const before = Math.floor((RECEIPT_LINE_WIDTH - text.length) / 2)
  return `${" ".repeat(Math.max(0, before))}${text}`.padEnd(RECEIPT_LINE_WIDTH)
}

/**
 * The printed rows as the paper shows them, each padded to the paper's 32
 * characters by its alignment, so a monospace block draws them as the
 * printer does (`documentPrintout` wraps them the same way).
 */
export const paperLines = (
  rows: ReadonlyArray<PrintRow>
): ReadonlyArray<PaperLine> =>
  rows.flatMap((row): ReadonlyArray<PaperLine> => {
    if (row.type === "image") return [{ type: "image", raster: row.raster }]
    const text = row.type === "separator" ? separatorLine : row
    const large = text.size === "large"
    return wrapPrintLine(text.text).map((line) => ({
      type: "text",
      text: padded(line, text.align),
      bold: text.emphasis === true || large,
      large,
    }))
  })

/** The lines and characters a footer draft holds, for its counter. */
export const footerCounts = (
  text: string
): { readonly lines: number; readonly characters: number } => ({
  lines: text === "" ? 0 : text.split("\n").length,
  characters: text.length,
})

/** Appends a line to a footer draft, after a line break when it holds text. */
export const appendFooterLine = (text: string, line: string): string =>
  text.trim() === "" ? line : `${text.replace(/\n+$/u, "")}\n${line}`

/** The footer's first line with text, for its row on Receipts. */
export const footerSummary = (footer: string | null): string | null =>
  footer
    ?.split("\n")
    .map((line) => line.trim())
    .find((line) => line !== "") ?? null

/**
 * Whether a format change starts a series the accountant sees as new: once
 * a code has taken a number in the current period (tax-document/0026).
 */
export const formatChangeStartsNewSeries = (
  lastSerials: ReadonlyArray<{ readonly lastSerial: number | null }>
): boolean => lastSerials.some((row) => row.lastSerial !== null)
