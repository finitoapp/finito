import type { Metadata } from "next"
import { documentMetadata } from "@/core/landing-head.ts"
import { type LandingRouteProps, routeLanguage } from "@/core/landing-route.ts"
import { LandingTerminalPage } from "@/features/landing/landing-terminal-page.tsx"

export async function generateMetadata(
  props: LandingRouteProps
): Promise<Metadata> {
  return documentMetadata("terminal", await routeLanguage(props))
}

export default async function Page(props: LandingRouteProps) {
  return <LandingTerminalPage language={await routeLanguage(props)} />
}
