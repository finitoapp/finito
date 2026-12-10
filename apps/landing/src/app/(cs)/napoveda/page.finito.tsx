import type { Metadata } from "next"
import { documentMetadata } from "@/core/landing-head.ts"
import { type LandingRouteProps, routeLanguage } from "@/core/landing-route.ts"
import { HelpIndexPage } from "@/features/help/help-pages.tsx"

export async function generateMetadata(
  props: LandingRouteProps
): Promise<Metadata> {
  return documentMetadata("help", await routeLanguage(props))
}

export default async function Page(props: LandingRouteProps) {
  return <HelpIndexPage language={await routeLanguage(props)} />
}
