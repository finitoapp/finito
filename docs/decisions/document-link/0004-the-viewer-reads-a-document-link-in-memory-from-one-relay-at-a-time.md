# 0004 The viewer reads a document link in memory, from one relay at a time

Status: superseded by document-link/0006
Date: 2026-12-18

## Context

The viewer at `uctenka.finito.fit` is a static page in the customer's
browser. A visit should leave nothing behind: not on the customer's device,
and not an owner of the visitor's own on a relay. The two relays are purged
alternately (document-link/0003), and an Evolu that syncs an owner through
two relays at once copies what one holds to the other.

## Decision

- **In memory.** The viewer's Evolu (`createDocumentLinkViewerEvolu`) is
  `memoryOnly` and has no transports for its own app owner, so its random app
  owner is never created on a relay. Its schema is the `documentLink` table
  alone.
- **One relay at a time.** `readDocumentLink` syncs the link owner through
  one relay of `documentLinkRelayUrls` at a time, in order, until that
  relay's round completes or fails, and moves to the next while none has the
  receipt. Never two at once: the receipt read from one would be uploaded to
  the other, which may have purged it on purpose.
- Found nowhere, the viewer asks the customer to have the receipt sent
  again (`DocumentLinkNotFound`).

## Alternatives considered

- **Both relays at once**: faster when the first lacks the receipt, but it
  would undo a relay's purge.
- **A persistent Evolu in the browser**: a receipt and an owner would stay
  on the customer's device after the visit.

## Consequences

- A receipt only the second relay holds takes the first relay's round longer
  to open.
- The viewer still loads Evolu's SQLite and workers, about 465 KB gzipped.

## Enforced by

- `packages/core/src/modules/document-link/document-link-actions.test.ts > readDocumentLink > finds the receipt on the second relay when the first lacks it, and uploads nothing to the first`
- `packages/core/src/modules/document-link/document-link-actions.test.ts > readDocumentLink > answers DocumentLinkNotFound when no relay can be reached`
