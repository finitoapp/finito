# 0011 Receipts sums up the documents, and each part of the receipt has a screen of its own

Status: accepted
Date: 2026-12-15

## Context

Receipts (`settings/0010`) held the documents switch, the preview, the image
field, the footer typed inline, the premises with their own print switch
and the address fields, and a row to Document numbering, all on one long
screen. A merchant opening it could not tell at a glance whether documents
were on, what the next receipt would print, or which of the parts they were
about to change; the footer's field, the premises' switch and the image
all saved on their own, in different ways.

Document numbering (`tax-document/0026`, `device/0001`) showed the format as
a sample line and the digits as a typed field, and the codes of the devices
apart from the number they make. A change of the format mid-period starts a
series the accountant reads as new, and nothing said so when it happened.

The product owner chose the mockups of 2026-12-15 for both screens, without
the format change planned for a later day.

## Decision

- Receipts opens on whether documents are on: since when, and the business
  they name, a row to Business; or, while off, what switching them on does
  and a button to do it. Documents go on with that button, not a switch:
  over a complete identity it switches them on at once, otherwise it opens
  the wizard (`documentsSwitchStep`, unchanged from `settings/0010`).
- Below it, the next receipt's preview, folded to its top until asked, and
  a row per part of the receipt with what it holds now: the logo
  (`/settings/receipts/image`), the premises (`/settings/receipts/premises`),
  the footer (`/settings/receipts/footer`) and the next document number
  (`/settings/document-numbering`). Each part is a screen of its own, under
  the `settings` permission like Receipts.
- The footer's screen counts the draft's lines and characters, offers lines
  to start from, previews the end of the next receipt with the draft tinted,
  and saves with its button. The premises' screen saves a pick at once:
  "Don't print", one of ARES's premises, or another address typed in.
- Receipts and its parts need the `settings` permission; switching
  documents on or off needs `admin`, asked for on its own
  (`useRequirePermission`), and the wizard stays `admin` by its route.
  Documents go off from a button at the bottom of Receipts, confirmed.
- Where documents are not offered, Receipts says why and still leads to
  Document numbering.
- Document numbering opens on the next number this device gives, its period,
  code and serial told apart. The format below it is a draft, picked with
  toggles and a stepper for the digits, with how many documents they allow:
  the number above previews it, marked unsaved, and a bar at the bottom
  saves the whole draft in one write or discards it. Leaving the screen
  discards it too. Once a code has numbered in the current period
  (`formatChangeStartsNewSeries`), saving asks first, showing this device's
  last number and the next one in the drafted format; without such a
  number it saves at once. A saved format applies from the next document.
  The devices' series show each code with its last number in the period,
  read by `lastSerialsInPeriodQuery`, not by the issuer's
  `largestSerialQuery` (`tax-document/0004`).

## Alternatives considered

- **One screen with everything inline,** as in `settings/0010`. It is what
  made the screen long and its saving uneven.
- **A switch for documents.** A switch that opens a wizard when it is
  turned does something other than switch; a button says what will happen.
- **Saving each toggle as it is picked,** asking at the first change of a
  visit. Several changes became several writes, so another device could
  number under a format half changed, and the question showed the next
  number of the first change, not of the format saved.
- **Scheduling a format change for 1 January.** Left for later: a change
  applies from the next document, and the confirm says it starts a series.

## Consequences

- Payky's web app keeps its documents section on the legal-entity screen.
- The wide two-pane layout of the mockups is not built: a part's screen
  opens beside Receipts' list root like any other detail.
- The help center still describes the documents switch of the old Business
  screen; it needs a rewrite of its own.

## Enforced by

- `apps/native-app/src/core/route-access.test.ts > native route access > lets the settings permission open Receipts and the screens of its parts, while its documents wizard stays owner-only`
- `apps/native-app/src/features/settings/receipts/receipts-utils.test.ts > documentsSwitchStep > switches documents on over a complete identity and opens the wizard over an incomplete one`
- `apps/native-app/src/features/settings/receipts/receipts-utils.test.ts > documentsSwitchStep > switches documents off whatever the identity holds`
- `apps/native-app/src/features/settings/receipts/receipts-utils.test.ts > the wizard's premises > offers ARES's premises apart from the sídlo and opens on the sídlo, printing none`
- `apps/native-app/src/features/settings/receipts/receipts-utils.test.ts > the wizard's premises > opens on the premises printed now, ARES's one or another address`
- `apps/native-app/src/features/settings/receipts/receipts-utils.test.ts > the wizard's premises > prints a picked ARES premises, or another address once all its parts are typed`
- `apps/native-app/src/features/settings/receipts/receipts-utils.test.ts > the footer's screen > counts a draft's lines and characters, none for an empty one`
- `apps/native-app/src/features/settings/receipts/receipts-utils.test.ts > the footer's screen > appends a line under the text, or as the text when there is none`
- `apps/native-app/src/features/settings/receipts/receipts-utils.test.ts > the footer's screen > sums a footer up by its first line with text`
- `apps/native-app/src/features/settings/receipts/receipts-utils.test.ts > formatChangeStartsNewSeries > asks once a code has numbered in the current period`
- `packages/core/src/modules/tax-document/tax-document-query-plans.test.ts > the reads of one payment, document or refund, the issuing job's trigger and what waits for a document seek the history, never walk it`
