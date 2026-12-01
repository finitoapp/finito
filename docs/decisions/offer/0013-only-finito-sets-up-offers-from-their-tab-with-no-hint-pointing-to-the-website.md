# 0013 Only Finito sets up offers, from their tab once switched on, with no hint pointing to the website

Status: accepted
Date: 2026-12-01

## Context

This restates offer/0008, which it supersedes, without its card pointing
to the website, and with the sites showing an offer reached from the
offer's menu.

offer/0004 switched offers on per account (settings/0009) and linked the
offer owner from the site row while the website was on too. There is no
site row and no link any more: a site gets the offer its form picks,
pushed (offer/0006, business-site/0009), and an account may connect to
several sites (business-site/0011). A demo account never syncs
(demo-data/0001), and an e2e build must not write to the real relay.

## Decision

Finito alone offers them, behind the `catalog` permission. An account
switches them on under Settings → About → For developers → Experimental
features (`offerEnabled`), apart from the website's switch, and sets them
up from their Offers tab (navigation/0008). Payky's web app has no such
screen or switch; the ui-parity map lists both offer screens as Finito's
only.

- **Sync, while switched on.** `offerOwnerAtom` derives the active
  account's offer owner and syncs it through `publicOwnerRelayTransports`.
  `AppEvoluConsumers` reads it (`OfferOwnerSync`, `app-background-jobs.tsx`)
  only while the switch is on, so a save still leaves for the relay after
  the merchant moves on, and an account switch releases the previous
  account's owner.
- **Shown once a site picks it.** An offer reaches a site only when a
  connected site's form picks it in an `offer` field, while the website is
  switched on (business-site/0009). The Offers tab says nothing of the
  website (offer/0008 drew a card leading to the website's switch or the
  Website tab, which the merchant found only in the way: a site and the
  offer it shows are set up in the Website tab). A published offer's menu
  copies or opens the address of each connected site whose form picks it,
  named by the site once there are several.
- **Switched off, published offers stay online** as they were last pushed:
  nothing writes under the owner. Switching back on finds them as they
  were left; an offer leaves a site through its Published switch, or when
  the site's form picks another.
- **A demo account** has no offers: it syncs no offer owner, and its
  switches read as off, so it has no Offers tab.
- **An e2e build** (`EXPO_PUBLIC_PAYKY_E2E`) syncs no offer owner either.

## Alternatives considered

- **Taking the offers offline when switched off**: the switch says what
  the app shows, and a merchant who hides the tab has not asked to
  unpublish; each offer's Published switch does that.
- **Every published offer on every connected site**: a site could not
  choose its menu, and a business with two sites would show the same.
- **Payky's web app too**: the sites and their addresses are Finito's. The
  module lives in core, so a Payky screen can follow.

## Consequences

- The offers belong to the account, not the app: their owner comes from
  the master key, so every device of the account, and a Payky account
  opened in Finito, finds the same ones.
- The switch is account data, so every device of the account shows the
  tab.
- An owner whose sync started keeps syncing until the account switches or
  the app starts again, though nothing writes under it once switched off.
- A merchant whose offers no site picks learns it in the Website tab, where
  a site's form picks its offer, not in the Offers tab.
- Finito sets an offer's validity on the offer's screen: a preset
  (offer/0010), or a date and a time for each end, either one open, on the
  device's clock, which the site shows in Prague's (offer/0007). A date
  alone counts its whole day, from 00:00 or to 23:59; an end before the
  start is not saved. The Offers tab shows each offer's validity under its
  name.

## Enforced by

- `apps/native-app/src/atoms/offer.test.ts > the offer owner > a demo account syncs no offer owner`
- `apps/native-app/src/atoms/offer.test.ts > the offer owner > an e2e build syncs no offer owner`
- `apps/native-app/src/atoms/offer.test.ts > the offer owner > an account switch releases the previous account's offer owner`
- `apps/native-app/src/components/app/app-background-jobs.test.ts > app background jobs and the service proxy consent > the offer owner syncs only while the offers switch is on, apart from the website's`
- `apps/native-app/src/features/shared/site-connection.test.ts > a connected site > shows the offers its offer fields pick, and no other value`
- `packages/core/src/modules/app-settings/app-settings-actions.test.ts > setFeatureEnabled > switches the offers apart from the website`
- `packages/core/src/modules/app-settings/app-settings-utils.test.ts > isFeatureEnabled > reads each feature from its own column`
- `apps/native-app/src/core/menu-routes.test.ts > the offers' tab > draws Offers after Website only while it is switched on, each by its own switch`
- `apps/native-app/src/features/offers/offer-validity.test.ts > an offer's validity > a date and a time on the device's clock round-trip through epoch ms`
- `apps/native-app/src/features/offers/offer-validity.test.ts > an offer's validity > a date alone counts the whole day, a time alone sets nothing`
- `apps/native-app/src/features/offers/offer-validity.test.ts > an offer's validity > an end before the start is backwards, one on the same day's whole day is not`

That Payky has no offers screen is structural: no web route or feature
imports the offer module. No test reads that a demo account's switches
read as off for the Offers tab (`useFeatureEnabled`), nor that the Offers
tab shows no hint about the website.
