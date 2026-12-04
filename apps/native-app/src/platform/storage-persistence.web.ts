/**
 * Asks the browser to keep this origin's storage, the Evolu databases in
 * OPFS included. Until it agrees the storage is best-effort, which the
 * browser may evict when the disk runs low, losing whatever has not synced
 * yet. Chrome decides without asking (an installed app is granted), Firefox
 * asks once and remembers the answer, so asking on every start is cheap and
 * lets a PWA installed later be granted then.
 */
export async function requestPersistentStorage(): Promise<void> {
  try {
    if (await navigator.storage.persisted()) return
    await navigator.storage.persist()
  } catch {
    // No StorageManager (an old browser, an insecure origin): nothing to ask.
  }
}

/** Whether the browser keeps this origin's storage; `undefined` if it cannot say. */
export async function isStoragePersisted(): Promise<boolean | undefined> {
  try {
    return await navigator.storage.persisted()
  } catch {
    return undefined
  }
}
