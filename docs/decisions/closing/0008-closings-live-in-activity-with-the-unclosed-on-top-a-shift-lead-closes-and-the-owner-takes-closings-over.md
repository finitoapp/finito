# 0008 Closings live in Activity with the unclosed on top; a shift lead closes, and the owner takes closings over

Status: accepted
Date: 2026-12-10

## Context

Closings (closing/0001–0006) need a place in Finito: staff must see what is
still to close, press a closing, and read one made. The user decided
(2026-12-10) on a Closings tab in Activity beside payments and bills, with
Settings holding only the bitcoin owner's switch; closing as the SwitchioPay
batch closure is closed (`confirm`, access/0011); taking closings over to
another device, and the export for the accountant, for the owner (`admin`),
since they move the business's whole record. Movements no closing holds must
not go missing silently.

## Decision

- **Where.** Activity's fourth tab, Closings (`/activity/closings`), Finito
  only; a closing's detail (`/activity/closings/:closingId`, the opening's
  too) and the press with its preview (`/activity/closings/new`) open on the
  root stack, beside the tab on a wide window (navigation/0002). The bitcoin
  owner's switch (closing/0006) sits on the Bitcoin method's settings, above
  its wallets.
- **Who.** The tab and a closing's detail need `activity`, as the payments
  they list. The press needs `confirm`, gated by its route. A press on a
  device that is not the closing device asks for `admin` before it takes
  closings over, and so does a press while the last closing has not synced
  whole, which the screen explains and offers as "Close anyway"
  (closing/0001). The export for the accountant asks for `admin` too.
- **The export.** (Its place is superseded by navigation/0020: Documents'
  toolbar, no longer Closings.) Beside the press, for a Czech business only (closing/0007):
  a period of whole Prague days, the last calendar month by default, this
  month up to today or two chosen days; it names the closings still syncing
  before the ZIP goes to the share sheet.
- **The unclosed on top.** The tab opens on the movements no closing holds
  (`unclosedMovements`): first the held back with their reason (the document
  waits, two documents, the corrective document waits, underpaid, canceled
  after the money came (closing/0010)), then the next
  press's (after the last closing), each newest first, with their count and
  money per currency; each opens its payment. Then the press, a warning while
  a movement two closings took is uncorrected, and the closings newest
  first, a syncing one and one that took a movement twice marked, ending with
  the effective opening (closing/0003).
- **One plan.** The tab's unclosed movements and the press's preview read
  the same `previewClosing` plan, which the press writes (closing/0001). A
  payment's closing line plans only that payment's own rows
  (`previewPaymentClosing`, closing/0009), and plans its sale the same way.
  A payment's detail names the closing holding its sale, or why none does
  (`derivePaymentClosingState`). It shows this for a paid payment and for
  any payment money came to (closing/0010).

## Alternatives considered

- **Closings under Settings**: they are the business's history, read daily
  like the payments, not a setting.
- **The press behind `activity`**: anyone who reads the history could split
  the period; the card batch closure already sets `confirm` as a shift
  lead's.
- **The unclosed only in the export**: a forgotten or held-back sale would
  surface only at the accountant's.

## Consequences

- Activity has four tabs on Finito; web keeps three.
- A closing made by mistake cannot be undone (closing/0005), so the press
  asks for confirmation after its preview.

## Enforced by

- `apps/native-app/src/core/route-access.test.ts > native route access > lets the closings be read with activity and pressed by a shift lead (closing/0008)`
- `apps/native-app/src/features/activity/closing-view.test.ts > the Closings tab's unclosed movements (closing/0008) > lists the held back with their reason first, then the next press's, each newest first, without corrections`
- `apps/native-app/src/features/activity/closing-view.test.ts > the Closings tab's unclosed movements (closing/0008) > sums the money per currency`
- `apps/native-app/src/features/activity/closing-view.test.ts > the export's period (closing/0008) > defaults to the last calendar month by the Prague day, or this month up to today`
- `apps/native-app/src/features/activity/closing-view.test.ts > the export's period (closing/0008) > covers whole Prague days, reversed days swapped`
- `packages/core/src/modules/closing/closing-actions.test.ts > what is not closed yet (closing/0009) > the preview, a payment's own preview and the press take the same movements`
