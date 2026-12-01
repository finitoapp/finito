# 0001 Offers live under their own shared owner, drafts included

Status: superseded by offer/0006
Date: 2026-11-30

## Context

A merchant publishes what they sell, a standing menu or one day's lunch, and
guests read it on the business site (offer/0003). The site reads Evolu data
only through an owner's readonly half, which reveals the owner's whole
history (business-site/0001), and its server never holds the account's own
Evolu owner. The site owner already holds the site's row and nothing else,
all of it public. An offer is written for a while before it is published,
and a merchant keeps several: drafts, the standing menu, last week's lunch.

## Decision

Each account has one offer owner, a `SharedOwner` that holds the three offer
tables (`offer`, `offerSection`, `offerLine`) and nothing else, drafts
included.

- **The owner.** `deriveOfferOwner` derives it from the account's Evolu
  owner as the site owner is derived: SLIP-21 over the app owner's
  encryption key, label `["offer"]`, which is Evolu's `deriveShardOwner`.
  Every device of the account and a restore from the recovery phrase get the
  same one, however many offers it holds. It syncs through the site's relay
  (`businessSiteTransports`, `wss://evolu.linky.fit`).
- **One writer.** `offer-actions.ts` alone writes the three tables, every
  write there names the owner, and every query in `offer-queries.ts`
  filters by the owner it is handed (`offer-isolation.test.ts`).
- **The link.** The site row's `offerOwner` column holds the offer owner's
  readonly half as JSON (`encodeLinkedOfferOwner`), written only by
  `linkBusinessSiteOffers`, under the site owner. The site takes it from the
  owner's own data, as it takes the slug (business-site/0002); the registry
  and the registration API do not change. Finito writes the link only once
  a site row exists, since Evolu applies an update as an upsert and would
  create a row with no slug, and only when the row links another owner or
  none. A later `saveBusinessSite` names every column but `offerOwner`, so
  it keeps the link.
- **The reader.** The site reads the offer owner with `readOffers`
  (`packages/core/src/runtime/business-site-reader.ts`), over the same relay
  protocol as `readBusinessSite`, folding the three tables with deleted rows
  left out.

## Alternatives considered

- **Drafts kept privately under the app owner**, with a snapshot copied to a
  public owner on publish: drafts would stay private, at the cost of two
  copies of every offer to keep in step and a publish step that can stop
  half done. The user chose one owner.
- **The registry carrying the offer owner**: the registration API and the
  registry would change, and a second value would have to be registered and
  kept current, while the site row already reaches the server.
- **Deriving it from the site owner**: the site owner's readonly half
  carries the encryption key such a derivation starts from, so whoever holds
  it, the site registry included, would derive the offer owner's write key
  too. Derived from the app owner, which the server never holds, it can be
  derived on the account's devices alone.

## Consequences

- Whoever holds the readonly half reads the owner's whole history: drafts,
  deleted rows, earlier names and prices. The site row links it, so whoever
  reads the site owner reads the offers too. Nothing private may be written
  in an offer; Finito's Published switch says so.
- One owner keeps every offer's whole history, which the site downloads on
  each rebuild. When that grows slow, the owner can be rotated
  (`["offer", n]`) and the new one linked from the site row.
- The derivation is pinned: a changed label would leave the site row linking
  an owner nothing writes any more.
- Offers with the website switched off sync but are linked from no site
  row, so no site shows them until the website is on and saved (offer/0004).

## Enforced by

- `packages/core/src/modules/offer/offer-isolation.test.ts > the offer tables are isolated > only offer-actions.ts writes them`
- `packages/core/src/modules/offer/offer-isolation.test.ts > the offer tables are isolated > every write names an owner`
- `packages/core/src/modules/offer/offer-isolation.test.ts > the offer tables are isolated > every query filters by the owner it is handed`
- `packages/core/src/modules/offer/offer-actions.test.ts > offer actions > write every row under the given owner, never the app owner`
- `packages/core/src/modules/offer/offer-owner.test.ts > offer owner derivation > derives the pinned offer owner from the account's Evolu owner`
- `packages/core/src/modules/offer/offer-owner.test.ts > offer owner derivation > is not the site owner, whose readonly half the site serves`
- `packages/core/src/modules/business-site/business-site-actions.test.ts > linkBusinessSiteOffers > links the offer owner under the site owner, and a later save keeps it`
- `packages/core/src/modules/business-site/business-site-actions.test.ts > linkBusinessSiteOffers > creates no row, which would have no slug, before the site is saved`
- `packages/core/src/runtime/business-site-reader.test.ts > readOffers > reads the offers an app Evolu wrote under its offer owner, deleted rows left out`
- `apps/native-app/src/atoms/offer.test.ts > the offer owner > a real account syncs its offer owner, apart from the site owner, through the site's relay`
- `apps/native-app/src/components/app/app-background-jobs.test.ts > app background jobs and the service proxy consent > the offers are linked once the site row exists, and not with the website off`
- `apps/native-app/src/components/app/app-background-jobs.test.ts > app background jobs and the service proxy consent > the offer owner syncs while the offers switch is on, and the site row links it only while the website's is on too`
