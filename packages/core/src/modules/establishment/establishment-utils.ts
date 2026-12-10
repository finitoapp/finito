import { createIdFromString } from "@evolu/common"

import type { PostalAddress } from "../shared/postal-address.ts"
import type { EstablishmentRow } from "./establishment.ts"

export const establishmentId = createIdFromString<"Establishment">(
  "payky-establishment"
)

/** The establishment's address, or null until all three parts are filled. */
export const establishmentAddressOf = (
  row: Pick<EstablishmentRow, "addressLine" | "city" | "postalCode"> | undefined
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
