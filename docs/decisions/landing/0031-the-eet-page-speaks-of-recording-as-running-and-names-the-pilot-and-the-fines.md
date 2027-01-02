# 0031 The EET page speaks of recording as running and names the pilot and the fines

Status: accepted
Date: 2027-01-02

## Context

The EET page (landing/0006) was written in October 2026, before registration
opened: it counted the weeks left, sent the reader to the sandbox "until
then", and left out what eet.gov.cz did not say (landing/0007, open
questions). EET 2.0 has been running since 1 January 2027, and two sources
now answer most of those questions, both on eet.gov.cz, read on 2 January 2027:

- Act No. 180/2026 Coll. on sales recording,
- the General Financial Directorate's guideline on applying it, version 1.0,
  of 22 December 2026 ("Metodický pokyn k aplikaci zákona o evidenci tržeb").

Finito's setup changed too. EET reports only a payment that gets a document
(eet/0019), so a merchant following the page's steps with documents off
recorded nothing. The connection is verified by itself when recording is
switched on (eet/0025), so testing it is no step of its own.

## Decision

The page follows landing/0007's rule, with the act and the guideline as its
sources, and speaks of EET as running. What it says from them:

- **January 2027** is a pilot: sales are recorded, and the Financial
  Administration imposes no penalties (guideline, the chapter on the
  pilot).
- **Fines.** Not sending a sale can cost up to CZK 500,000 (§ 24), the
  highest only for repeated or serious breaches; unlike the original EET,
  premises cannot be closed (guideline, the chapter on offences).
- **EET OFF** for 2027 can be entered by 11 January 2027, or on entering the
  flat-rate regime by who only starts a business. The income limit is the
  previous year's.
- **What is recorded** is a payment in person or at the premises, with no
  staff too (§ 6), and an invoice by how it is paid.
- **Recording units** are all registered before the certificate is issued,
  an online shop included (§ 15), and a vehicle can be one (§ 3). The
  certificate is needed before the first recorded sale (§ 14), is valid for
  one year, and one may serve every unit.
- **Tips** that are the business's income are recorded and the employees'
  are not, as the page already said.
- **The tax credit** is capped by the formula eet.gov.cz publishes.
- **Receipts.** Neither the act nor the guideline asks for one, or for the
  confirmation code on it.

The steps in the app are six: documents first, then the number and the
certificate from the portal, the certificate, the number, whose the tips
are, and switching recording on last, so the first sale already goes out
right. Finito's page leads from them to the guide on setting up EET
(landing/0018), which has the screens. The dry run is for who has no
certificate yet.

The steps describe Finito; Payky's landing shares the copy without the link
to the guide, as it has no help center.

## Alternatives considered

Keeping the page to the schedule's wording, "already standard recording",
and naming no fine: rejected, the guideline is official and says more, and
a merchant reads the page to learn exactly this.

Leaving the dates to eet.gov.cz: rejected, missing 11 January costs a
merchant the whole year of EET OFF.

## Consequences

The schedule goes out of date again: once January is over, the cards on
EET OFF and the pilot describe the past and should go, in all three
languages.

Still open from landing/0007 are the certificate's password (5), the
valuation of crypto-assets (9), the response time as a setting of the
device (10, § 19 makes it the merchant's duty; the app has none and the page
says nothing of it), and the translated names of official terms (13).

## Enforced by

- `apps/landing/src/landing-server.test.tsx > renderLandingDocument > names where the EET page's facts come from`
- `apps/landing/src/landing-server.test.tsx > renderLandingDocument > names the EET page's deadline, its pilot month and the fine after it`
- `apps/landing/src/finito-landing.test.tsx > Finito's landing > leads from the EET page's steps to the guide on setting it up`
