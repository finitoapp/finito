# 0001 A document is shown to its customer through a link carrying its full shared owner, and the link is no proof

Status: accepted
Date: 2026-12-18

## Context

A customer asks for the document of a payment on their phone instead of a
print. Finito's data lives in Evolu, encrypted end to end, so no server of
ours can read a document to show it: the customer's browser has to read it
from a relay with a key the cash register hands over.

Evolu 8.27.2 cannot sync a readonly owner (business-site/0001): a
`SharedReadonlyOwner` reconciles nothing, so a reader holding only the
readonly half needs a protocol reader of its own. Such a reader existed for
business sites and was deleted in `cd946c88` once the sites moved to a push
(business-site/0009).

The merchant's own copy of every document is the frozen `taxDocument` row
and the database export (tax-document/0006). That copy, not anything the
customer holds, is what the law asks the merchant to keep.

## Decision

Finito shows a document to its customer as a **document link**, the
"digitální účtenka" of the viewer at `uctenka.finito.fit`.

- **The link carries the whole `SharedOwner`.** It is
  `https://uctenka.finito.fit/#1<secret>`: the encoding's version `1` and the
  link owner's 32-byte secret in base64url, 43 characters
  (`documentLinkUrl`, `parseDocumentLinkFragment`). The secret sits in the
  fragment, which a browser never sends to a server, so the viewer's host
  never sees it.
- **The link is no proof.** Whoever holds it holds the write key too and
  can rewrite the receipt it shows. That is accepted: the merchant's copy
  (tax-document/0006) is authoritative, and the receipt is a convenience
  for the customer, like a photo of the print.
- **Finito only.** The button sits beside the printout in Finito's payment
  detail, and on its Paid screen (document-link/0007); Payky gets none.

## Alternatives considered

- **The readonly half and a protocol reader of our own**: the link could not
  write, but the viewer would speak Evolu's wire protocol itself and break on
  any protocol change, the cost business sites already paid and dropped
  (`cd946c88`).
- **An encrypted blob in Upstash**: a server and a store of our own to run,
  with an upload API needing an authentication of its own, while Evolu's
  relays already hold encrypted data for the account.
- **A two-level derivation, business then document number**: a link would
  carry a secret per business and the document's number. A business secret
  printed or sent once, with numbers that run in sequence, would let anyone
  read and rewrite every receipt of that business.
- **A short alias through Upstash**: a shorter QR and link, at the cost of a
  server-side store. Postponed, not rejected.

## Consequences

- A customer can show an altered receipt. Anyone checking it compares it
  with the merchant's copy, never with the link.
- The fragment's version leaves room for another encoding (an alias, a
  readonly link) without breaking the links handed out.
- The viewer needs no backend: a static page and the relays.

## Enforced by

- `packages/core/src/modules/document-link/document-link-utils.test.ts > documentLinkUrl and parseDocumentLinkFragment > a link's fragment names the owner its secret creates`
- `packages/core/src/modules/document-link/document-link-utils.test.ts > documentLinkUrl and parseDocumentLinkFragment > rejects %s`
