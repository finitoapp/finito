import { Workbox } from "workbox-window"
import { nativeEnv } from "../core/native-env.ts"

/** The part of workbox-window's `Workbox` this file drives. */
export interface ServiceWorkerHandle {
  readonly addEventListener: (
    type: "waiting" | "controlling",
    listener: () => void
  ) => void
  readonly register: () => Promise<unknown>
  readonly update: () => Promise<void>
  readonly messageSkipWaiting: () => void
}

export interface ServiceWorkerPage {
  readonly document: {
    readonly addEventListener: (
      type: "visibilitychange",
      listener: () => void
    ) => void
    readonly visibilityState: DocumentVisibilityState
  }
  readonly reload: () => void
}

const updateCheckIntervalMs = 60 * 60 * 1000

/**
 * The PWA's service worker, `sw.js`, which scripts/build-web.ts generates
 * over the export. It precaches the whole export, so an installed app opens
 * without a network, and a tab opened before a deploy still finds the lazy
 * chunks the new deployment no longer serves. Expo's dev server and the e2e
 * exports have no `sw.js` and register none.
 */
export function registerServiceWorker(
  onUpdate: (apply: () => void) => void
): void {
  if (__DEV__ || nativeEnv.EXPO_PUBLIC_PAYKY_E2E) return
  if (!("serviceWorker" in navigator)) return
  watchServiceWorker(onUpdate, new Workbox("/sw.js"), {
    document,
    reload: () => window.location.reload(),
  })
}

/**
 * A new deployment's worker waits until `onUpdate`'s `apply` is called,
 * never on its own, since the reload that follows could cut a payment short.
 * A browser looks for a new worker on navigation, which a POS screen left
 * open all day never does, so this also looks whenever the app comes back to
 * the foreground and every hour.
 */
export function watchServiceWorker(
  onUpdate: (apply: () => void) => void,
  workbox: ServiceWorkerHandle,
  page: ServiceWorkerPage
): void {
  const checkForUpdate = () => {
    // Offline or not registered yet; the next check tries again.
    workbox.update().catch(() => {})
  }
  // Also fires when the worker was already waiting before this load.
  workbox.addEventListener("waiting", () => {
    onUpdate(() => {
      workbox.addEventListener("controlling", page.reload)
      workbox.messageSkipWaiting()
    })
  })
  page.document.addEventListener("visibilitychange", () => {
    if (page.document.visibilityState === "visible") checkForUpdate()
  })
  setInterval(checkForUpdate, updateCheckIntervalMs)
  workbox.register().catch(() => {
    // A browser that refuses the worker: the app runs online, as before it.
  })
}
