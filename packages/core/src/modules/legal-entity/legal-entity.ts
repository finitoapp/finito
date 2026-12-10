import { sqliteFalse, sqliteTrue } from "@evolu/common"
import { z } from "zod"
import {
  type InferTable,
  NonEmptyString255Schema,
  SqliteTrueSchema,
  TimestampMsSchema,
} from "../shared/schema.ts"
import {
  CountryCodeSchema,
  DocumentImageId,
  IcoSchema,
  LegalEntityId,
  VatNumberSchema,
} from "./legal-entity-types.ts"

/**
 * Singleton row (like `appSettings`) carrying the tenant's country,
 * VAT-payer status and public name. Both fields are nullable: an account that hasn't gone
 * through the onboarding country step, or that explicitly declined it, has
 * no row (or a row with null fields) rather than a forced default. A null
 * `vatPayer` is treated the same as `false` (not a VAT payer) everywhere —
 * see `isVatPayer` in `legal-entity-utils.ts`.
 */
export const legalEntity = {
  id: LegalEntityId,
  country: CountryCodeSchema.nullable(),
  vatPayer: z.union([z.literal(sqliteTrue), z.literal(sqliteFalse)]).nullable(),
  /**
   * The name customers know the business by, which the account's Nostr
   * profile publishes and a bank QR names as the recipient (onboarding/0016,
   * payment/0034). Not the registered company name, which may differ.
   * `null` means none is set.
   */
  publicName: NonEmptyString255Schema.nullable(),
  /** The registered name (EN 16931 BT-27). */
  legalName: NonEmptyString255Schema.nullable(),
  legalNameAddition: NonEmptyString255Schema.nullable(),
  /**
   * The registered office (sídlo, BT-35): the street and number as the
   * country writes them.
   */
  addressLine: NonEmptyString255Schema.nullable(),
  /** BT-37, with the Prague district where there is one. */
  city: NonEmptyString255Schema.nullable(),
  /** BT-38, as the country writes it ("110 00"). */
  postalCode: NonEmptyString255Schema.nullable(),
  /** BT-31, the DIČ in the Czech Republic. */
  vatNumber: VatNumberSchema.nullable(),
  /** BT-33, the register entry Czech law (OZ § 435) asks for. */
  registerEntry: NonEmptyString255Schema.nullable(),
} as const

/** What only a Czech legal entity has, under the same id as its `legalEntity` row. */
export const legalEntityCz = {
  id: LegalEntityId,
  /** The IČO (BT-30). */
  registrationNumber: IcoSchema.nullable(),
  /** Set by every save writing or clearing the IČO, never cleared. */
  registrationNumberEntered: SqliteTrueSchema.nullable(),
  /** When the documents switch went on; `null` while it is off. */
  documentsIssuedFrom: TimestampMsSchema.nullable(),
} as const

/** `legalEntityQuery`'s row: the legal entity with its Czech columns. */
export type LegalEntityRow = InferTable<typeof legalEntity> &
  Omit<InferTable<typeof legalEntityCz>, "id">

export const documentImage = {
  id: DocumentImageId,
  rasterJson: z.string().nullable(),
} as const

export type DocumentImageRow = InferTable<typeof documentImage>
