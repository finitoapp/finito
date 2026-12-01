# 0005 A takedown blocks the site owner, so it sticks

Status: superseded by business-site/0008
Date: 2026-11-29

## Context

A business site at `sites.finito.fit/<slug>` (business-site/0006) shows
whatever its merchant writes (business-site/0001), and anyone with Finito
can claim a free slug (business-site/0002). Sooner or later a site has to
come down by hand: abuse, an impersonated brand, a legal request. Deleting
`site:<slug>` from the registry alone does not keep it down: Finito
registers the owner's saved site on every app start and every save
(business-site/0002), and the site reads the slug from the owner's own data,
so the next registration claims the same slug again.

## Decision

A takedown blocks the owner, not the slug:

1. `SET blocked:<ownerId> 1`, and
2. `DEL site:<slug>`.

- **Registration** answers `taken` to a blocked owner, whatever slug its
  row names, and writes nothing.
- **The page** serves no blocked owner (`findServedOwner`), so the address
  answers 404 on its next rebuild even before `site:<slug>` is deleted.
- **The freed slug** is anyone else's to claim.
- `DEL blocked:<ownerId>` lifts it; the owner's next registration claims its
  slug again, if still free.

The procedure is in `docs/finito-deployment.md`, "By hand".

## Alternatives considered

- **Blocking the slug**: the merchant changes the slug and is back up under
  another name, while the owner is what only the merchant's devices can
  write.
- **Deleting `site:<slug>` alone**: the next registration claims it again.
- **Asking the merchant to unpublish**: no help against abuse.

## Consequences

- A blocked merchant sees the slug as taken in Finito, with no further
  explanation; anything else is a support conversation.
- A blocked owner stays blocked through a restore from the recovery phrase,
  which derives the same owner. A new account is a new owner, which the
  rate limit and the reserved list are the only answer to.

## Enforced by

- `apps/business-site/src/server/site-registry.test.ts > createStoreSiteRegistry > a taken-down owner claims nothing, and its slug is not served`
- `apps/business-site/src/server/site-api.test.ts > registerSite > answers taken to an owner that was taken down`
- `apps/business-site/src/app/s/[slug]/page.test.tsx > business site page > answers 404 at an address the owner moved from, or for an owner taken down`
