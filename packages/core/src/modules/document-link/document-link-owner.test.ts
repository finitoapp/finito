import { createAppOwner } from "@evolu/common"
import { describe, expect, test } from "vitest"
import { testDocumentId } from "../../testing/tax-documents.ts"
import { deriveEvoluOwnerSecret, MasterKey } from "../shared/key-derivation.ts"
import {
  deriveDocumentLinkOwner,
  deriveDocumentLinkOwnerSecret,
} from "./document-link-owner.ts"
import { documentLinkUrl } from "./document-link-utils.ts"

/**
 * The master secret of the cross-app vectors (`key-derivation-cross-app.test.ts`).
 * A derivation that changed would orphan every digital receipt link ever
 * handed out.
 */
const appOwner = createAppOwner(
  deriveEvoluOwnerSecret(MasterKey("000102030405060708090a0b0c0d0e0f"))
)
const documentId = testDocumentId("K7QM-2027-000042")

describe("document link owner derivation", () => {
  test("derives the pinned link owner and link from the app owner and the document id", () => {
    const secret = deriveDocumentLinkOwnerSecret(appOwner, documentId)
    const owner = deriveDocumentLinkOwner(appOwner, documentId)

    expect(owner.type).toBe("SharedOwner")
    expect({
      documentId,
      ownerId: owner.id,
      url: documentLinkUrl(secret),
    }).toEqual({
      documentId: "jJY8EmD4ooJ4kCJVYRBpzA",
      ownerId: "UECjS8v8tokuutwbMrm-EA",
      url: "https://uctenka.finito.fit/#1yf-2WePS2aaiC098BYudaIeYjdbhU3udQ2cIImDoxqc",
    })
  })

  test("derives another owner for another document", () => {
    expect(
      deriveDocumentLinkOwner(appOwner, testDocumentId("K7QM-2027-000043")).id
    ).not.toBe(deriveDocumentLinkOwner(appOwner, documentId).id)
  })
})
