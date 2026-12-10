import type { Metadata } from "next"
import { documentMetadata } from "@/core/landing-head.ts"
import { type LandingRouteProps, routeLanguage } from "@/core/landing-route.ts"
import { LandingStartPage } from "@/features/start/landing-start-page.tsx"

export async function generateMetadata(
  props: LandingRouteProps
): Promise<Metadata> {
  return documentMetadata("start", await routeLanguage(props))
}

export default async function Page(props: LandingRouteProps) {
  return <LandingStartPage language={await routeLanguage(props)} />
}
