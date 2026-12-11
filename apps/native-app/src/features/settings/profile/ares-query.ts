import {
  type AresSearchHit,
  shortestSearchedName,
} from "@payky/core/integrations/ares/ares-client"
import {
  type Ico,
  IcoSchema,
} from "@payky/core/modules/legal-entity/legal-entity-types"

/**
 * What the merchant typed into "IČO or company name" (business-identity/0006):
 * 8 digits are an IČO, refused without a request when they fail its check;
 * anything else is a name, refused without a request when it is too short.
 */
export type AresQuery =
  | { readonly type: "registrationNumber"; readonly registrationNumber: Ico }
  | { readonly type: "invalidRegistrationNumber" }
  | { readonly type: "name"; readonly name: string }
  | { readonly type: "nameTooShort" }

export const classifyAresQuery = (typed: string): AresQuery => {
  const text = typed.trim()
  if (/^\d{8}$/u.test(text)) {
    const registrationNumber = IcoSchema.safeParse(text)
    return registrationNumber.success
      ? {
          type: "registrationNumber",
          registrationNumber: registrationNumber.data,
        }
      : { type: "invalidRegistrationNumber" }
  }
  return text.length < shortestSearchedName
    ? { type: "nameTooShort" }
    : { type: "name", name: text }
}

/** A picked hit is its IČO typed into the field (business-identity/0006). */
export const queryOfHit = (
  hit: Pick<AresSearchHit, "registrationNumber">
): AresQuery => classifyAresQuery(hit.registrationNumber)
