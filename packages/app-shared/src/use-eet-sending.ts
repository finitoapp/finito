import {
  type DocumentEet,
  documentEetAt,
} from "@payky/core/modules/tax-document/tax-document-utils"
import { useNow } from "./use-now.ts"

/**
 * Whether a document still waits for EET before it may be printed or
 * handed out (eet/0023): its POK has not come, EET is not out, and its
 * 10 s are not up. The press enables itself at the deadline.
 */
export function useEetSending(eet: DocumentEet): boolean {
  const now = useNow([eet.type === "sending" ? eet.printableAt : null])
  return documentEetAt(eet, now).type === "sending"
}
