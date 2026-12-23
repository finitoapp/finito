"use client"

import { useSyncExternalStore } from "react"
import type { Language } from "@/i18n/resources.ts"

/*
 * What only the browser knows on the prerendered 404 page (landing/0024):
 * the address asked for and the time. Until it runs, a blank keeps the line.
 */

const neverChanges = () => () => {}
const blank = () => "\u00a0"

const requestedPath = () => {
  const { pathname } = window.location
  try {
    return decodeURIComponent(pathname)
  } catch {
    // Not valid percent-encoding, `/100%`: shown as it is.
    return pathname
  }
}

export function RequestedPath() {
  return useSyncExternalStore(neverChanges, requestedPath, blank)
}

export function VisitTime({ language }: { readonly language: Language }) {
  return useSyncExternalStore(
    neverChanges,
    () =>
      new Date().toLocaleString(language, {
        dateStyle: "medium",
        timeStyle: "short",
      }),
    blank
  )
}
