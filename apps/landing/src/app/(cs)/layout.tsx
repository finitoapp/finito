import type { ReactNode } from "react"
import {
  LandingRootLayout,
  landingViewport,
} from "@/features/landing/landing-root-layout.tsx"

export const viewport = landingViewport

/** Czech, at the bare addresses (landing/0004). */
export default function CzechLayout({
  children,
}: {
  readonly children: ReactNode
}) {
  return <LandingRootLayout language="cs">{children}</LandingRootLayout>
}
