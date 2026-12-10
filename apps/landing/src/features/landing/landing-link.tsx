import type { ComponentProps } from "react"
import { landingRoute } from "@/core/landing-documents.ts"
import { RouteLink } from "@/features/landing/route-link.tsx"

/**
 * A link a server component renders (landing/0022): to one of the landing's
 * documents through Next's router (`RouteLink`), which prefetches the page
 * and moves there without a document load; to anything else (the app, a
 * file, another site, an anchor on the page) a plain link. A client
 * component gets `landingRoute`'s result as a prop and renders `RouteLink`
 * itself.
 */
export function LandingLink({
  href,
  ...props
}: Omit<ComponentProps<"a">, "href"> & { readonly href: string }) {
  const route = landingRoute(href)
  return route === undefined ? (
    <a href={href} {...props} />
  ) : (
    <RouteLink href={route} {...props} />
  )
}
