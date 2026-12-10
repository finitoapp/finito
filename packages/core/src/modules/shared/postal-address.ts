import { z } from "zod"

/** A postal address as EN 16931 splits it: BT-35, BT-37 and BT-38. */
export const PostalAddressSchema = z.object({
  addressLine: z.string(),
  city: z.string(),
  postalCode: z.string(),
})
export type PostalAddress = z.output<typeof PostalAddressSchema>

/**
 * One line in the Czech order: "Vodičkova 681/18, 110 00 Praha 1".
 * ponytail: Czech order only; take the country's order once a document
 * outside the Czech Republic exists.
 */
export const formatPostalAddress = (address: PostalAddress): string =>
  `${address.addressLine}, ${address.postalCode} ${address.city}`

export const isSamePostalAddress = (
  a: PostalAddress,
  b: PostalAddress
): boolean =>
  a.addressLine === b.addressLine &&
  a.city === b.city &&
  a.postalCode === b.postalCode
