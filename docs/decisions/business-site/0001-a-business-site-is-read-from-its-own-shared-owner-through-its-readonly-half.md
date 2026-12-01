# 0001 A business site is read from its own shared owner through its readonly half

Status: superseded by business-site/0009
Date: 2026-11-29

## Context

A business using Finito gets a public page at `sites.finito.fit/<slug>`
(business-site/0006) showing its name, description, address, phone, e-mail
and opening hours. Finito's data lives in
Evolu, encrypted end to end, so neither the relay nor a server of ours can
read it: the page needs data the device itself makes readable. Evolu's
`SharedOwner` has a `SharedReadonlyOwner` half, its id and encryption key
without the write key, which lets a holder read what the owner holds and
never write it.

Evolu 8.27.2, and 8.30.0 still, cannot sync a readonly owner:
`applyProtocolMessageAsClient` reconciles only with a write key, and
`evolu.useOwner(readonlyOwner)` syncs nothing. The relay itself answers a
request that carries no write key, as long as it carries no changes.

## Decision

Each account has a site owner, a `SharedOwner` that holds its business site
and nothing else, and the site reads it through its readonly half.

- **The owner.** `deriveBusinessSiteOwner` derives it from the account's
  Evolu owner as Evolu derives a shard owner (`deriveShardOwner`, SLIP-21
  over the owner's encryption key, label `["businessSite"]`), so every device
  of the account and a restore from the recovery phrase get the same one, and
  it takes no path in the master key's BIP-85 tree, which Linky shares. It syncs through
  `wss://evolu.linky.fit` (`businessSiteRelayUrl`), for Finito and the site
  alike.
- **The row.** One `businessSite` row at a constant id (`businessSiteId`):
  Evolu keys a row by its owner and id together, so the rows of two site
  owners never meet. It holds the slug, `published` and the page's text, all
  of it public. `saveBusinessSite` is its one writer, and writes under the
  site owner only.
- **The reader.** Finito hands the site the readonly half alone. The site
  reads it with `readBusinessSite`
  (`packages/core/src/runtime/business-site-reader.ts`), which speaks Evolu's
  relay protocol itself: each read keeps its own in-memory SQLite and socket,
  reconciles with a placeholder write key that it strips from every request,
  and stops when Evolu answers `"Converged"`. It then decrypts the history and
  folds it into the row, last writer wins per column. `null` means a
  completed sync found no row; an unreachable relay, a timeout (15 s) or a
  history the key does not read is an error, never `null`. It depends on
  version 1 of the protocol's request header and asserts it on every request.
  A cold read from the real relay takes about 85 ms.

## Alternatives considered

- **Nostr events** signed by the account: a second protocol and data path
  for one feature, with the relay's retention to manage, while Finito's data
  already syncs through Evolu.
- **An upload API**: the server would keep a copy, every edit would have to
  be pushed to it, and the upload would need an authentication of its own.
  With Evolu the relay already holds the data, and the write key is the
  authentication (business-site/0002).
- **A readonly view of the app owner**: it would publish the whole account,
  payments, bills and settings included.
- **An in-memory Evolu on the server with `useOwner(readonlyOwner)`**, the
  plan's first design: Evolu does not sync a readonly owner.

## Consequences

- Whoever holds the readonly half reads the owner's whole history, every
  earlier and deleted value included, and the site registry holds it. Only
  what the page shows may ever be written under the site owner; a new column
  is public the day it is added.
- The reader depends on Evolu's wire protocol. An Evolu upgrade that changes
  the request header fails its assertion and the reader's tests; once Evolu
  syncs readonly owners, the reader can become `useOwner(readonlyOwner)`.
- The derivation is pinned: a changed label, or an account whose Evolu
  owner changed, would orphan its registered site, whose slug maps to an
  owner nothing writes any more.
- Retention and quota on `evolu.linky.fit` are Linky's.

## Enforced by

- `packages/core/src/modules/business-site/business-site-isolation.test.ts > the business site table is isolated > only business-site-actions.ts writes it`
- `packages/core/src/modules/business-site/business-site-actions.test.ts > saveBusinessSite > writes the row under the site owner, never the app owner`
- `packages/core/src/modules/business-site/business-site-owner.test.ts > business site owner derivation > derives the pinned site owner from the account's Evolu owner`
- `packages/core/src/runtime/business-site-reader.test.ts > readBusinessSite > reads the row a site owner wrote through its readonly half`
- `packages/core/src/runtime/business-site-reader.test.ts > readBusinessSite > answers null for an owner the relay holds nothing of`
- `packages/core/src/runtime/business-site-reader.test.ts > readBusinessSite > fails, never answering null, when the relay cannot be reached`
