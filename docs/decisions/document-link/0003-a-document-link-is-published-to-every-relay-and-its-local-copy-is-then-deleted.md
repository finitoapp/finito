# 0003 A document link is published to every relay, and its local copy is then deleted

Status: accepted
Date: 2026-12-18

## Context

A receipt is wanted for a moment: the customer opens it, maybe keeps a PDF.
The cash register should keep no state for it, neither rows nor history,
and nothing should run on a schedule to clean it up. The link's write key
is public (document-link/0001), so a relay holding receipts forever would be
open storage for anyone.

By agreement with Linky, the two relays a receipt goes to are purged
alternately, so at any time one of them still holds a receipt the other has
dropped.

## Decision

`publishDocumentLink` publishes a document's receipt and answers its link.

- **Every relay.** It writes the receipt's one row under the link owner
  (document-link/0002), synced through one transport per relay in
  `documentLinkRelayUrls`, the list the viewer reads too.
- **One confirmation is enough.** The publish succeeds once any one relay
  has answered the write's upload, and answers `DocumentLinkNotPublished`
  when none does within 15 s.
- **Then the local copy goes.** Success or not, it ends with
  `evolu.deleteOwner(owner)`: the owner's rows and history leave the device.
  A relay that had not confirmed by then does not get the receipt.
- **The device knows no schedule.** When the relays purge is theirs. A link
  that stopped working is published again with the same press, which gives
  the same link and the same content, from any device of the account.
- **One publish of a document at a time.** The deletion ends every
  registration of the owner, so the button lets a second press only reopen
  the running publish.
- `document-link-actions.ts` is the `documentLink` table's one reader and
  writer, and every write names its owner.

## Alternatives considered

- **Waiting for every relay**: a relay that is down would fail a publish
  the other one already holds.
- **Keeping the local copy** until the relays purge: state on every device
  that synced it, and a cleanup the device would have to schedule.

## Consequences

- No per-owner quota exists yet. Anyone holding a link can write under its
  owner, and only the relays' purging bounds what that costs. Accepted until
  it is abused.
- A customer whose link died asks again, and the merchant presses again.

## Enforced by

- `packages/core/src/modules/document-link/document-link-actions.test.ts > publishDocumentLink > publishes the receipt to both relays and keeps no local copy of it`
- `packages/core/src/modules/document-link/document-link-actions.test.ts > publishDocumentLink > succeeds through one relay while the other is down, and keeps no local copy`
- `packages/core/src/modules/document-link/document-link-actions.test.ts > publishDocumentLink > fails as DocumentLinkNotPublished when no relay confirms, and keeps no local copy`
- `packages/core/src/modules/document-link/document-link-actions.test.ts > publishDocumentLink > publishing again gives the same link, on the viewer it names, and the same receipt`
- `packages/core/src/modules/document-link/document-link-isolation.test.ts > the documentLink table is isolated > only document-link-actions.ts writes it`
- `packages/core/src/modules/document-link/document-link-isolation.test.ts > the documentLink table is isolated > only document-link-actions.ts reads it, tests aside`
- `packages/core/src/modules/document-link/document-link-isolation.test.ts > the documentLink table is isolated > every write names an owner`
- `apps/native-app/src/features/activity/use-document-link.test.ts > publishes one receipt of a document pressed twice while it is being published, and shows its link`
- `apps/native-app/src/features/activity/use-document-link.test.ts > says the receipt was not sent when no relay confirmed it, and publishes again on the next press`
