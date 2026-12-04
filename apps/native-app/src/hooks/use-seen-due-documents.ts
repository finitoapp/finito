import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import type { TimestampMs } from "@payky/core/modules/shared/schema"
import { useSyncExternalStore } from "react"

import { seenDueDocumentsStore } from "../atoms/seen-due-documents.ts"

export const useSeenDueDocuments = (): ReadonlyMap<PaymentId, TimestampMs> =>
  useSyncExternalStore(
    seenDueDocumentsStore.subscribe,
    seenDueDocumentsStore.getSnapshot
  )
