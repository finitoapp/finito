import { id } from "@evolu/common"
import { z } from "zod"
import { standardSchemaToZod } from "../../zod-utils.ts"

export const LegalEntityIdRaw = id("LegalEntity")
export const LegalEntityId = standardSchemaToZod(LegalEntityIdRaw)
export type LegalEntityId = typeof LegalEntityIdRaw.Output

export const DocumentImageIdRaw = id("DocumentImage")
export const DocumentImageId = standardSchemaToZod(DocumentImageIdRaw)
export type DocumentImageId = typeof DocumentImageIdRaw.Output

/** `null` on `legalEntity.country` means "other" (a country outside this enum) once the row exists. */
export const CountryCodeSchema = z.enum(["CZ", "SK"])
export type CountryCode = z.output<typeof CountryCodeSchema>

const icoWeights = [8, 7, 6, 5, 4, 3, 2]

const hasIcoCheckDigit = (ico: string): boolean => {
  const sum = icoWeights.reduce(
    (total, weight, index) => total + weight * Number(ico[index]),
    0
  )
  return (11 - (sum % 11)) % 10 === Number(ico[7])
}

export const IcoSchema = z
  .string()
  .regex(/^\d{8}$/u)
  .refine(hasIcoCheckDigit)
  .brand<"Ico">()
export type Ico = z.output<typeof IcoSchema>
export const Ico = IcoSchema.decode

/** A Czech VAT number (DIČ). */
export const VatNumberSchema = z
  .string()
  .regex(/^CZ\d{8,10}$/u)
  .brand<"VatNumber">()
export type VatNumber = z.output<typeof VatNumberSchema>
export const VatNumber = VatNumberSchema.decode
