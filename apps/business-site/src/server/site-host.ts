import {
  type SiteSlug,
  validateSiteSlug,
} from "@payky/core/modules/business-site/business-site-types"

/** Finito's domain: its landing at the apex, business sites under it. */
const siteDomain = "finito.fit"
/** The one host business sites are served from today (business-site/0006). */
const sitesHost = `sites.${siteDomain}`

/** Finito's landing, where the sites host's root redirects. */
export const finitoUrl = `https://${siteDomain}`

/** The origin of every site's public address: `siteUrl` and the routing both read it. */
export const siteOrigin = `https://${sitesHost}`

/** A business site's public address, `https://sites.finito.fit/<slug>`. */
export const siteUrl = (slug: SiteSlug): string => `${siteOrigin}/${slug}`

/**
 * The route a business site's page renders at, behind its address: what the
 * proxy rewrites to and what `revalidatePath` takes, never a public URL.
 */
export const sitePath = (slug: string): string => `/s/${slug}`

export type SiteRoute =
  | { readonly type: "rewrite"; readonly pathname: string }
  | { readonly type: "redirect"; readonly url: string }
  | { readonly type: "pass" }
  | { readonly type: "notFound" }

const notFound: SiteRoute = { type: "notFound" }

const isDevHost = (hostname: string): boolean =>
  hostname === "localhost" ||
  hostname === "127.0.0.1" ||
  hostname.endsWith(".vercel.app")

/** The paths of `sites.finito.fit`, and of a dev or preview host. */
const routeSitesPath = (pathname: string): SiteRoute => {
  if (pathname.startsWith("/api/")) return { type: "pass" }
  if (pathname === "/") return { type: "redirect", url: finitoUrl }
  // One segment only: `/bistro/x` holds a slash, which no slug does.
  const slug = validateSiteSlug(pathname.slice(1))
  return slug.ok
    ? { type: "rewrite", pathname: sitePath(slug.value) }
    : notFound
}

/**
 * Where a request goes by its `Host` (business-site/0006):
 *
 * - `sites.finito.fit` serves `/api/*`, a site at `/<slug>` (rewritten to
 *   `/s/<slug>`) and redirects `/` to `finito.fit`. Anything else, `/s/<slug>`
 *   itself included, answers 404, so a site has exactly one public URL.
 * - With `allowDevHosts` (any deployment but production), `localhost`,
 *   `127.0.0.1` and `*.vercel.app` route exactly like `sites.finito.fit`.
 * - Dormant until slugs get a certificate: `<slug>.finito.fit` serves its site
 *   at `/`, rewritten to `/s/<slug>`. Any other path lands under it and
 *   answers 404, so one site's host never shows another site or the API.
 * - Anything else — the apex, another domain, a reserved or malformed slug,
 *   a deeper subdomain — answers 404.
 */
export const routeSiteRequest = ({
  host,
  pathname,
  allowDevHosts,
}: {
  readonly host: string
  readonly pathname: string
  readonly allowDevHosts: boolean
}): SiteRoute => {
  // A fully qualified host may end in a dot (`bistro.finito.fit.`).
  const hostname = host.toLowerCase().replace(/:\d+$/u, "").replace(/\.$/u, "")
  if (hostname === sitesHost || (allowDevHosts && isDevHost(hostname)))
    return routeSitesPath(pathname)
  if (!hostname.endsWith(`.${siteDomain}`)) return notFound

  const slug = validateSiteSlug(hostname.slice(0, -`.${siteDomain}`.length))
  if (!slug.ok) return notFound
  return {
    type: "rewrite",
    pathname: `${sitePath(slug.value)}${pathname === "/" ? "" : pathname}`,
  }
}
