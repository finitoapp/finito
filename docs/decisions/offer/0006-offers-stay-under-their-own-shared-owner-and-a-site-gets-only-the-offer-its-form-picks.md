# 0006 Offers stay under their own shared owner, and a site gets only the offer its form picks

Status: accepted
Date: 2026-11-30

## Context

offer/0001 put the offers under an owner of their own so the business site
could read them through its readonly half, linked from the site row. A
site now gets its content pushed by Finito (business-site/0009) and never
reads an owner, so the link and the site's reader are gone. The owner
itself, its derivation and its one writer still hold, and moving the
offers under the app owner would take a migration of every account's
offers.

## Decision

Each account keeps one offer owner, a `SharedOwner` that holds the three
offer tables (`offer`, `offerSection`, `offerLine`) and nothing else,
drafts included.

- **The owner.** `deriveOfferOwner` derives it from the account's Evolu
  owner as Evolu's `deriveShardOwner` does: SLIP-21 over the app owner's
  encryption key, label `["offer"]`. Every device of the account and a
  restore from the recovery phrase get the same one. It syncs through
  `wss://evolu.linky.fit` (`publicOwnerRelayTransports`).
- **One writer.** `offer-actions.ts` alone writes the three tables, every
  write there names the owner, and every query in `offer-queries.ts`
  filters by the owner it is handed (`offer-isolation.test.ts`).
- **Nothing outside the account reads the owner.** No readonly half leaves
  the account's devices. A site gets an offer only when its form's `offer`
  field picks it (business-site/0010), as a pushed copy: the offer as it is
  now, its hidden lines included, never its history or the account's other
  offers.

This replaces offer/0001.

## Alternatives considered

- **Moving the offers under the app owner** now that nothing outside reads
  them: private and simpler, but a migration of every account's offers;
  left for later.
- **Keeping the site row's link and the reader** (offer/0001): the site
  would still download the owner's whole history on each rebuild, drafts
  and earlier prices included.

## Consequences

- Earlier versions and other offers no longer reach any site; what an
  offer a site picks holds now is what the site gets.
- The derivation is pinned: a changed label would leave every account's
  offers under an owner nothing writes any more.
- Retention and quota on `evolu.linky.fit` are Linky's.

## Enforced by

- `packages/core/src/modules/offer/offer-isolation.test.ts > the offer tables are isolated > only offer-actions.ts writes them`
- `packages/core/src/modules/offer/offer-isolation.test.ts > the offer tables are isolated > every write names an owner`
- `packages/core/src/modules/offer/offer-isolation.test.ts > the offer tables are isolated > every query filters by the owner it is handed`
- `packages/core/src/modules/offer/offer-actions.test.ts > offer actions > write every row under the given owner, never the app owner`
- `packages/core/src/modules/offer/offer-owner.test.ts > offer owner derivation > derives the pinned offer owner from the account's Evolu owner`
- `apps/native-app/src/atoms/offer.test.ts > the offer owner > a real account syncs its offer owner through the site's relay`
- `packages/core/src/modules/business-site/business-site-utils.test.ts > composeSiteContent > gives each known field its value in manifest order, the chosen offer and the account's hours`
- `packages/core/src/modules/business-site/business-site-actions.test.ts > loadSiteContent > composes the chosen offer and the account's hours, versioned by their latest change`
