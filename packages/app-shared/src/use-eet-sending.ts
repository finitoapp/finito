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
 * Whether a document still waits for EET before it may be printed or
 * handed out (eet/0023): its POK has not come, EET is not out, and its
 * 10 s are not up, counted from when it was issued or from when this device
 * first showed it, whichever was earlier. The press enables itself at the
 * deadline.
 */
export function useEetSending(
  issued: { readonly id: TaxDocumentId; readonly eet: DocumentEet } | undefined
): boolean {
  const eet =
    issued === undefined
      ? ({ type: "none" } as const)
      : documentEetSeenAt(issued.eet, seenAt(issued.id))
  const now = useNow([eet.type === "sending" ? eet.printableAt : null])
  return documentEetAt(eet, now).type === "sending"
}
