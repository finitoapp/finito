# 0011 A print is a copy offered on one press, never by itself, with no copy mark

Status: accepted
Date: 2026-12-03

## Context

A document is issued by the issuing job and frozen in its row
(`tax-document/0003`, `tax-document/0006`). The guest asks for paper at the
counter, where staff is on the Paid screen, or later, when staff opens the
payment. The law owes the document on request (ZDPH § 28 odst. 1, zákon o
ochraně spotřebitele § 16), not with every payment.

A print writes nothing (`receipt-printer/0003`), and the PWA cannot open a
printer without a press once the browser forgot it (`receipt-printer/0005`).
Every account is offered the receipt printer (`receipt-printer/0006`), and
each device chooses its own printer. Thermal paper fades, a print can stop
halfway, and the app never learns whether an earlier print reached paper. No
rule read for this work asks a reprint to say that it is a copy.

## Decision

- Finito offers Print on each document of the payment detail and on the
  Paid screen, in the Android app and in the PWA, only while this device has
  a printer chosen (`usePrintDocument`).
- The Paid screen reads the payment's document by itself and never waits
  for it: its way back works at once, Print appears when the document is
  issued, and a document that waits shows what it waits for.
- One press prints the document as issued: its frozen content as rows
  (`tax-document/0010`), with the EET code once confirmed, and nothing else.
  Nothing prints without a press, and a payment without a document offers
  no Print.
- Every print of a document is the same document, with the same number and
  content. A reprint carries no copy mark.

## Alternatives considered

- Printing by itself after every settlement. Rejected for now: one press
  serves the request the law names, and the PWA cannot print without a
  press. A per-device setting can follow.
- A "kopie" mark on a reprint. Rejected: the app cannot tell a reprint from
  a first print that failed on paper, and no rule asks for the mark.
- Waiting on the Paid screen until the document is issued. Rejected: staff
  must be free for the next guest at once.

## Consequences

- The merchant's copy is the stored document, not the paper.
- Staff prints a document again whole after a paper jam.
- A print that fails says only that it failed and points to Settings. The
  printer page names the cause.
- A print starts with the account's image where it has one, which no
  document holds (`tax-document/0015`).
- The browser's print and the Android PDF are offered whatever this
  record's printer gate says (`tax-document/0021`).
- A document EET reports offers Print only once EET confirmed it or is
  out, at most 10 s after its issue, and then prints "EET: čeká na
  potvrzení" in place of the code (`eet/0023`). The press still prints
  nothing by itself.

## Enforced by

- `apps/native-app/src/features/shared/use-print-document.test.ts > Print is offered once this device has a printer chosen, and not before`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > the EET code adds its separator, its label and its two rows, and changes nothing else`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > holds all 40 lines of a long document, with its seller, recap and totals`
