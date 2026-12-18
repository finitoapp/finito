# 0006 The viewer reads a document link in memory, from every relay at once, and tells an unreachable relay from a missing receipt

Status: accepted
Date: 2026-12-18

## Context

document-link/0004 read a receipt from one relay at a time, waiting up to
10 s for each, so as not to upload a receipt read from one relay to the
other, which may have purged it on purpose. Two things went wrong with it:

- A relay that was slow to connect, or that the customer's network could not
  reach, counted as one without the receipt. A customer on a slow or
  filtering network saw "The receipt is no longer available" for a receipt
  that was there, and a retry often opened it.
- A publish ends once one relay confirms (document-link/0003), so a receipt
  is often on one relay only, and the purge the order protected rarely had a
  second copy to protect.

Linky does not mind a read bringing a purged receipt back to its relay.

## Decision

- **In memory.** The viewer's Evolu (`createDocumentLinkViewerEvolu`) is
  `memoryOnly` and has no transports for its own app owner, so its random app
  owner is never created on a relay. Its schema is the `documentLink` table
  alone.
- **Every relay at once.** `readDocumentLink` syncs the link owner through
  every relay of `documentLinkRelayUrls` together and answers the receipt as
  soon as one relay's round brings it. A receipt read from one relay may be
  uploaded to another before the read ends; that is accepted, and it gives a
  receipt published to one relay a second copy.
- **Missing or unreachable.** Without the receipt, the read answers
  `DocumentLinkNotFound` only when every relay's round completed, and the
  viewer asks the customer to have the receipt sent again. When a relay's
  connection or round failed, or a relay did not answer within 20 s, it
  answers `DocumentLinkUnreachable`, and the viewer says it could not connect
  and offers to try again.

## Alternatives considered

- **One relay at a time** (document-link/0004): keeps a purge purged, but a
  slow first relay holds up the read and both outcomes look alike.
- **A persistent Evolu in the browser**: a receipt and an owner would stay
  on the customer's device after the visit.

## Consequences

- A receipt opens as fast as the quickest relay holding it.
- A receipt someone keeps opening stays on the relays longer than their
  purge would keep it.
- The viewer still loads Evolu's SQLite and workers, about 465 KB gzipped.

## Enforced by

- `packages/core/src/modules/document-link/document-link-actions.test.ts > readDocumentLink > finds the receipt through the one relay that holds it`
- `packages/core/src/modules/document-link/document-link-actions.test.ts > readDocumentLink > finds the receipt without waiting for a relay that stays silent`
- `packages/core/src/modules/document-link/document-link-actions.test.ts > readDocumentLink > answers DocumentLinkNotFound only when every relay answered without it`
- `packages/core/src/modules/document-link/document-link-actions.test.ts > readDocumentLink > answers DocumentLinkUnreachable when no relay had it and some relay could not be reached`
