import type { Language } from "@payky/app-shared/i18n/resources"
import { useEffect } from "react"
import { showMenuRoot } from "../../core/menu-navigation.ts"

/** The Android app is installed already; the PWA's guide is `.web.tsx`. */
export function InstallPage(_props: {
  readonly landingLanguage?: Language | undefined
}) {
  useEffect(() => showMenuRoot("/"), [])
  return null
}
