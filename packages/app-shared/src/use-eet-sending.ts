import type { TaxDocumentId } from "@payky/core/modules/tax-document/tax-document-types"
import {
  type DocumentEet,
  documentEetAt,
  documentEetSeenAt,
} from "@payky/core/modules/tax-document/tax-document-utils"
import { useNow } from "./use-now.ts"

// ponytail: one entry per document shown since the app started; a restart
// forgets them, which only restarts a wait of at most 10 s.
const firstSeenAt = new Map<TaxDocumentId, number>()

const seenAt = (documentId: TaxDocumentId): number => {
  const seen = firstSeenAt.get(documentId) ?? Date.now()
  firstSeenAt.set(documentId, seen)
  return seen
}

/**
 * A document's EET row on this device right now: `sending` while it still
 * waits for EET before it may be printed or handed out (tax-document/0036), its POK
 * not come and its 10 s not up, counted from when it was issued or from when
 * this device first showed it, whichever was earlier; `waiting` once those
 * 10 s are up without a POK. Re-renders at the deadline.
 */
export function useDocumentEet(
  issued: { readonly id: TaxDocumentId; readonly eet: DocumentEet } | undefined
): DocumentEet {
  const eet =
    issued === undefined
      ? ({ type: "none" } as const)
      : documentEetSeenAt(issued.eet, seenAt(issued.id))
  const now = useNow([eet.type === "sending" ? eet.printableAt : null])
  return documentEetAt(eet, now)
}

/**
 * Whether a document still waits for EET before it may be printed or
 * handed out (tax-document/0036); `useDocumentEet` says what it waits in. The press
 * enables itself at the deadline.
 */
export function useEetSending(
  issued: { readonly id: TaxDocumentId; readonly eet: DocumentEet } | undefined
): boolean {
  return useDocumentEet(issued).type === "sending"
}
