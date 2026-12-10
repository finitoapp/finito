import type { Metadata } from "next"
import { documentMetadata } from "@/core/landing-head.ts"
import { type LandingRouteProps, routeLanguage } from "@/core/landing-route.ts"
import { LandingPage } from "@/features/landing/landing-page.tsx"

export async function generateMetadata(
  props: LandingRouteProps
): Promise<Metadata> {
  return documentMetadata("home", await routeLanguage(props))
}

export default async function Page(props: LandingRouteProps) {
  return <LandingPage language={await routeLanguage(props)} />
}
