# 0011 An account connects to many sites, each with its pages and API under its slug

Status: accepted
Date: 2026-11-30

## Context

business-site/0006 put every business site under the one host
`sites.finito.fit`, at `/<slug>`, until slugs get a certificate of their
own; its reasons, the wildcard certificate that would break the live
relay's, still hold. It served one page per site, `/api/*` as the one API,
and offer/0003 added `/<slug>/menu`. Sites are now created by the admin
(business-site/0008), an account may connect to several, a template has
pages of its own (business-site/0010), and each site has an API of its own
that Finito reaches from the site's URL alone.

## Decision

- **Many sites per account.** Each site the account connects to is one
  `businessSiteConnection` row, keyed by the site's URL
  (`businessSiteConnectionId`), so two devices pairing the same site write
  one row. The Website tab lists them; each has its own form, token and
  status.
- **One host, one address per site** (restating business-site/0006): every
  site lives at `https://sites.finito.fit/<slug>`, `routeSiteRequest` in
  `apps/business-site/src/server/site-host.ts` routes by host and path, and
  `siteUrl` and `sitePageUrl` name the public addresses. Outside
  production, `localhost`, `127.0.0.1` and `*.vercel.app` route exactly
  like `sites.finito.fit`. `<slug>.finito.fit` stays routed, tested and
  dormant until slugs get a certificate, serving the same pages at `/` and
  `/<page>` and the API at `/api…`.
- **A site's pages** are `/<slug>` and `/<slug>/<page>`, a page one
  lowercase word, rewritten to `/s/<slug>` and `/s/<slug>/<page>`, which one
  route renders from the site's template (`templates[site.template].pages`).
  A page the template lacks answers 404, and no template names a page
  `api`.
- **A site's API** is `/<slug>/api` and `/<slug>/api/<endpoint>`,
  rewritten to `/api/sites/<slug>/…`, so its base is always the site's URL
  plus `/api`.
- **The admin API** at `/api/admin/*` passes through; `/` redirects to
  `https://finito.fit`. Everything else answers 404, the internal
  `/s/<slug>…` and `/api/sites/…` routes included, so each page and
  endpoint has exactly one public URL. `api` is a reserved slug, so no site
  meets the admin API.
- **`revalidatePath`** takes the route a page is cached under
  (`sitePath`), never the public path, and a publish revalidates every page
  of the site's template.

This replaces business-site/0006.

## Alternatives considered

- **One site per account**, as before: a business with two premises, or a
  menu page apart from its main site, would need two accounts.
- **Each slug as its own project domain, a wildcard certificate by hand, or
  unproxying the live relay**: business-site/0006 weighed and rejected
  them; nothing changed there.
- **The site API at `/api/sites/<slug>`**: a second public address per
  endpoint, and Finito would need the host beside the site's URL.

## Consequences

- Every site shares one origin, and so cookies and storage; the pages set
  none, and a merchant's text never becomes script.
- Moving to `<slug>.finito.fit` later is a decision of its own: the old
  paths then need a redirect, since links to them will exist.
- Another kind of path under a slug, beside its pages and its API, is a
  decision of its own.

## Enforced by

- `apps/business-site/src/server/site-host.test.ts > routeSiteRequest > serves a site at sites.finito.fit/<slug>, its one public address`
- `apps/business-site/src/server/site-host.test.ts > routeSiteRequest > serves a site's pages at sites.finito.fit/<slug>/<page>, a page one lowercase word`
- `apps/business-site/src/server/site-host.test.ts > routeSiteRequest > serves a site's API at sites.finito.fit/<slug>/api`
- `apps/business-site/src/server/site-host.test.ts > routeSiteRequest > passes the admin API, and redirects the root to finito.fit`
- `apps/business-site/src/server/site-host.test.ts > routeSiteRequest > answers 404 on sites.finito.fit for the internal routes and any other path`
- `apps/business-site/src/server/site-host.test.ts > routeSiteRequest > routes dev and preview hosts like sites.finito.fit outside production only`
- `apps/business-site/src/server/site-host.test.ts > routeSiteRequest > still serves a dormant <slug>.finito.fit host's pages and API, and nothing else`
- `apps/business-site/src/server/site-host.test.ts > routeSiteRequest > answers 404 for the apex, other domains and reserved or malformed slugs`
- `apps/business-site/src/templates/templates.test.ts > templates > every page is one the proxy rewrites to, never the site API`
- `apps/business-site/src/app/s/[slug]/[[...page]]/page.test.tsx > business site page > answers 404 for a page the template lacks, and for the menu page without a menu`
- `apps/business-site/src/app/s/[slug]/[[...page]]/page.test.tsx > business site page > titles every page by the site, and points its canonical link at the page's public address`
- `apps/business-site/src/server/site-api.test.ts > publishContent > stores a push the manifest takes and revalidates every page of the template`
- `packages/core/src/modules/business-site/business-site-actions.test.ts > site connection actions > save the form, store a manifest and disconnect, under the app owner`
- `apps/native-app/src/features/shared/site-connection.test.ts > a connected site > is named by its name field, else by its slug`

That the proxy's matcher leaves `/_next/*` alone is its `config` export,
which Next reads and no test does.
