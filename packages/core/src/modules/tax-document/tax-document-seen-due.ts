import type { PaymentId } from "../payment/payment-types.ts"
import type { TimestampMs } from "../shared/schema.ts"

export interface SeenDueDocumentsStore {
  readonly getSnapshot: () => ReadonlyMap<PaymentId, TimestampMs>
  readonly subscribe: (listener: () => void) => () => void
  readonly see: (duePayments: ReadonlyArray<PaymentId>, at: TimestampMs) => void
}

export interface SeenDueDocumentsDep {
  readonly seenDueDocuments: SeenDueDocumentsStore
}

export const createSeenDueDocumentsStore = (): SeenDueDocumentsStore => {
  let seen: ReadonlyMap<PaymentId, TimestampMs> = new Map()
  const listeners = new Set<() => void>()
  return {
    getSnapshot: () => seen,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    see: (duePayments, at) => {
      const sameDuePayments =
        duePayments.length === seen.size &&
        duePayments.every((paymentId) => seen.has(paymentId))
      if (sameDuePayments) return
      seen = new Map(
        duePayments.map((paymentId) => [paymentId, seen.get(paymentId) ?? at])
      )
      for (const listener of listeners) listener()
    },
  }
}

export const createSeenDueDocumentsDep = (
  store: SeenDueDocumentsStore = createSeenDueDocumentsStore()
): SeenDueDocumentsDep => ({ seenDueDocuments: store })
