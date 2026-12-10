import { useEffect, useSyncExternalStore } from "react"

export type LandingTheme = "system" | "light" | "dark"

/** Read before first paint by the root layout's inline script too. */
const landingThemeStorageKey = "payky.landingTheme"

const landingThemes: ReadonlyArray<LandingTheme> = ["system", "light", "dark"]

/**
 * The choice is stored as a JSON string (`"dark"`), the format the root
 * layout's script compares against. Read the same way here, by matching the
 * three encodings: `useLocalStorageState` would bring zod to every landing
 * page for this one preference.
 */
const readTheme = (): LandingTheme => {
  try {
    const stored = localStorage.getItem(landingThemeStorageKey)
    return (
      landingThemes.find((theme) => JSON.stringify(theme) === stored) ??
      "system"
    )
  } catch {
    // Storage blocked (private browsing, disabled site data, ...).
    return "system"
  }
}

const listeners = new Set<() => void>()

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  // Another tab's choice; this tab's own goes through `listeners`.
  const handleStorage = (event: StorageEvent) => {
    if (event.key === landingThemeStorageKey) listener()
  }
  window.addEventListener("storage", handleStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", handleStorage)
  }
}

const storeTheme = (theme: LandingTheme) => {
  try {
    localStorage.setItem(landingThemeStorageKey, JSON.stringify(theme))
  } catch {
    // Storage blocked: there is nowhere to keep the choice.
  }
  for (const listener of listeners) listener()
}

/**
 * The landing page's own appearance (landing/0002): the app's theme lives in
 * the device database, which this page does not load, so the choice made
 * here is kept for the landing page alone. The prerendered page hydrates
 * with "system"; the stored choice follows right after.
 */
export function useLandingTheme() {
  const theme = useSyncExternalStore<LandingTheme>(
    subscribe,
    readTheme,
    () => "system"
  )

  useEffect(() => {
    const systemDark = window.matchMedia("(prefers-color-scheme: dark)")
    const apply = () => {
      document.documentElement.classList.toggle(
        "dark",
        theme === "dark" || (theme === "system" && systemDark.matches)
      )
    }
    apply()
    systemDark.addEventListener("change", apply)
    return () => {
      systemDark.removeEventListener("change", apply)
    }
  }, [theme])

  return [theme, storeTheme] as const
}
