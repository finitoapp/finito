/**
 * The APK keeps its databases in its own files, which Android never evicts;
 * only the PWA has to ask. See `storage-persistence.web.ts`.
 */
export const requestPersistentStorage = async (): Promise<void> => {}

export const isStoragePersisted = async (): Promise<boolean | undefined> =>
  undefined
