import type { PaymentId } from "../payment/payment-types.ts"
import type { RefundId } from "../refund/refund-types.ts"
import type { TimestampMs } from "../shared/schema.ts"

export type DueDocumentKey = PaymentId | RefundId

export interface SeenDueDocumentsStore {
  readonly getSnapshot: () => ReadonlyMap<DueDocumentKey, TimestampMs>
  readonly subscribe: (listener: () => void) => () => void
  readonly see: (
    dueDocuments: ReadonlyArray<DueDocumentKey>,
    at: TimestampMs
  ) => void
}

export interface SeenDueDocumentsDep {
  readonly seenDueDocuments: SeenDueDocumentsStore
}

export const createSeenDueDocumentsStore = (): SeenDueDocumentsStore => {
  let seen: ReadonlyMap<DueDocumentKey, TimestampMs> = new Map()
  const listeners = new Set<() => void>()
  return {
    getSnapshot: () => seen,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    see: (dueDocuments, at) => {
      const sameDueDocuments =
        dueDocuments.length === seen.size &&
        dueDocuments.every((key) => seen.has(key))
      if (sameDueDocuments) return
      seen = new Map(dueDocuments.map((key) => [key, seen.get(key) ?? at]))
      for (const listener of listeners) listener()
    },
  }
}

export const createSeenDueDocumentsDep = (
  store: SeenDueDocumentsStore = createSeenDueDocumentsStore()
): SeenDueDocumentsDep => ({ seenDueDocuments: store })
