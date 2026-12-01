import { useRef } from "react"

/** Runs a write after every one queued before it, and resolves with its result. */
export type WriteQueue = <T>(write: () => Promise<T>) => Promise<T>

/**
 * One queue for the offer editor's writes that append a section or a line:
 * each reads the offer's last sort order before it writes, so two at once,
 * from the catalog and the new section's name, would take the same place.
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
