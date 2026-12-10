import type { Metadata } from "next"
import { documentMetadata } from "@/core/landing-head.ts"
import { type LandingRouteProps, routeLanguage } from "@/core/landing-route.ts"
import { LandingEetPage } from "@/features/landing/landing-eet-page.tsx"

export async function generateMetadata(
  props: LandingRouteProps
): Promise<Metadata> {
  return documentMetadata("eet", await routeLanguage(props))
}

export default async function Page(props: LandingRouteProps) {
  return <LandingEetPage language={await routeLanguage(props)} />
}
