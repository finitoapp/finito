# 0007 A site's menu page shows the offer its form picks, while it is live

Status: accepted
Date: 2026-11-30

## Context

offer/0003 showed every offer published and valid now at `/<slug>/menu`,
read from the offer owner the site row linked. A site now renders a
template from pushed content (business-site/0009), and the `basic`
template's form has a `menu` field of type `offer` that picks one offer
(business-site/0010). An offer is a draft or published and may hold for a
window only, a lunch menu for one day, so between two lunch menus none may
be live while links to the menu stay where they were shared.

## Decision

The `basic` template's menu page, `sites.finito.fit/<slug>/menu`
(business-site/0011), shows the offer its `menu` field picks.

- **What it shows** (`shownPublicOffer`): the offer while it is
  `published` and now is within `validFrom`–`validTo`, both bounds
  included, an open bound never ending it (`isOfferLive`). Sections and
  lines keep their order; a sold-out line is struck through, a hidden one
  left out, and so is a section left with no line.
- **404 or a note.** The page answers 404 while the field picks no offer.
  A picked offer that is not live answers 200 with a note and a link back
  to the site, so the site's link and any link a merchant shared keep
  working. The home page links the menu while the field holds an offer,
  live or not.
- **Time.** Validity is stored in epoch ms, so comparing it with now needs
  no timezone, and shown in Europe/Prague, where the merchant set it; an
  account has no timezone yet. The site decides at render time, so a
  window opening or closing needs no push.
- **Rebuilt like every page** (business-site/0009): ISR with
  `revalidate = 60`, rebuilt at once when a push is accepted.

This replaces offer/0003.

## Alternatives considered

- **Every live offer, as offer/0003 showed**: a site could not choose what
  it shows, and two sites of one account would show the same.
- **A 404 when the offer is not live**: the site's link, and any link a
  merchant printed or shared, would break every day between two lunch
  menus.
- **Finito pushing only a live offer**: the site would need a push at the
  start and the end of every window.

## Consequences

- `now` is the rebuild's, so an offer can show up to a minute past its
  end, or appear as late after its start.
- A merchant outside Prague's timezone sees validity in Prague's time until
  accounts get a timezone of their own.
- Showing two offers on one site takes a template with two `offer` fields.

## Enforced by

- `apps/business-site/src/templates/basic/basic-template.test.tsx > basic menu page > shows the chosen offer while it is live, with its validity in Prague`
- `apps/business-site/src/templates/basic/basic-template.test.tsx > basic menu page > shows sections and lines in order: a sold-out line struck through, hidden lines and empty sections left out`
- `apps/business-site/src/templates/basic/basic-template.test.tsx > basic menu page > answers 200 with a note and a link back to the site while the offer is not live`
- `apps/business-site/src/templates/basic/basic-template.test.tsx > basic menu page > answers 404 while no offer is chosen`
- `apps/business-site/src/templates/basic/basic-template.test.tsx > basic home page > links the menu page only while the menu field holds an offer, live or not`
- `apps/business-site/src/app/s/[slug]/[[...page]]/page.test.tsx > business site page > answers 404 for a page the template lacks, and for the menu page without a menu`
- `packages/core/src/integrations/business-site/site-template-contract.test.ts > public offer > shows while live, without hidden lines and the sections they empty`
- `packages/core/src/modules/offer/offer-utils.test.ts > isOfferLive > holds from validFrom to validTo, both included`
- `packages/core/src/modules/offer/offer-utils.test.ts > isOfferLive > an open bound never ends it, a draft is never live`

The one-minute window is the page's `revalidate` export, which Next reads
and no test does.
