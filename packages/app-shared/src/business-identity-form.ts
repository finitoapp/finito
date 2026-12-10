import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import type { AresLookupError } from "@payky/core/integrations/ares/ares-client"
import type {
  DocumentsAreOnError,
  HeldRegistrationNumberKeptError,
  IdentityIncompleteError,
  IdentityValueEmptiedError,
  RegistrationNumberLockedWhileDocumentsOnError,
  VatPayerWithoutDicError,
} from "@payky/core/modules/legal-entity/legal-entity-actions"
import {
  type Ico,
  IcoSchema,
  VatNumberSchema,
} from "@payky/core/modules/legal-entity/legal-entity-types"
import type { RequiredIdentityValue } from "@payky/core/modules/legal-entity/legal-entity-utils"
import { z } from "zod"
import type { createTranslate } from "./i18n/translate.ts"

type Translate = ReturnType<typeof createTranslate>

export const optionalRegistrationNumberCodec = z.codec(
  z.string(),
  IcoSchema.nullable(),
  {
    decode: (value) => (value.trim() === "" ? null : value.trim()),
    encode: (value) => value ?? "",
  }
)

export const optionalVatNumberCodec = z.codec(
  z.string(),
  VatNumberSchema.nullable(),
  {
    decode: (value) =>
      value.trim() === "" ? null : value.trim().toUpperCase(),
    encode: (value) => value ?? "",
  }
)

export const identityValueLabelKeys = {
  legalName: "settings.documents.legalName",
  addressLine: "settings.documents.addressLine",
  city: "settings.documents.city",
  postalCode: "settings.documents.postalCode",
  registrationNumber: "settings.documents.registrationNumber",
  vatNumber: "settings.documents.vatNumber",
  registerEntry: "settings.documents.registerEntry",
} satisfies Record<RequiredIdentityValue, TranslationKey>

export const documentsRefusalKeys = {
  DocumentsAreOn: "settings.documents.switchOffToChange",
  VatPayerWithoutDic: "settings.documents.vatNumberMissing",
  IdentityValueEmptied: "settings.documents.switchOffFirst",
  IdentityIncomplete: "settings.documents.fillInFirst",
  RegistrationNumberLockedWhileDocumentsOn:
    "settings.documents.switchOffToChangeRegistrationNumber",
  HeldRegistrationNumberKept: "settings.documents.registrationNumberKept",
} satisfies Record<
  (
    | DocumentsAreOnError
    | VatPayerWithoutDicError
    | IdentityValueEmptiedError
    | IdentityIncompleteError
    | RegistrationNumberLockedWhileDocumentsOnError
    | HeldRegistrationNumberKeptError
  )["type"],
  TranslationKey
>

export const aresFailureKeys = {
  AresBusinessNotFound: "settings.documents.aresUnknown",
  AresHttpError: "settings.documents.aresUnreachable",
  AresApiError: "settings.documents.aresUnreachable",
  FetchError: "settings.documents.aresUnreachable",
} satisfies Record<AresLookupError["type"], TranslationKey>

export const replaceRegistrationNumberQuestion = (
  t: Translate,
  registrationNumber: Ico
) => ({
  title: t("settings.documents.replaceRegistrationNumber.title"),
  description: t("settings.documents.replaceRegistrationNumber.description", {
    registrationNumber,
  }),
  confirmLabel: t("settings.documents.replaceRegistrationNumber.confirm"),
  cancelLabel: t("settings.documents.replaceRegistrationNumber.cancel"),
  variant: "destructive" as const,
})
