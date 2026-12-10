"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import type { ComponentProps } from "react"

/**
 * A link to one of the landing's documents through Next's router, which
 * prefetches the page once the link is in view (landing/0022): `href` is the
 * route `landingRoute` makes of the address. Not the page being read: Next
 * would download its payload again, on every page that links to itself.
 */
export function RouteLink({
  href,
  ...props
}: Omit<ComponentProps<typeof Link>, "href" | "prefetch"> & {
  readonly href: string
}) {
  const here = usePathname() === href.replace(/[#?].*$/u, "")
  return <Link href={href} prefetch={here ? false : null} {...props} />
}
