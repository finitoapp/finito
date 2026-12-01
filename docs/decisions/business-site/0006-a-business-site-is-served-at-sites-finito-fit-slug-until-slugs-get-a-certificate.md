# 0006 A business site is served at `sites.finito.fit/<slug>` until slugs get a certificate of their own

Status: superseded by business-site/0011
Date: 2026-11-29

## Context

Each business site was first to live at `<slug>.finito.fit`. Vercel issues a `*.finito.fit` certificate
only through a DNS challenge at `_acme-challenge.finito.fit`, and serving that
name means delegating it to Vercel's nameservers. `live-relay.finito.fit` is
proxied through Cloudflare, whose edge certificate (`finito.fit`,
`live-relay.finito.fit`, `*.live-relay.finito.fit`) Cloudflare renews through
TXT records at that very name: a delegation would break the renewal and, with
it, TLS on the live relay (`docs/finito-deployment.md`, "Domains").
`sites.finito.fit`, an explicit host, gets its certificate through the HTTP
challenge and needs nothing of the sort.

## Decision

Every business site lives under the one host `sites.finito.fit`, at
`https://sites.finito.fit/<slug>`, which is its one public address
(`routeSiteRequest` in `apps/business-site/src/server/site-host.ts`):

- `/<slug>`, one path segment that `validateSiteSlug` accepts, is rewritten
  to the page's route `/s/<slug>`; `/api/*` is the API; `/` redirects to
  `https://finito.fit`; everything else answers 404, `/s/<slug>` itself
  included, so no second URL serves a site. Next's own assets (`/_next/*`)
  stay outside the proxy. offer/0003 narrows this: `/<slug>/menu`, rewritten
  to `/s/<slug>/menu`, serves the site's offers.
- Outside production, `localhost`, `127.0.0.1` and `*.vercel.app` route
  exactly like `sites.finito.fit`.
- `siteUrl` names the address in the registration answer, the page's
  canonical link and its JSON-LD `url`, from one origin (`siteOrigin`).
  Finito builds the same address from `EXPO_PUBLIC_FINITO_SITES_URL` (default
  `https://sites.finito.fit`) before the site answers.
- `revalidatePath` keeps taking `/s/<slug>`: with a rewrite it wants the
  route the page is cached under, not the public path.
- `<slug>.finito.fit` stays in the routing, still tested, but dormant: no
  page names it, and it switches on once slugs get a certificate. The slug
  keeps the DNS label format and the reserved subdomains for that day.

## Alternatives considered

- **Each slug as its own project domain**, added at registration: the HTTP
  challenge works per host, but without a per-host TXT record it needs
  `finito.fit` owned by the `josef-ks-projects` team, and it is claimed
  elsewhere today.
- **A wildcard certificate issued by hand**, with a TXT record at
  `_acme-challenge.finito.fit` beside Cloudflare's: renewed every 90 days by
  hand, or automated with a Cloudflare API token, both work and a failure
  mode nobody watches yet.
- **Unproxying `live-relay.finito.fit`**, then delegating the challenge: the
  live relay loses Cloudflare in front of it.

## Consequences

- A site's address is longer than the plan's, and the slug reads as a path,
  not a host. Every site shares one origin, so they share cookies and storage
  too; the pages set none, and a merchant's text never becomes script.
- Moving to `<slug>.finito.fit` later is a new decision: the old path then
  needs a redirect, since links to it will exist.
- Only `sites.finito.fit` needs its `_vercel` TXT record now; `*.finito.fit`
  stays attached to the project, unverified.

## Enforced by

- `apps/business-site/src/server/site-host.test.ts > routeSiteRequest > serves a site at sites.finito.fit/<slug>, its one public address`
- `apps/business-site/src/server/site-host.test.ts > routeSiteRequest > serves the API on sites.finito.fit and redirects its root to finito.fit`
- `apps/business-site/src/server/site-host.test.ts > routeSiteRequest > answers 404 on sites.finito.fit for /s/<slug> and any other path`
- `apps/business-site/src/server/site-host.test.ts > routeSiteRequest > routes dev and preview hosts like sites.finito.fit outside production only`
- `apps/business-site/src/server/site-host.test.ts > routeSiteRequest > still rewrites a dormant <slug>.finito.fit host to its page, and any other path under it`
- `apps/business-site/src/app/s/[slug]/page.test.tsx > business site page > serves the registered address while the row names a slug not registered yet`
- `apps/business-site/src/app/s/[slug]/page.test.tsx > business site page > renders the row as escaped text with links, metadata and JSON-LD`
- `apps/business-site/src/server/site-api.test.ts > registerSite > registers the slug read from the owner's data and revalidates its page`
- `apps/native-app/src/features/website/website-registration.test.ts > the site's address > is a path on the sites host`

That the proxy's matcher leaves `/_next/*` alone is its `config` export,
which Next reads and no test does.
