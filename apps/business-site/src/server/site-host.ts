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

/** The public address of a site's offers, `https://sites.finito.fit/<slug>/menu`. */
export const siteMenuUrl = (slug: SiteSlug): string => `${siteUrl(slug)}/menu`

/**
 * A site's path on the host serving it, `/<slug>`: what links between a
 * site's pages take, so they stay on that host (a preview or `localhost`
 * too) and navigate through Next's router.
 */
// ponytail: right for `sites.finito.fit` and the dev hosts only; the dormant
// `<slug>.finito.fit` serves the same pages at `/` and `/menu`.
export const siteHref = (slug: SiteSlug): string => `/${slug}`

/** The path of a site's offers on the host serving it, like `siteHref`. */
export const siteMenuHref = (slug: SiteSlug): string => `${siteHref(slug)}/menu`

/**
 * The route a business site's page renders at, behind its address: what the
 * proxy rewrites to and what `revalidatePath` takes, never a public URL.
 */
export const sitePath = (slug: string): string => `/s/${slug}`

/** The route of a site's offers behind `siteMenuUrl`, like `sitePath`. */
export const siteMenuPath = (slug: string): string => `${sitePath(slug)}/menu`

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

/** `/<slug>` or `/<slug>/menu`: a slug holds no slash, so `/s/bistro` is no slug. */
const sitesPathPattern = /^\/([^/]+)(\/menu)?$/u

/** The paths of `sites.finito.fit`, and of a dev or preview host. */
const routeSitesPath = (pathname: string): SiteRoute => {
  if (pathname.startsWith("/api/")) return { type: "pass" }
  if (pathname === "/") return { type: "redirect", url: finitoUrl }
  const match = sitesPathPattern.exec(pathname)
  const slug = validateSiteSlug(match?.[1] ?? "")
  if (!slug.ok) return notFound
  return {
    type: "rewrite",
    pathname:
      match?.[2] === undefined
        ? sitePath(slug.value)
        : siteMenuPath(slug.value),
  }
}

/**
 * Where a request goes by its `Host` (business-site/0006):
 *
 * - `sites.finito.fit` serves `/api/*`, a site at `/<slug>` (rewritten to
 *   `/s/<slug>`), its offers at `/<slug>/menu` (rewritten to `/s/<slug>/menu`)
 *   and redirects `/` to `finito.fit`. Anything else, `/s/<slug>` and
 *   `/s/<slug>/menu` themselves included, answers 404, so each page has
 *   exactly one public URL.
 * - With `allowDevHosts` (any deployment but production), `localhost`,
 *   `127.0.0.1` and `*.vercel.app` route exactly like `sites.finito.fit`.
 * - Dormant until slugs get a certificate: `<slug>.finito.fit` serves its site
 *   at `/`, rewritten to `/s/<slug>`, and its offers at `/menu`. Any other
 *   path lands under it and answers 404, so one site's host never shows
 *   another site or the API.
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
