import type { TimestampMs } from "@payky/core/modules/shared/schema"
import type { DueDocumentKey } from "@payky/core/modules/tax-document/tax-document-seen-due"
import { useSyncExternalStore } from "react"

import { seenDueDocumentsStore } from "../atoms/seen-due-documents.ts"

export const useSeenDueDocuments = (): ReadonlyMap<
  DueDocumentKey,
  TimestampMs
> =>
  useSyncExternalStore(
    seenDueDocumentsStore.subscribe,
    seenDueDocumentsStore.getSnapshot
  )
