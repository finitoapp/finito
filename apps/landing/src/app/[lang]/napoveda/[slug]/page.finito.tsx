import type { Metadata } from "next"
import { documentMetadata } from "@/core/landing-head.ts"
import {
  generateHelpSlugParams,
  type LandingRouteProps,
  routeHelpSlug,
  routeLanguage,
} from "@/core/landing-route.ts"
import { HelpGuidePage } from "@/features/help/help-pages.tsx"

export const dynamicParams = false
export const generateStaticParams = generateHelpSlugParams

export async function generateMetadata(
  props: LandingRouteProps
): Promise<Metadata> {
  return documentMetadata(
    `help/${await routeHelpSlug(props)}`,
    await routeLanguage(props)
  )
}

export default async function Page(props: LandingRouteProps) {
  return (
    <HelpGuidePage
      language={await routeLanguage(props)}
      slug={await routeHelpSlug(props)}
    />
  )
}
