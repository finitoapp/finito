/**
 * Native ships its bundle in the APK, so only the PWA has a service worker
 * and an update to offer. See `service-worker.web.ts`.
 */
export const registerServiceWorker = (
  _onUpdate: (apply: () => void) => void
): void => {}
