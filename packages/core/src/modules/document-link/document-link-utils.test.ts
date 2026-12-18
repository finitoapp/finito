import {
  createIdFromString,
  createOwnerSecret,
  createRandomBytes,
  createSharedOwner,
  uint8ArrayToBase64Url,
} from "@evolu/common"
import { describe, expect, test } from "vitest"
import { z } from "zod"
import {
  testDocumentContent,
  testDocumentId,
  testTransactionId,
} from "../../testing/tax-documents.ts"
import {
  DocumentLinkContentJson,
  documentLinkContent,
  documentLinkUrl,
  parseDocumentLinkFragment,
} from "./document-link-utils.ts"

const randomSecret = () =>
  createOwnerSecret({ randomBytes: createRandomBytes() })

describe("documentLinkUrl and parseDocumentLinkFragment", () => {
  test("a link's fragment names the owner its secret creates", () => {
    const secret = randomSecret()
    const url = new URL(documentLinkUrl(secret))

    expect(url.origin).toBe("https://uctenka.finito.fit")
    expect(url.hash).toHaveLength(1 + 1 + 43)
    const owner = createSharedOwner(secret)
    expect(parseDocumentLinkFragment(url.hash)).toEqual({
      ok: true,
      value: owner,
    })
    expect(parseDocumentLinkFragment(url.hash.slice(1))).toEqual({
      ok: true,
      value: owner,
    })
  })

  test.each([
    ["an empty fragment", ""],
    ["another version", `#2${uint8ArrayToBase64Url(randomSecret())}`],
    ["no version", `#${uint8ArrayToBase64Url(randomSecret())}`],
    ["a shorter secret", `#1${uint8ArrayToBase64Url(randomSecret()).slice(1)}`],
    ["a longer secret", `#1${uint8ArrayToBase64Url(randomSecret())}A`],
    ["a 16-byte secret", `#1${uint8ArrayToBase64Url(new Uint8Array(16))}`],
    ["base64 that is not url-safe", `#1${"+".repeat(43)}`],
  ])("rejects %s", (_, fragment) => {
    expect(parseDocumentLinkFragment(fragment)).toEqual({
      ok: false,
      error: { type: "DocumentLinkInvalid" },
    })
  })
})

describe("documentLinkContent", () => {
  const catalogItemId = createIdFromString("catalog-espresso")
  const itemId = createIdFromString("item-espresso")
  const card = testTransactionId("card")
  const cash = testTransactionId("cash")
  const document = {
    id: testDocumentId("K7QM-2027-000042"),
    content: testDocumentContent({
      buyer: {
        name: "Odběratel s.r.o.",
        address: "Krátká 1, Brno",
        vatNumber: null,
      },
      lines: testDocumentContent().lines.map((line) => ({
        ...line,
        itemId,
        catalogItemId,
      })),
      settlement: {
        accountTransactionId: card,
        coveredTransactionIds: [card, cash],
      },
    }),
    eet: { type: "none" },
  } as const

  test("carries the printed rows, buyer included, and the viewer's facts", () => {
    const content = documentLinkContent(document)

    expect(content).toMatchObject({
      version: 1,
      number: "K7QM-2027-000042",
      issuedAt: "2027-03-15T09:05",
      total: 15_500,
      currency: "CZK",
      sellerName: "Kavárna U Lípy",
    })
    const text = content.rows.map((row) =>
      row.type === "text" ? row.text : "---"
    )
    expect(text).toContain("Odběratel s.r.o.")
    expect(text.some((row) => row.includes("Espresso"))).toBe(true)
    // It survives its own column's codec.
    expect(
      z.decode(
        DocumentLinkContentJson,
        z.encode(DocumentLinkContentJson, content)
      )
    ).toEqual(content)
  })

  test("carries no internal id: the document's, an item's, a catalog item's or a transaction's", () => {
    const json = z.encode(
      DocumentLinkContentJson,
      documentLinkContent(document)
    )

    for (const id of [document.id, itemId, catalogItemId, card, cash]) {
      expect(json).not.toContain(id)
    }
  })
})
