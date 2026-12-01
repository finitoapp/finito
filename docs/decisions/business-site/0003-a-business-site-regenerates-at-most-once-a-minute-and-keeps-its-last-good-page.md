# 0003 A business site regenerates at most once a minute and keeps its last good page when the relay fails

Status: superseded by business-site/0009
Date: 2026-11-29

## Context

A business site's content lives on the relay, under its owner
(business-site/0001). Reading it on every visit would cost a relay read per
request and blank the site whenever the relay is down or slow. The number of
sites has no bound, so no build may sync every owner, and a site nobody
visits should cost nothing.

## Decision

`apps/business-site` renders `/s/[slug]` with Next's incremental static
regeneration: `revalidate = 60`, `dynamicParams = true` and
`generateStaticParams` returning `[]`, behind the public
`sites.finito.fit/<slug>` the proxy rewrites to it (business-site/0006). A
page is built on the first visit to its address and rebuilt at most once a
minute while people visit it.

- **A failed read throws.** A relay error, a timeout or a history the key
  does not read throws from the page, and Next keeps serving the last good
  page.
- **404 is an answer, not a failure.** The page answers 404 only when the
  registry serves no owner at the slug (no `site:<slug>`, an owner whose
  `owner:` pointer names another slug, or one taken down,
  business-site/0005), the owner holds no row, or `published` is off.
- **The registry decides the address, the row the content.** The page never
  compares the row's slug with the address: after a slug change the old
  address keeps serving the row until the new slug is registered, and the
  page's URL and fallback title are the address's.
- **Registration revalidates.** A claim revalidates the new address, which a
  visit before it may have cached as a 404, and the old one after a slug
  change (business-site/0002). It names the page's route, `/s/<slug>`:
  with a rewrite, `revalidatePath` wants the destination.

## Alternatives considered

- **Rendering every request**: a relay read per visit, and a relay outage
  takes every site down.
- **Generating every site at build time**: the build would sync every owner
  and grow with their number.
- **Revalidating on demand after every edit**: Finito would have to call the
  site after each save; left out of the first version.
- **A snapshot stored at registration**: every edit would have to register
  again to show.

## Consequences

- An edit shows within a minute, plus the time the save takes to reach the
  relay, and switching `published` off takes as long.
- A site whose relay goes dark keeps its last page until the project is
  deployed again, which starts a fresh cache.
- The first visit to a new address waits for one cold read, and fails if
  that read does, since there is no earlier page to keep.

## Enforced by

- `apps/business-site/src/app/s/[slug]/page.test.tsx > business site page > throws when the read fails, so ISR keeps serving the last good page`
- `apps/business-site/src/app/s/[slug]/page.test.tsx > business site page > answers 404 for a slug the registry lacks, no row or an unpublished row`
- `apps/business-site/src/app/s/[slug]/page.test.tsx > business site page > serves the registered address while the row names a slug not registered yet`
- `apps/business-site/src/app/s/[slug]/page.test.tsx > business site page > answers 404 at an address the owner moved from, or for an owner taken down`
- `apps/business-site/src/app/s/[slug]/page.test.tsx > business site page > answers 404 for a reserved address`
- `apps/business-site/src/server/site-registry.test.ts > createStoreSiteRegistry > serves a slug only while the owner's pointer names it`
- `apps/business-site/src/server/site-api.test.ts > registerSite > registers the slug read from the owner's data and revalidates its page`
- `apps/business-site/src/server/site-api.test.ts > registerSite > revalidates the old address too after a slug change`

The one-minute window is the page's `revalidate` export, which Next reads
and no test does.
