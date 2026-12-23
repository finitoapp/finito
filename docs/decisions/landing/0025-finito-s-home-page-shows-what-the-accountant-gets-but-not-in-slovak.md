# 0025 Finito's home page shows what the accountant gets, but not in Slovak

Status: accepted
Date: 2026-12-23

## Context

The home page told the story of a sale and never said what happens to its
document afterwards. Finito sums a month's documents and exports them for
the accountant (closing/0017, closing/0021), and the help center has a guide
to it, but a visitor learned of neither. The export is for a Czech business
only.

## Decision

Finito's home page has a section of its own between the receipts
(landing/0026) and the "you don't need" band: three facts (the summary by
day, every document on its own, sending the file from a phone or a
computer), a link to the guide, the month's documents in a desktop window
and the exported summary by day as a spreadsheet over its corner. The copy says the merchant sends the file and promises no
sending on its own.

The Czech and the English page show it, the English one saying it is for
businesses in Czechia. The Slovak page leaves it out. Payky's home page has
none, as Payky has no accounting.

The spreadsheet's headers and values are those the export writes, Czech on
both pages.

The window is the app's own, taken at a laptop's size by the documentation
screenshots (`desktopShots`, `apps/native-app/docs/desktop`): the
bookkeeping is done at a desk, and the page showed Finito on a phone only.
On a phone the page shows the window's left part at a readable size.

## Alternatives considered

The documents on a phone, as the page shows the rest of the app: rejected by
the owner on 2026-12-23.

A step in the statistics block the page had: rejected, it would sit under a
title about how the business is doing, with no room for the file or the link.

A last step in each of the three ways of selling: rejected, it would stand
there three times, and it belongs to a month, not to one payment.

The sales export, which works in every country, on the Slovak page:
rejected for now, it would need copy and a screen of its own.

## Consequences

The spreadsheet's rows are the sales of the `accounting-documents` screenshot
scenario by day; changing its sales or retaking it on another day changes
the rows with them. The Slovak copy exists, as every key has to, and is
shown nowhere.

## Enforced by

- `apps/landing/src/finito-landing.test.tsx > Finito's landing > hands the month to the accountant on its home page, but not on the Slovak one`
- `apps/landing/src/landing-server.test.tsx > renderLandingDocument > keeps receipts and the accountant's documents off Payky's home page`
