import type { ComponentProps } from "react"
import { landingPaths } from "@/core/landing-site.ts"

/** The `basePath` of the brand under test, as `next.config.ts` sets it. */
const basePath = landingPaths.cs === "/" ? "" : landingPaths.cs

/**
 * `next/link` as the static export renders it, for the tests: an `<a>` with
 * the `basePath` before its route, marked `data-router-link` so a test can
 * tell a move through the router from a document load (landing/0022). Next's
 * own reads the `basePath` once per process, which a test presenting Finito
 * could not change.
 */
export default function Link({
  href,
  prefetch: _prefetch,
  ...props
}: Omit<ComponentProps<"a">, "href"> & {
  readonly href: string
  readonly prefetch?: boolean | null
}) {
  const [, pathname = "", rest = ""] = /^([^#?]*)(.*)$/u.exec(href) ?? []
  const path = basePath !== "" && pathname === "/" ? "" : pathname
  return <a href={`${basePath}${path}${rest}`} {...props} data-router-link="" />
}

/** `next/navigation`'s router, which only a move would use. */
export const useRouter = () => ({
  push: (_route: string) => {},
  replace: (_route: string, _options?: { readonly scroll?: boolean }) => {},
})

/** The page under test is none of the landing's routes. */
export const usePathname = () => ""
