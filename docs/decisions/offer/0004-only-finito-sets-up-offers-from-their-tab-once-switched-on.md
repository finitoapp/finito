# 0004 Only Finito sets up offers, from their tab once switched on

Status: superseded by offer/0008
Date: 2026-11-30

## Context

Offers are not ready for every merchant, so they are switched on per
account (settings/0009), as the website is (business-site/0007). They show
only on the business site, which is Finito's (business-site/0006). A demo
account never syncs (demo-data/0001), and an e2e build must not write to the
real relay.

## Decision

Finito alone offers them, behind the `catalog` permission. An account
switches them on under Settings → About → For developers → Experimental
features (`offerEnabled`), apart from the website's switch, and sets them up
from their Offers tab (navigation/0008). Payky's web app has no such screen
or switch; the ui-parity map lists both offer screens as Finito's only.

- **Sync, while switched on.** `offerOwnerAtom` derives the active
  account's offer owner and syncs it through the site's relay.
  `AppEvoluConsumers` reads it (`OfferOwnerSync`, `app-background-jobs.tsx`)
  only while the switch is on, so a save still leaves for the relay after
  the merchant moves on, and an account switch releases the previous
  account's owner.
- **Linked while the website is on too.** With both switches on, Finito
  links the offer owner from the site row once the row exists (offer/0001).
  With the website off, the offers sync but no site shows them, and the
  Offers tab says so with a card leading to the website's switch, or to the
  Website tab while the site is not registered. A published offer shows the
  address guests read it at once the site is registered.
- **Switched off, published offers stay online** as they last were:
  nothing writes under the owner and nothing is unlinked. Switching back on
  finds them as they were left; an offer leaves the site through its
  Published switch.
- **A demo account** has no offers: it syncs no offer owner, and its
  switches read as off, so it has no Offers tab.
- **An e2e build** (`EXPO_PUBLIC_PAYKY_E2E`) syncs no offer owner either.

## Alternatives considered

- **Taking the offers offline when switched off**: the switch says what the
  app shows, and a merchant who hides the tab has not asked to unpublish;
  each offer's Published switch does that, as the site's does for the site
  (business-site/0007).
- **Payky's web app too**: the site and its address are Finito's. The
  module lives in core, so a Payky screen can follow.

## Consequences

- The offers belong to the account, not the app: their owner comes from the
  master key, so every device of the account, and a Payky account opened in
  Finito, finds the same ones.
- The switch is account data, so every device of the account shows the tab.
- An owner whose sync started keeps syncing until the account switches or
  the app starts again, though nothing writes under it once switched off.
- Finito sets an offer's validity on the offer's screen: a date and a time
  for each end, either one open, on the device's clock, which the site shows
  in Prague's (offer/0003). A date alone counts its whole day, from 00:00 or
  to 23:59; an end before the start is not saved. The Offers tab shows each
  offer's validity under its name.

## Enforced by

- `apps/native-app/src/atoms/offer.test.ts > the offer owner > a demo account syncs no offer owner`
- `apps/native-app/src/atoms/offer.test.ts > the offer owner > an e2e build syncs no offer owner`
- `apps/native-app/src/atoms/offer.test.ts > the offer owner > an account switch releases the previous account's offer owner`
- `apps/native-app/src/components/app/app-background-jobs.test.ts > app background jobs and the service proxy consent > the offer owner syncs while the offers switch is on, and the site row links it only while the website's is on too`
- `apps/native-app/src/components/app/app-background-jobs.test.ts > app background jobs and the service proxy consent > the offers are linked once the site row exists, and not with the website off`
- `packages/core/src/modules/app-settings/app-settings-actions.test.ts > setFeatureEnabled > switches the offers apart from the website`
- `packages/core/src/modules/app-settings/app-settings-utils.test.ts > isFeatureEnabled > reads each feature from its own column`
- `apps/native-app/src/core/menu-routes.test.ts > the offers' tab > draws Offers after Website only while it is switched on, each by its own switch`
- `apps/native-app/src/features/offers/offer-validity.test.ts > an offer's validity > a date and a time on the device's clock round-trip through epoch ms`
- `apps/native-app/src/features/offers/offer-validity.test.ts > an offer's validity > a date alone counts the whole day, a time alone sets nothing`
- `apps/native-app/src/features/offers/offer-validity.test.ts > an offer's validity > an end before the start is backwards, one on the same day's whole day is not`

That Payky has no offers screen is structural: no web route or feature
imports the offer module. No test reads that a demo account's switches read
as off for the Offers tab (`useFeatureEnabled`), nor the Offers tab's card
leading to the website.
