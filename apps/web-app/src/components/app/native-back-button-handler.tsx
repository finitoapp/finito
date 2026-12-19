import { App as CapacitorApp } from "@capacitor/app"
import { Capacitor } from "@capacitor/core"
import { useEffect } from "react"

import { router } from "@/router.tsx"

const rootPathnames = new Set(["/", "/onboarding"])

function findOpenPopover(): HTMLElement | null {
  try {
    return document.querySelector<HTMLElement>("[popover]:popover-open")
  } catch {
    return null
  }
}

function closeTopLayerElement() {
  const dialog = document.querySelector<HTMLDialogElement>("dialog[open]")

  if (dialog) {
    dialog.close()
    return true
  }

  const popover = findOpenPopover()

  // An older WebView may lack the Popover API that lib.dom declares.
  if (popover && typeof popover.hidePopover === "function") {
    popover.hidePopover()
    return true
  }

  return false
}

function hasMeaningfulFallbackRoute() {
  return !rootPathnames.has(router.history.location.pathname)
}

export function NativeBackButtonHandler() {
  useEffect(() => {
    if (Capacitor.getPlatform() !== "android") return undefined

    const listener = CapacitorApp.addListener("backButton", async () => {
      if (closeTopLayerElement()) {
        return
      }

      if (router.history.canGoBack()) {
        router.history.back()
        return
      }

      if (hasMeaningfulFallbackRoute()) {
        await router.navigate({ to: "/", replace: true })
        return
      }

      await CapacitorApp.exitApp()
    })

    return () => {
      void (async () => {
        const handle = await listener
        await handle.remove()
      })()
    }
  }, [])

  return null
}
