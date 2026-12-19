# 0029 What still waits for EET is read by a hint the confirmation writes

Status: accepted
Date: 2026-12-19

## Context

What still waits for EET is a sale or reversal with no confirmation: an
anti-join, which no index answers. The reporting job's queries
(`eetSalesToDeliverQuery`, `eetReversalsToDeliverQuery`), which Evolu runs
again after every sale, and the EET page and its screen of waiting sales
(eet/0028) walked every sale ever recorded. Measured on cloned history
(2026-12-19, desktop, best of 5): 0.7 ms at 1,000 sales, 6 ms at 10,000 and
33 ms at 50,000 for the waiting sales, 29 ms for the job's read at 50,000.

## Decision

`eetSale` and `eetReversal` get a nullable `confirmedAt`, indexed with
`saleAt`. Recording a confirmation writes its `receivedAt` there in the
same batch. The four queries read only the rows without it and keep the
anti-join, so the confirmation stays the truth: a row confirmed without the
hint (before this change, or by an older version) is read once more and
still left out, never listed as waiting. Nothing clears the hint, and no
migration writes it for the rows confirmed before.

Measured the same way: 0.15 / 0.9 / 6.6 ms for the waiting sales and
0.09 / 0.8 / 8.8 ms for the job's read, where every 25th sale was one EET
never reports. Those (`unsupportedReason`) never get a confirmation and
stay read; the walk now grows with them and the unconfirmed ones only.

## Alternatives considered

Leaving out the sales EET never reports in the index too. The settings card
of the web app lists them among the unconfirmed sales (eet/0002), and they
are few: sales in another currency, over the limit, or made before
production opened.

A migration writing the hint for the sales confirmed before. Production
opens on 1 January 2027, so few exist; each is only read once more.

## Consequences

A confirmation recorded anywhere else must write the hint too, or its sale
stays a candidate for ever.

## Enforced by

- `packages/core/src/modules/eet/eet-queries.test.ts > what still waits for EET (eet/0029) > is read from the unconfirmed ones by an index, never walking the confirmed history`
- `packages/core/src/modules/eet/eet-queries.test.ts > what still waits for EET (eet/0029) > names a confirmed sale on it, and one confirmed without the name stays confirmed`
