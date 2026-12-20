import {
  Base64Url,
  base64UrlToUint8Array,
  createSharedOwner,
  err,
  OwnerSecret,
  ok,
  type Result,
  type SharedOwner,
  uint8ArrayToBase64Url,
} from "@evolu/common"
import { defineError } from "../../error.ts"
import { jsonCodec } from "../../zod-utils.ts"
import {
  documentEetPrintRows,
  documentPrintRows,
} from "../tax-document/tax-document-print-rows.ts"
import {
  type DocumentEet,
  documentTotal,
  type IssuedDocument,
} from "../tax-document/tax-document-utils.ts"
import {
  type DocumentLinkContent,
  DocumentLinkContentSchema,
} from "./document-link-types.ts"

/** The `content` column: a digital receipt's projection as JSON, both ways. */
export const DocumentLinkContentJson = jsonCodec(DocumentLinkContentSchema)

const linkEetOf = (eet: DocumentEet): DocumentLinkContent["eet"] => {
  switch (eet.type) {
    case "none":
      return undefined
    case "confirmed":
      return { pok: eet.pok }
    case "sending":
    case "waiting":
      return { pok: null }
  }
}

/**
 * What a document makes public as a digital receipt: the rows its printout
 * prints (tax-document/0010) without its EET block and the merchant's
 * picture, the EET code apart from them only while the account's documents
 * show it (`document.eet`, tax-document/0036, document-link/0010), and the
 * facts the viewer shows beside them. Nothing else of the document leaves.
 */
export const documentLinkContent = (
  document: Pick<IssuedDocument, "content" | "eet">
): DocumentLinkContent => {
  const { content } = document
  const eet = linkEetOf(document.eet)
  return {
    version: 1,
    // Without a picture given, no row is one; the filter only says so.
    rows: documentPrintRows(content, { type: "none" }, null).flatMap((row) =>
      row.type === "image" ? [] : [row]
    ),
    number: content.number,
    issuedAt: `${content.issuedOn}T${content.issuedAtTime}`,
    total: documentTotal(content),
    currency: content.currency,
    sellerName: content.seller.publicName ?? content.seller.legalName,
    ...(eet === undefined ? {} : { eet }),
  }
}

/**
 * The rows a digital receipt shows: its printed rows and, below them, the
 * EET block its `eet` names, as a printout prints it (document-link/0010).
 */
export const documentLinkRows = (
  content: DocumentLinkContent
): DocumentLinkContent["rows"] => [
  ...content.rows,
  ...(content.eet === undefined
    ? []
    : documentEetPrintRows(
        content.eet.pok === null
          ? { type: "waiting" }
          : { type: "confirmed", pok: content.eet.pok }
      ).flatMap((row) => (row.type === "image" ? [] : [row]))),
]

/**
 * Where the viewer answers, per deployment (docs/finito-deployment.md): a
 * production Finito links to `production`, every other build to `edge`. The
 * link's fragment never reaches a server, and both read the same relays, so
 * either opens a link of the other.
 */
export const documentLinkOrigins = {
  production: "https://uctenka.finito.fit",
  edge: "https://edge.uctenka.finito.fit",
} as const

/**
 * The digital receipt's address: the viewer's origin and, in the fragment,
 * the encoding's version `1` and the link owner's whole 32-byte secret,
 * base64url (43 characters). Whoever holds it can read the receipt and write
 * it too.
 */
export const documentLinkUrl = (
  secret: OwnerSecret,
  viewerOrigin: string = documentLinkOrigins.production
): string => `${viewerOrigin}/#1${uint8ArrayToBase64Url(secret)}`

const createDocumentLinkInvalidError = defineError("DocumentLinkInvalid")()
export type DocumentLinkInvalidError = ReturnType<
  typeof createDocumentLinkInvalidError
>

/**
 * The link owner a viewer's fragment names, with or without its leading
 * `#`: version `1` and a 32-byte secret, or `DocumentLinkInvalid`.
 */
export const parseDocumentLinkFragment = (
  fragment: string
): Result<SharedOwner, DocumentLinkInvalidError> => {
  const match = /^#?1([A-Za-z0-9_-]{43})$/u.exec(fragment)
  const encoded = Base64Url.fromUnknown(match?.[1])
  if (!encoded.ok) return err(createDocumentLinkInvalidError())
  const secret = OwnerSecret.fromUnknown(base64UrlToUint8Array(encoded.value))
  if (!secret.ok || secret.value.length !== 32)
    return err(createDocumentLinkInvalidError())
  return ok(createSharedOwner(secret.value))
}
