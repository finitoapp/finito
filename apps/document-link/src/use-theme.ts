import { useEffect, useSyncExternalStore } from "react"
import { flushSync } from "react-dom"

export type Theme = "system" | "light" | "dark"

/** Read before first paint by index.html's inline script too. */
const themeStorageKey = "documentLink.theme"

const themes: ReadonlyArray<Theme> = ["system", "light", "dark"]

/**
 * Stored as a JSON string (`"dark"`), the format index.html's script
 * compares against, as the landing's theme is (`use-landing-theme.ts`).
 */
const readTheme = (): Theme => {
  try {
    const stored = localStorage.getItem(themeStorageKey)
    return themes.find((theme) => JSON.stringify(theme) === stored) ?? "system"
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
    if (event.key === themeStorageKey) listener()
  }
  window.addEventListener("storage", handleStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", handleStorage)
  }
}

const storeTheme = (theme: Theme) => {
  try {
    localStorage.setItem(themeStorageKey, JSON.stringify(theme))
  } catch {
    // Storage blocked: there is nowhere to keep the choice.
  }
  for (const listener of listeners) listener()
}

/** The page's appearance, kept per browser; `dark` on `<html>` applies it. */
export function useTheme() {
  const theme = useSyncExternalStore<Theme>(subscribe, readTheme)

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

/** Auto, light, dark, and round again, as the landing's toggle does. */
export const nextTheme = {
  system: "light",
  light: "dark",
  dark: "system",
} satisfies Record<Theme, Theme>

/**
 * Applies a theme change as a circle growing out of `origin` (styles.css),
 * or at once where View Transitions are missing or motion is reduced.
 */
export function switchTheme(origin: Element, apply: () => void) {
  if (
    typeof document.startViewTransition !== "function" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    apply()
    return
  }
  const rect = origin.getBoundingClientRect()
  const x = rect.left + rect.width / 2
  const y = rect.top + rect.height / 2
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  )
  const root = document.documentElement.style
  root.setProperty("--theme-x", `${x}px`)
  root.setProperty("--theme-y", `${y}px`)
  root.setProperty("--theme-r", `${radius}px`)
  // Synchronous, so the `dark` class is on before the new snapshot is taken.
  document.startViewTransition(() => flushSync(apply))
}
