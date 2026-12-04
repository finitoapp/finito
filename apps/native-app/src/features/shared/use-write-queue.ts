import { useRef } from "react"

/** Runs a write after every one queued before it, and resolves with its result. */
export type WriteQueue = <T>(write: () => Promise<T>) => Promise<T>

/**
 * One queue for an editor's writes that append: each reads the last sort
 * order before it writes, so two at once (in the offer editor from the
 * catalog and the new section's name, in the catalog editor two items typed
 * fast) would take the same place.
 */
export const useWriteQueue = (): WriteQueue => {
  const tail = useRef<Promise<unknown>>(Promise.resolve())
  return (write) => {
    const next = tail.current.then(write)
    // A failed write does not hold up the ones after it.
    tail.current = next.catch(() => undefined)
    return next
  }
}
