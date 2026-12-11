import { createIdFromString, sqliteTrue } from "@evolu/common"

import {
  isSamePostalAddress,
  type PostalAddress,
} from "../shared/postal-address.ts"
import type { EstablishmentRow } from "./establishment.ts"

export const establishmentId = createIdFromString<"Establishment">(
  "payky-establishment"
)

type AddressParts = Pick<
  EstablishmentRow,
  "addressLine" | "city" | "postalCode"
>

/** The establishment's address, or null until all three parts are filled. */
export const establishmentAddressOf = (
  row: AddressParts | undefined
): PostalAddress | null =>
  row === undefined ||
  row.addressLine === null ||
  row.city === null ||
  row.postalCode === null
    ? null
    : {
        addressLine: row.addressLine,
        city: row.city,
        postalCode: row.postalCode,
      }

type PrintedParts = Pick<
  EstablishmentRow,
  keyof AddressParts | "printOnDocuments"
>

/** Why a document does or does not name the premises. */
export type EstablishmentPrintState =
  | "printed"
  | "off"
  | "incomplete"
  | "sameAsSeat"

/**
 * The one rule of business-identity/0007: a document names the premises
 * only while printing them is switched on, all three parts are filled and
 * they differ from the registered office (sídlo). `seat` is the legal
 * entity's sídlo, whose parts may still be missing.
 */
export const establishmentPrintState = (
  establishment: PrintedParts | undefined,
  seat: AddressParts | undefined
): EstablishmentPrintState => {
  if (establishment?.printOnDocuments !== sqliteTrue) return "off"
  const premises = establishmentAddressOf(establishment)
  if (premises === null) return "incomplete"
  const registered = establishmentAddressOf(seat)
  return registered !== null && isSamePostalAddress(premises, registered)
    ? "sameAsSeat"
    : "printed"
}

/** The premises a document names, or null (`establishmentPrintState`). */
export const printedEstablishmentAddress = (
  establishment: PrintedParts | undefined,
  seat: AddressParts | undefined
): PostalAddress | null =>
  establishmentPrintState(establishment, seat) === "printed"
    ? establishmentAddressOf(establishment)
    : null
