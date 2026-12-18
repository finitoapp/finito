import {
  type AppOwner,
  createSharedOwner,
  createSlip21,
  OwnerSecret,
  type SharedOwner,
} from "@evolu/common"
import type { TaxDocumentId } from "../tax-document/tax-document-types.ts"

/**
 * The secret of one document's digital receipt: SLIP-21 over the app owner's
 * encryption key on the path `["documentLink", documentId]`, so every device
 * of the account derives the same one and can send the link again. The link
 * carries it whole (`documentLinkUrl`). A changed path would orphan every link
 * ever handed out.
 */
export const deriveDocumentLinkOwnerSecret = (
  appOwner: AppOwner,
  taxDocumentId: TaxDocumentId
): OwnerSecret =>
  OwnerSecret.orThrow(
    createSlip21(appOwner.encryptionKey, ["documentLink", taxDocumentId])
  )

/** The shared owner a document's digital receipt is published under. */
export const deriveDocumentLinkOwner = (
  appOwner: AppOwner,
  taxDocumentId: TaxDocumentId
): SharedOwner =>
  createSharedOwner(deriveDocumentLinkOwnerSecret(appOwner, taxDocumentId))
