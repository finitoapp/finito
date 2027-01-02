/** Chromium's event, which TypeScript's DOM library leaves out. */
interface BeforeInstallPromptEvent extends Event {
  readonly prompt: () => Promise<unknown>
}

declare global {
  interface WindowEventMap {
    readonly beforeinstallprompt: BeforeInstallPromptEvent
  }
}

/**
 * What the browser can do now: ask to install the app, nothing (yet, or ever),
 * or it has just installed it.
 */
export type InstallState = "ready" | "unavailable" | "installed"

let pending: BeforeInstallPromptEvent | null = null
let state: InstallState = "unavailable"
const listeners = new Set<() => void>()

const change = (
  next: InstallState,
  event: BeforeInstallPromptEvent | null = null
) => {
  state = next
  pending = event
  for (const listener of listeners) listener()
}

// Chrome and Edge offer the install once, soon after the page loads and
// before the app renders, so `entry.ts` loads this module first.
// `preventDefault` keeps the event usable later; the browser's own install
// icon in the address bar stays.
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault()
  change("ready", event)
})
window.addEventListener("appinstalled", () => change("installed"))

export const getInstallState = (): InstallState => state

export const subscribeInstallState = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** The browser's own install dialog, from a press. Each event asks once. */
export async function promptInstall(): Promise<void> {
  const event = pending
  if (event === null) return
  change("unavailable")
  await event.prompt()
}

/** Whether this is the installed app rather than a browser's tab. */
export const isInstalledApp = (): boolean =>
  window.matchMedia("(display-mode: standalone)").matches ||
  Reflect.get(navigator, "standalone") === true
