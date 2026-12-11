import { createIdFromString, sqliteFalse, sqliteTrue } from "@evolu/common"
import { z } from "zod"

import { RECEIPT_WIDTH_DOTS } from "../../integrations/escpos/escpos-encoder.ts"
import { jsonCodec } from "../../zod-utils.ts"
import type { AppSettingsRow } from "../app-settings/app-settings.ts"
import type { EetEic, EetEnvironment } from "../eet/eet-types.ts"
import { type PrintRaster, rasterRowBytes } from "../shared/print-raster.ts"
import {
  FiatCurrency,
  NonEmptyString255,
  type TimestampMs,
} from "../shared/schema.ts"
import type { DocumentImageRow, LegalEntityRow } from "./legal-entity.ts"
import { type Ico, IcoSchema } from "./legal-entity-types.ts"

export const legalEntityId =
  createIdFromString<"LegalEntity">("payky-legal-entity")

export const documentImageId = createIdFromString<"DocumentImage">(
  "payky-document-image"
)

export const documentImageBounds = {
  width: RECEIPT_WIDTH_DOTS,
  height: 240,
} as const

const DocumentImageSchema = z
  .object({
    width: z.int().min(1).max(documentImageBounds.width),
    height: z.int().min(1).max(documentImageBounds.height),
    dots: z.codec(z.base64(), z.instanceof(Uint8Array), {
      decode: z.util.base64ToUint8Array,
      encode: z.util.uint8ArrayToBase64,
    }),
  })
  .refine(
    (image) => image.dots.length === rasterRowBytes(image.width) * image.height
  )

export const DocumentImageJson = jsonCodec(DocumentImageSchema)

export const documentImageOf = (
  row: Pick<DocumentImageRow, "rasterJson"> | undefined
): PrintRaster | null => {
  if (row === undefined || row.rasterJson === null) {
    return null
  }
  const decoded = z.safeDecode(DocumentImageJson, row.rasterJson)
  return decoded.success ? decoded.data : null
}

/** A null `vatPayer` (never configured) is treated the same as `false`. */
export const isVatPayer = (
  entity: Pick<LegalEntityRow, "vatPayer"> | undefined
): boolean => entity?.vatPayer === sqliteTrue

export const soleTraderRegisterEntry = NonEmptyString255(
  "Fyzická osoba zapsaná v živnostenském rejstříku"
)

export const registeredValues = [
  "legalName",
  "addressLine",
  "city",
  "postalCode",
  "vatNumber",
  "vatPayer",
  "registerEntry",
] as const

export type RegisteredValue = (typeof registeredValues)[number]

export type RegisteredIdentity = Pick<LegalEntityRow, RegisteredValue>

/**
 * The identity's value as the register would answer it, for telling whether
 * the register's differs: a VAT status never set reads as not a payer.
 */
export const registeredValueOf = (
  entity: RegisteredIdentity,
  value: RegisteredValue
): RegisteredIdentity[RegisteredValue] =>
  value === "vatPayer" && entity.vatPayer === null ? sqliteFalse : entity[value]

const valuesEveryIdentityNeeds = [
  "legalName",
  "addressLine",
  "city",
  "postalCode",
  "registrationNumber",
  "registerEntry",
] as const

export type RequiredIdentityValue =
  | (typeof valuesEveryIdentityNeeds)[number]
  | "vatNumber"

type IdentityCompletenessInput = Pick<
  LegalEntityRow,
  RequiredIdentityValue | "vatPayer"
>

export const missingIdentityValues = (
  entity: IdentityCompletenessInput | undefined
): ReadonlyArray<RequiredIdentityValue> => {
  const required: ReadonlyArray<RequiredIdentityValue> = isVatPayer(entity)
    ? [...valuesEveryIdentityNeeds, "vatNumber"]
    : valuesEveryIdentityNeeds
  return required.filter((value) => (entity?.[value] ?? null) === null)
}

export const hasHeldRegistrationNumber = (
  entity: Pick<LegalEntityRow, "registrationNumberEntered"> | undefined
): boolean => entity?.registrationNumberEntered === sqliteTrue

export const registrationNumberOfEetCertificate = (
  eet:
    | {
        readonly enabledAt: TimestampMs | null
        readonly environment: EetEnvironment | null
        readonly eic: EetEic | null
      }
    | undefined
): Ico | null => {
  const reportsInProduction =
    eet !== undefined &&
    eet.enabledAt !== null &&
    eet.environment === "production"
  if (!reportsInProduction) return null
  const registrationNumber = IcoSchema.safeParse(
    eet.eic?.match(/^CZ(\d{8})$/u)?.[1]
  )
  return registrationNumber.success ? registrationNumber.data : null
}

export const isIdentityComplete = (
  entity: IdentityCompletenessInput | undefined
): boolean => missingIdentityValues(entity).length === 0

type DocumentsSettings = Partial<Pick<AppSettingsRow, "fiatCurrency">>

export const documentsAreOffered = (
  entity: Pick<LegalEntityRow, "country"> | undefined,
  settings: DocumentsSettings | undefined
): boolean =>
  entity?.country === "CZ" && settings?.fiatCurrency === FiatCurrency.CZK

export const documentsAreOn = (
  entity: Pick<LegalEntityRow, "country" | "documentsIssuedFrom"> | undefined,
  settings: DocumentsSettings | undefined
): boolean =>
  entity !== undefined &&
  entity.documentsIssuedFrom !== null &&
  documentsAreOffered(entity, settings)

type DocumentsEntity = IdentityCompletenessInput &
  Pick<LegalEntityRow, "country" | "documentsIssuedFrom">

export const issuesDocuments = (
  entity: DocumentsEntity | undefined,
  settings: DocumentsSettings | undefined
): boolean => documentsAreOn(entity, settings) && isIdentityComplete(entity)

export const asksForVatRates = (
  entity: DocumentsEntity | undefined,
  settings: DocumentsSettings | undefined
): boolean => isVatPayer(entity) && issuesDocuments(entity, settings)
