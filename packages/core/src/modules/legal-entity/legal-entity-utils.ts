import { createIdFromString, sqliteTrue } from "@evolu/common"

import type { AppSettingsRow } from "../app-settings/app-settings.ts"
import { isFeatureEnabled } from "../app-settings/app-settings-utils.ts"
import { FiatCurrency, NonEmptyString255 } from "../shared/schema.ts"
import type { LegalEntityRow } from "./legal-entity.ts"

export const legalEntityId =
  createIdFromString<"LegalEntity">("payky-legal-entity")

/** A null `vatPayer` (never configured) is treated the same as `false`. */
export const isVatPayer = (
  entity: Pick<LegalEntityRow, "vatPayer"> | undefined
): boolean => entity?.vatPayer === sqliteTrue

export const soleTraderRegisterEntry = NonEmptyString255(
  "Fyzická osoba zapsaná v živnostenském rejstříku"
)

const valuesEveryIdentityNeeds = [
  "legalName",
  "seatStreet",
  "seatTown",
  "seatPostalCode",
  "ico",
  "registerEntry",
] as const

export type RequiredIdentityValue =
  | (typeof valuesEveryIdentityNeeds)[number]
  | "dic"

type IdentityCompletenessInput = Pick<
  LegalEntityRow,
  RequiredIdentityValue | "vatPayer"
>

export const missingIdentityValues = (
  entity: IdentityCompletenessInput | undefined
): ReadonlyArray<RequiredIdentityValue> => {
  const required: ReadonlyArray<RequiredIdentityValue> = isVatPayer(entity)
    ? [...valuesEveryIdentityNeeds, "dic"]
    : valuesEveryIdentityNeeds
  return required.filter((value) => (entity?.[value] ?? null) === null)
}

export const isIdentityComplete = (
  entity: IdentityCompletenessInput | undefined
): boolean => missingIdentityValues(entity).length === 0

type DocumentsSettings = Partial<
  Pick<AppSettingsRow, "fiatCurrency" | "taxDocumentsEnabled">
>

export const documentsAreOffered = (
  entity: Pick<LegalEntityRow, "country"> | undefined,
  settings: DocumentsSettings | undefined
): boolean =>
  entity?.country === "CZ" &&
  settings?.fiatCurrency === FiatCurrency.CZK &&
  isFeatureEnabled(settings, "taxDocumentsEnabled")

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
