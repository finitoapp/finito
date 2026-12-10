import type { Metadata } from "next"
import { documentMetadata } from "@/core/landing-head.ts"
import { type LandingRouteProps, routeLanguage } from "@/core/landing-route.ts"
import { LandingTechPage } from "@/features/landing/landing-tech-page.tsx"

export async function generateMetadata(
  props: LandingRouteProps
): Promise<Metadata> {
  return documentMetadata("tech", await routeLanguage(props))
}

export default async function Page(props: LandingRouteProps) {
  return <LandingTechPage language={await routeLanguage(props)} />
}
