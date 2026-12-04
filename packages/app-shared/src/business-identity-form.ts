import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import type { AresLookupError } from "@payky/core/integrations/ares/ares-client"
import type {
  DocumentsAreOnError,
  HeldIcoKeptError,
  IcoLockedWhileDocumentsOnError,
  IdentityIncompleteError,
  IdentityValueEmptiedError,
  VatPayerWithoutDicError,
} from "@payky/core/modules/legal-entity/legal-entity-actions"
import {
  DicSchema,
  type Ico,
  IcoSchema,
} from "@payky/core/modules/legal-entity/legal-entity-types"
import type { RequiredIdentityValue } from "@payky/core/modules/legal-entity/legal-entity-utils"
import { z } from "zod"
import type { createTranslate } from "./i18n/translate.ts"

type Translate = ReturnType<typeof createTranslate>

export const optionalIcoCodec = z.codec(z.string(), IcoSchema.nullable(), {
  decode: (value) => (value.trim() === "" ? null : value.trim()),
  encode: (value) => value ?? "",
})

export const optionalDicCodec = z.codec(z.string(), DicSchema.nullable(), {
  decode: (value) => (value.trim() === "" ? null : value.trim().toUpperCase()),
  encode: (value) => value ?? "",
})

export const identityValueLabelKeys = {
  legalName: "settings.documents.legalName",
  seatStreet: "settings.documents.seatStreet",
  seatTown: "settings.documents.seatTown",
  seatPostalCode: "settings.documents.seatPostalCode",
  ico: "settings.documents.ico",
  dic: "settings.documents.dic",
  registerEntry: "settings.documents.registerEntry",
} satisfies Record<RequiredIdentityValue, TranslationKey>

export const documentsRefusalKeys = {
  DocumentsAreOn: "settings.documents.switchOffToChange",
  VatPayerWithoutDic: "settings.documents.dicMissing",
  IdentityValueEmptied: "settings.documents.switchOffFirst",
  IdentityIncomplete: "settings.documents.fillInFirst",
  IcoLockedWhileDocumentsOn: "settings.documents.switchOffToChangeIco",
  HeldIcoKept: "settings.documents.icoKept",
} satisfies Record<
  (
    | DocumentsAreOnError
    | VatPayerWithoutDicError
    | IdentityValueEmptiedError
    | IdentityIncompleteError
    | IcoLockedWhileDocumentsOnError
    | HeldIcoKeptError
  )["type"],
  TranslationKey
>

export const aresFailureKeys = {
  AresBusinessNotFound: "settings.documents.aresUnknown",
  AresHttpError: "settings.documents.aresUnreachable",
  AresApiError: "settings.documents.aresUnreachable",
  FetchError: "settings.documents.aresUnreachable",
} satisfies Record<AresLookupError["type"], TranslationKey>

export const replaceIcoQuestion = (t: Translate, ico: Ico) => ({
  title: t("settings.documents.replaceIco.title"),
  description: t("settings.documents.replaceIco.description", { ico }),
  confirmLabel: t("settings.documents.replaceIco.confirm"),
  cancelLabel: t("settings.documents.replaceIco.cancel"),
  variant: "destructive" as const,
})
