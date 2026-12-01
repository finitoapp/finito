import {
  type SiteSlug,
  validateSiteSlug,
} from "@payky/core/modules/business-site/business-site-types"

/** Finito's domain: its landing at the apex, business sites under it. */
const siteDomain = "finito.fit"
/** The one host business sites are served from today (business-site/0011). */
const sitesHost = `sites.${siteDomain}`

/** Finito's landing, where the sites host's root redirects. */
export const finitoUrl = `https://${siteDomain}`

/** The origin of every site's public address: `siteUrl` and the routing both read it. */
export const siteOrigin = `https://${sitesHost}`

/** `/<page>` after a site's path, nothing for its home page (`""`). */
const pageSuffix = (page: string): string => (page === "" ? "" : `/${page}`)

/** A business site's public address, `https://sites.finito.fit/<slug>`. */
export const siteUrl = (slug: SiteSlug): string => `${siteOrigin}/${slug}`

/**
 * A site's URL as the APIs answer it: `siteUrl` in production, else on the
 * host the request came to, so a dev or preview site pairs and publishes
 * there.
 */
export const answeredSiteUrl = (
  request: Request,
  slug: SiteSlug,
  isProduction: boolean
): string =>
  isProduction ? siteUrl(slug) : `${new URL(request.url).origin}/${slug}`

/** The public address of a site's page, `https://sites.finito.fit/<slug>/<page>`. */
export const sitePageUrl = (slug: SiteSlug, page: string): string =>
  `${siteUrl(slug)}${pageSuffix(page)}`

/**
 * A site page's path on the host serving it, `/<slug>/<page>`: what links
 * between a site's pages take, so they stay on that host (a preview or
 * `localhost` too) and navigate through Next's router.
 */
// ponytail: right for `sites.finito.fit` and the dev hosts only; the dormant
// `<slug>.finito.fit` serves the same pages at `/` and `/<page>`.
export const siteHref = (slug: SiteSlug, page = ""): string =>
  `/${slug}${pageSuffix(page)}`

/**
 * The route a site's page renders at, behind its address: what the proxy
 * rewrites to and what `revalidatePath` takes, never a public URL.
 */
export const sitePath = (slug: string, page = ""): string =>
  `/s/${slug}${pageSuffix(page)}`

/** The route of a site API endpoint behind `<site url>/api/<endpoint>`. */
const siteApiPath = (slug: string, endpoint = ""): string =>
  `/api/sites/${slug}${pageSuffix(endpoint)}`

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

/** `/api` or `/api/<endpoint>` under a site: its API. */
const siteApiPattern = /^\/api(?:\/([a-z]+))?$/u
/** Nothing or `/<page>` under a site, a page one lowercase word. */
const sitePagePattern = /^(?:\/([a-z]+))?$/u

/** What follows a site's slug: its API, one of its pages, or nothing. */
const routeUnderSite = (slug: SiteSlug, rest: string): SiteRoute => {
  const api = siteApiPattern.exec(rest)
  if (api !== null)
    return { type: "rewrite", pathname: siteApiPath(slug, api[1]) }
  const page = sitePagePattern.exec(rest)
  if (page !== null)
    return { type: "rewrite", pathname: sitePath(slug, page[1]) }
  return notFound
}

/** A slug holds no slash, so `/s/bistro` names the slug `s`. */
const sitesPathPattern = /^\/([^/]+)(.*)$/u

/** The paths of `sites.finito.fit`, and of a dev or preview host. */
const routeSitesPath = (pathname: string): SiteRoute => {
  if (pathname.startsWith("/api/admin/")) return { type: "pass" }
  if (pathname === "/") return { type: "redirect", url: finitoUrl }
  // `api` is a reserved slug, so any other `/api/…` lands here as a 404.
  const match = sitesPathPattern.exec(pathname)
  const slug = validateSiteSlug(match?.[1] ?? "")
  if (!slug.ok) return notFound
  return routeUnderSite(slug.value, match?.[2] ?? "")
}

/**
 * Where a request goes by its `Host` (business-site/0011):
 *
 * - `sites.finito.fit` serves a site's pages at `/<slug>` and
 *   `/<slug>/<page>` (rewritten to `/s/<slug>` and `/s/<slug>/<page>`, a page
 *   one lowercase word), its API at `/<slug>/api` and `/<slug>/api/<endpoint>`
 *   (rewritten to `/api/sites/<slug>/…`), the admin API at `/api/admin/*`,
 *   and redirects `/` to `finito.fit`. Anything else, `/s/…` and
 *   `/api/sites/…` themselves included, answers 404, so each page and
 *   endpoint has exactly one public URL.
 * - With `allowDevHosts` (any deployment but production), `localhost`,
 *   `127.0.0.1` and `*.vercel.app` route exactly like `sites.finito.fit`.
 * - Dormant until slugs get a certificate: `<slug>.finito.fit` serves the
 *   same site at `/` and `/<page>`, and its API at `/api…`. Anything else
 *   answers 404, so one site's host never shows another site or the admin
 *   API.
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
  return routeUnderSite(slug.value, pathname === "/" ? "" : pathname)
}
