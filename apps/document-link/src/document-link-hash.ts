import type { SharedOwner } from "@evolu/common"
import {
  documentLinkOrigins,
  parseDocumentLinkFragment,
} from "@payky/core/modules/document-link/document-link-utils"

export type DocumentLinkHash =
  | { readonly type: "none" }
  | { readonly type: "invalid" }
  | { readonly type: "valid"; readonly owner: SharedOwner }

/** What the page's `location.hash` opens: the start page, a receipt, or a broken link. */
export const documentLinkFromHash = (hash: string): DocumentLinkHash => {
  if (hash === "" || hash === "#") return { type: "none" }
  const owner = parseDocumentLinkFragment(hash)
  return owner.ok ? { type: "valid", owner: owner.value } : { type: "invalid" }
}

/**
 * The fragment of a scanned digital receipt link, with its `#`, or null for
 * any other code: a link elsewhere, or one whose fragment names no receipt.
 * A link of either viewer, production's or edge's, or of this page's own
 * origin (a local one) opens here: the fragment is the whole receipt.
 */
export const fragmentFromScannedText = (
  text: string,
  pageOrigin: string
): string | null => {
  const trimmed = text.trim()
  if (!URL.canParse(trimmed)) return null
  const url = new URL(trimmed)
  const viewers: ReadonlyArray<string> = [
    ...Object.values(documentLinkOrigins),
    pageOrigin,
  ]
  return viewers.includes(url.origin) && parseDocumentLinkFragment(url.hash).ok
    ? url.hash
    : null
}
