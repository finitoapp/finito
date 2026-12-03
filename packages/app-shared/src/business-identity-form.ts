import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import type {
  DocumentsAreOnError,
  IdentityIncompleteError,
  IdentityValueEmptiedError,
  VatPayerWithoutDicError,
} from "@payky/core/modules/legal-entity/legal-entity-actions"
import {
  DicSchema,
  IcoSchema,
} from "@payky/core/modules/legal-entity/legal-entity-types"
import type { RequiredIdentityValue } from "@payky/core/modules/legal-entity/legal-entity-utils"
import { z } from "zod"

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
} satisfies Record<
  (
    | DocumentsAreOnError
    | VatPayerWithoutDicError
    | IdentityValueEmptiedError
    | IdentityIncompleteError
  )["type"],
  TranslationKey
>
