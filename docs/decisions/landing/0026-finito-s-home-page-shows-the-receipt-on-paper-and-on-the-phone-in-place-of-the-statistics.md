# 0026 Finito's home page shows the receipt on paper and on the phone, in place of the statistics

Status: accepted
Date: 2026-12-23

## Context

After the ways of selling, the home page showed the statistics on two
screens that scrolled past a phone, the longest block after the sale itself.
It never showed what a customer gets once they have paid: Finito prints the
receipt (receipt-printer/0001, receipt-printer/0007) or hands it to the
customer's phone as a QR code (document-link/0001). The owner asked on
2026-12-23 to drop the statistics and show both instead. Documents are
offered to a Czech business only (`documentsAreOffered`).

## Decision

- **The statistics leave the home page**, of both landings and in every
  language. The help center's guide keeps them.
- **Finito's home page shows the receipt in their place**, before the
  accountant's documents (landing/0025): the receipt coming out of a printer
  on one side, and open on the customer's phone beside the QR code on the
  other, each with a link to its guide.
- **Both show the same receipt, laid out by the app's own printing code**
  (`documentPrintRows`, `paperLines`) from a sample sale, the CZK 249 the
  payment screens above take. It is Czech on both pages, as every document
  is.
- **The QR code leads to the guide** to receipts on the phone, so whoever
  scans it off the page lands on something that works.
- **The Czech and the English page have it, the Slovak one does not**, as
  with landing/0025. Payky's home page has none.

## Alternatives considered

A screenshot of the paid screen with its two buttons: rejected, it shows the
till, not what the customer gets.

A link to a real digital receipt in the QR code: rejected, the relays drop
a receipt after a while (document-link/0003), and the code would lead to
"no longer available".

Keeping the statistics on the Slovak page, which has no receipts: rejected,
one page would then tell a story of its own.

## Consequences

A change to the printed receipt's layout changes the home page with the next
build. The Slovak page goes from the ways of selling straight to the "you
don't need" band.

## Enforced by

- `apps/landing/src/finito-landing.test.tsx > Finito's landing > shows the receipt on paper and on the phone on its home page, but not on the Slovak one`
- `apps/landing/src/landing-server.test.tsx > renderLandingDocument > keeps receipts and the accountant's documents off Payky's home page`
