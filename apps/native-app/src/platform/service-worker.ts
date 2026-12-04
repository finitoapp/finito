/**
 * Native ships its bundle in the APK, so only the PWA has a service worker,
 * an update to offer and a cache to clear. See `service-worker.web.ts`.
 */
export const registerServiceWorker = (
  _onUpdate: (apply: () => void) => void
): void => {}

export const canClearServiceWorker = (): boolean => false

export const clearServiceWorkerAndReload = async (): Promise<void> => {}
