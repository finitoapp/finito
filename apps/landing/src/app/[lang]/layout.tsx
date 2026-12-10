import type { ReactNode } from "react"
import {
  generateLanguageParams,
  type LandingRouteProps,
  routeLanguage,
} from "@/core/landing-route.ts"
import {
  LandingRootLayout,
  landingViewport,
} from "@/features/landing/landing-root-layout.tsx"

export const dynamicParams = false
export const generateStaticParams = generateLanguageParams
export const viewport = landingViewport

/** English and Slovak, under `/en` and `/sk`. */
export default async function LanguageLayout(
  props: LandingRouteProps & { readonly children: ReactNode }
) {
  return (
    <LandingRootLayout language={await routeLanguage(props)}>
      {props.children}
    </LandingRootLayout>
  )
}
