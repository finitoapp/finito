import type { Metadata } from "next"
import { documentMetadata } from "@/core/landing-head.ts"
import { type LandingRouteProps, routeLanguage } from "@/core/landing-route.ts"
import { LandingCertificatePage } from "@/features/landing/landing-certificate-page.tsx"

export async function generateMetadata(
  props: LandingRouteProps
): Promise<Metadata> {
  return documentMetadata("certificate", await routeLanguage(props))
}

export default async function Page(props: LandingRouteProps) {
  return <LandingCertificatePage language={await routeLanguage(props)} />
}
