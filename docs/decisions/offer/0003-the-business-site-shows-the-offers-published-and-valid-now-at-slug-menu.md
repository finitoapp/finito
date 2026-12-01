# 0003 The business site shows the offers published and valid now at `/<slug>/menu`

Status: superseded by offer/0007
Date: 2026-11-30

## Context

Guests read a business's offers on its business site, which reaches them
through the site row's link (offer/0001). business-site/0006 gave each site
one public address, `sites.finito.fit/<slug>`, and answered 404 for every
other path. An offer is a draft or published and may hold for a window
only, a lunch menu for one day, so between two lunch menus none may be
live while links to the menu stay where they were shared.

## Decision

- **A second path beside the site.** `sites.finito.fit/<slug>/menu` is
  rewritten to `/s/<slug>/menu` (`routeSiteRequest`), as `/<slug>` is to
  `/s/<slug>`. `/s/<slug>/menu` itself answers 404, like `/s/<slug>`, and so
  does any other path under a slug; a site whose slug is `menu` keeps
  `/menu` and has its offers at `/menu/menu`. This narrows business-site/0006's
  "everything else answers 404". The site page links its offers only while
  its row links an offer owner.
- **What it shows.** The offers live now (`toPublicOffers`): `published`, and
  now within `validFrom`–`validTo`, both bounds included, an open bound never
  ending it (`isOfferLive`). The soonest to end comes first, open-ended ones
  last, then by name. Sections and lines keep their order; a sold-out line
  is struck through, a hidden one left out, and so is a section left with no
  line. A deleted offer or section takes its children with it.
- **404 or empty.** The page answers 404, reading no offers, when no
  published site is served at the slug (business-site/0003) or its row links
  no offer owner. A site that links offers with none live answers 200 with a
  note and a link back to the site.
- **Time.** Validity is stored in epoch ms, so comparing it with now needs
  no timezone, and shown in Europe/Prague, where the merchant set it; an
  account has no timezone yet.
- **Rebuilt like the site page** (business-site/0003): ISR with
  `revalidate = 60`. A failed read of the site or of the offers throws, and
  Next keeps serving the last good page. A registration revalidates
  `/s/<slug>/menu` together with `/s/<slug>`. The canonical link is the
  public address (`siteMenuUrl`), and the copy is Czech, as the site page's.

## Alternatives considered

- **A 404 when no offer is live**: the site's link, and any link a merchant
  printed or shared, would break every day between two lunch menus.

## Consequences

- `now` is the rebuild's, so an offer can show up to a minute past its end,
  or appear as late after its start.
- Each rebuild downloads the offer owner's whole history (offer/0001).
- A merchant outside Prague's timezone sees validity in Prague's time until
  accounts get a timezone of their own.
- business-site/0006's paths gain one; another path under a slug is a
  decision of its own.

## Enforced by

- `apps/business-site/src/server/site-host.test.ts > routeSiteRequest > serves a site's offers at sites.finito.fit/<slug>/menu`
- `apps/business-site/src/server/site-host.test.ts > routeSiteRequest > answers 404 on sites.finito.fit for /s/<slug> and any other path`
- `apps/business-site/src/app/s/[slug]/page.test.tsx > business site page > links the offers only when the row links an offer owner`
- `apps/business-site/src/app/s/[slug]/menu/page.test.tsx > business site menu page > shows the published offers valid now, the soonest to end first, with their validity in Prague`
- `apps/business-site/src/app/s/[slug]/menu/page.test.tsx > business site menu page > shows sections and lines in order: a sold-out line struck through, hidden lines and empty sections left out`
- `apps/business-site/src/app/s/[slug]/menu/page.test.tsx > business site menu page > answers 200 with a note and a link back to the site when no offer is live`
- `apps/business-site/src/app/s/[slug]/menu/page.test.tsx > business site menu page > answers 404, reading no offers, when the site links no offer owner or is not served`
- `apps/business-site/src/app/s/[slug]/menu/page.test.tsx > business site menu page > throws when the offers cannot be read, so ISR keeps serving the last good page`
- `apps/business-site/src/app/s/[slug]/menu/page.test.tsx > business site menu page > titles the page by the site and points the canonical link at the public menu address`
- `packages/core/src/modules/offer/offer-utils.test.ts > isOfferLive > holds from validFrom to validTo, both included`
- `packages/core/src/modules/offer/offer-utils.test.ts > isOfferLive > an open bound never ends it, a draft is never live`
- `packages/core/src/modules/offer/offer-utils.test.ts > toPublicOffers > never reaches the children of a parent left out as deleted`
- `apps/business-site/src/server/site-api.test.ts > registerSite > registers the slug read from the owner's data and revalidates its page`

The one-minute window is the menu page's `revalidate` export, which Next
reads and no test does.
