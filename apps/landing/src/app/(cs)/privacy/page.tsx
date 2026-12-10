import type { Metadata } from "next"
import { documentMetadata } from "@/core/landing-head.ts"
import { type LandingRouteProps, routeLanguage } from "@/core/landing-route.ts"
import { LandingPrivacyPage } from "@/features/landing/landing-privacy-page.tsx"

export async function generateMetadata(
  props: LandingRouteProps
): Promise<Metadata> {
  return documentMetadata("privacy", await routeLanguage(props))
}

export default async function Page(props: LandingRouteProps) {
  return <LandingPrivacyPage language={await routeLanguage(props)} />
}
