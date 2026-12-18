import { createIdFromString } from "@evolu/common"

import { NonEmptyString255 } from "../shared/schema.ts"

/**
 * The default business activity (catalog/0017): fixed, as `legalEntityId`
 * is, so every device means the same one. `null` on a catalog item or an
 * item means it; it can be renamed and never deleted.
 */
export const defaultBusinessActivityId = createIdFromString<"BusinessActivity">(
  "finito-default-business-activity"
)

/**
 * The default business activity's name until someone names it. Czech on
 * purpose: it is the fallback the Czech accountant's CSV export writes, not
 * UI copy, which goes through translations.
 */
export const defaultBusinessActivityFallbackName =
  NonEmptyString255("Hlavní činnost")
