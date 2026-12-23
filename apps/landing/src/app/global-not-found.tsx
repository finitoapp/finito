import type { Metadata } from "next"
import { landingT } from "@/core/landing-copy.ts"
import { landingIcons } from "@/core/landing-head.ts"
import { LandingNotFoundPage } from "@/features/landing/landing-not-found-page.tsx"
import {
  LandingRootLayout,
  landingViewport,
} from "@/features/landing/landing-root-layout.tsx"

export const viewport = landingViewport

// One title for every language, as the one file answers all of them.
export const metadata: Metadata = {
  title: `404 | ${landingT("cs")("app.name")}`,
  icons: landingIcons,
}

/** Exported as `404.html`, which the host answers any unknown address with (landing/0024). */
export default function GlobalNotFound() {
  return (
    <LandingRootLayout language="cs">
      <LandingNotFoundPage />
    </LandingRootLayout>
  )
}
