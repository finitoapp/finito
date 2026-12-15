# 0010 Business holds who the business is, and Receipts how its documents look

Status: superseded by settings/0011
Date: 2026-12-11

## Context

Finito's Business screen held the public profile, the company found in ARES
(`business-identity/0006`), the country and the currency, and below them the
documents switch, the document image and the premises. Its permission is
`admin` (`access/0002`). The product owner decided on 2026-12-11 that
Business keep who the business is, and that how its documents look get a
screen of its own, Receipts, under Settings > Taxes & documents.

Receipts gathers what a merchant tunes on the paper: the document image
(`tax-document/0015`), the footer (`tax-document/0025`) and the premises
with their print switch (`business-identity/0007`), next to a preview of the
next document (`sampleDocument`). The payment number series, until then a
row of its own in Taxes & documents, numbers what a document prints.

A document needs a complete identity (`missingIdentityValues`,
`business-identity/0007`), and `switchDocumentsOn` refuses an incomplete
one. A switch that is only refused tells the merchant nothing about what
to do; the IČO is enough for ARES to fill the rest (`business-identity/0006`).

Documents are offered only to a Czech business in CZK
(`documentsAreOffered`); payment numbers are used by every account.

## Decision

- Business holds the public profile, the company with its own edit screen,
  the country and the currency. It stays `admin`.
- Receipts (`/settings/receipts`) holds the documents switch, the preview of
  the next document, the document image, the footer, the premises with
  their print switch and the address picked from ARES's premises, and a row
  to the number series. Settings lists Receipts in Taxes & documents, with
  whether documents are on, and no longer lists the number series there;
  `/settings/payment-number-series` stays reachable from Receipts.
- Receipts needs the `settings` permission, like the number series and the
  tax rates. Switching documents on or off needs `admin`: the switch asks
  for it on its own (`useRequirePermission`), since it changes what every
  payment of the account hands out.
- Turning the switch on while the identity misses a value opens a wizard
  (`/settings/receipts/setup`, `admin`) instead (`documentsSwitchStep`).
  Without an IČO it finds the business in ARES by its IČO or its name; with
  one it shows the company as documents will name it, with Edit and "Not my
  company", offers the premises to print from ARES's list, the sídlo not
  printed, or another address typed in, and ends with switching documents
  on from that moment. The wizard opens on the premises printed now, else on
  the sídlo, so it prints none unless the merchant picks one
  (`business-identity/0007`). With a complete identity the switch turns
  documents on at once.
- Where documents are not offered, Receipts says why and still leads to the
  number series.

## Alternatives considered

- **Everything on Business.** One long screen mixing what the register says
  of the business with how its paper looks, all behind `admin`, so a shift
  lead with `settings` could not change the footer.
- **Receipts under `admin`.** The image, the footer and the premises change
  no money and no identity; only switching documents does.
- **A switch disabled until the identity is complete,** as before. It left
  the merchant to find the missing values on another screen.
- **Hiding Receipts where documents are not offered.** The number series
  would have no way in.

## Consequences

- Payky's web app keeps its documents section on the legal-entity screen;
  only Finito splits the two.
- A shift lead with `settings` sees the documents switch on Receipts but is
  asked for the owner's PIN to turn it.
- The wizard writes the premises and switches documents on in two writes,
  so a refused switch leaves the premises saved.
- Since device/0001 and tax-document/0026 the number series Receipts leads
  to is Document numbering (`/settings/document-numbering`, `settings`):
  the payment number series and its screen are gone (payment/0039).

## Enforced by

- `apps/native-app/src/core/route-access.test.ts > native route access > lets the settings permission open Receipts, while its documents wizard stays owner-only`
- `apps/native-app/src/features/settings/receipts/receipts-utils.test.ts > documentsSwitchStep > switches documents on over a complete identity and opens the wizard over an incomplete one`
- `apps/native-app/src/features/settings/receipts/receipts-utils.test.ts > documentsSwitchStep > switches documents off whatever the identity holds`
- `apps/native-app/src/features/settings/receipts/receipts-utils.test.ts > the wizard's premises > offers ARES's premises apart from the sídlo and opens on the sídlo, printing none`
- `apps/native-app/src/features/settings/receipts/receipts-utils.test.ts > the wizard's premises > opens on the premises printed now, ARES's one or another address`
- `apps/native-app/src/features/settings/receipts/receipts-utils.test.ts > the wizard's premises > prints a picked ARES premises, or another address once all its parts are typed`
