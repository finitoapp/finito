# 0002 A document link's owner is derived from the app owner and the document id

Status: accepted
Date: 2026-12-18

## Context

A link carries one owner's whole secret (document-link/0001), so every
document needs an owner of its own: a shared one would hand every customer
every receipt. The customer may ask again later, on another device of the
account, and the merchant should not have to keep anything for that. Evolu
derives shard owners with SLIP-21 over an owner's encryption key
(`deriveShardOwner`), and the offer and site owners are derived the same way
(offer/0001).

## Decision

`deriveDocumentLinkOwner` derives a document's link owner from the account's
app owner and the document's id: SLIP-21 over the app owner's encryption key
on the path `["documentLink", taxDocumentId]`, made a `SharedOwner`. One
level, nothing stored.

- Every device of the account, and a restore from the recovery phrase,
  derives the same owner, so a document sent again from any device gives the
  same link.
- The derivation is pinned by a fixed vector: a changed label or path would
  orphan every link ever handed out.

## Alternatives considered

- **A random owner per send**, stored with the document: a new link each
  time, a column to sync, and a resend from another device only once that
  column arrived.
- **A derivation over the business and the document number**: rejected in
  document-link/0001, since one leaked business secret would open every
  receipt.

## Consequences

- Holding one link reveals nothing about another document's: SLIP-21 does
  not run backwards to the app owner's key.
- An account whose app owner changed derives other owners, and its earlier
  links can no longer be republished.

## Enforced by

- `packages/core/src/modules/document-link/document-link-owner.test.ts > document link owner derivation > derives the pinned link owner and link from the app owner and the document id`
- `packages/core/src/modules/document-link/document-link-owner.test.ts > document link owner derivation > derives another owner for another document`
