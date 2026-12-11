import {
  type InferTable,
  NonEmptyString255Schema,
  SqliteTrueSchema,
} from "../shared/schema.ts"
import { EstablishmentId } from "./establishment-types.ts"

/**
 * The premises where customers buy (provozovna). One row per account for
 * now. All null means none is stated.
 */
export const establishment = {
  id: EstablishmentId,
  addressLine: NonEmptyString255Schema.nullable(),
  city: NonEmptyString255Schema.nullable(),
  postalCode: NonEmptyString255Schema.nullable(),
  /**
   * Whether documents name the premises (business-identity/0007); `null`
   * means not, and the address is kept either way.
   */
  printOnDocuments: SqliteTrueSchema.nullable(),
} as const

export type EstablishmentRow = InferTable<typeof establishment>
