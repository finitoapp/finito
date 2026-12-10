"use client"

import dynamic from "next/dynamic"
import { createContext, type ReactNode, useContext } from "react"
import type { CertificateCopy } from "@/features/landing/landing-certificate-tool.tsx"
import type { Language } from "@/i18n/resources.ts"

/** What stands in for the tool until it has loaded, drawn by the server. */
const OutlineContext = createContext<ReactNode>(null)

function Outline() {
  return useContext(OutlineContext)
}

/**
 * The tool reads the certificate and talks to Nostr relays, so it loads
 * only on this page and only in the browser, after hydration: no other
 * landing page carries it, and the prerender shows its outline.
 */
const Tool = dynamic(
  async () =>
    (await import("./landing-certificate-tool.tsx")).LandingCertificateTool,
  { ssr: false, loading: Outline }
)

export function CertificateTool({
  copy,
  language,
  outline,
}: {
  readonly copy: CertificateCopy
  readonly language: Language
  /** The tool's steps, the same size, shown until it mounts. */
  readonly outline: ReactNode
}) {
  return (
    <OutlineContext value={outline}>
      <Tool copy={copy} language={language} />
    </OutlineContext>
  )
}
