# 0007 The business site is set up from its Website tab once switched on

Status: superseded by business-site/0009
Date: 2026-11-30

## Context

business-site/0004 put Finito's Website screen under Settings → About →
For developers, a row every real account saw, and kept the site owner
syncing for every real account. Features not ready for every merchant are
now switched on per account (settings/0009), and a merchant who wants a site
comes back to it often. The rest of 0004 still holds: the sites live on
Finito's domain (business-site/0006), a demo account never syncs
(demo-data/0001), and an e2e build must not claim an address on the real
relay and site.

## Decision

This replaces business-site/0004.

Finito alone offers the business site, behind the `settings` permission. An
account switches it on under Settings → About → For developers →
Experimental features (`websiteEnabled`, settings/0009); it is then set up
from its Website tab (navigation/0007), no longer from a screen under
Settings. Payky's web app has no such screen or switch; the ui-parity map
lists both screens as Finito's only.

- **Sync, while switched on.** `businessSiteOwnerAtom` derives the active
  account's site owner and syncs it through `businessSiteTransports`.
  `AppEvoluConsumers` reads it (`app-background-jobs.tsx`) and registers the
  saved site there (business-site/0002) only while the switch is on, so a
  save still leaves for the relay and registers after the merchant moves
  on, and an account switch releases the previous account's owner.
- **Switched off, a published site stays online** as it last was: nothing
  writes under the owner and nothing registers. Switching back on finds the
  site as it was left.
- **The first save publishes.** A new site starts with Published on; later
  saves keep the switch's choice, and switching it off keeps the slug
  claimed.
- **A demo account** syncs no site owner and registers nothing
  (`syncsPublicOwners`), its About screen has no Experimental features row,
  and its website switch reads as off, so it has no Website tab.
- **An e2e build** (`EXPO_PUBLIC_PAYKY_E2E`) syncs no site owner and
  registers nothing in the background either, and points
  `EXPO_PUBLIC_FINITO_SITES_URL` (default `https://sites.finito.fit`) at the
  mock server, which the Website tab alone registers with.

## Alternatives considered

- **Keeping the screen under For developers**: the site would stay three
  screens deep for the merchant who uses it, and its owner would sync for
  every account that never asked for a site.
- **Taking the site offline when switched off**: the switch says what the
  app shows, and a merchant who hides the tab has not asked to unpublish;
  the Published switch does that.
- **Payky's web app too**: the address is Finito's, and a second screen
  would only double the trial. The module serves both apps, so a Payky
  screen can follow.
- **A demo site**: it would make a demo account sync, against demo-data/0001,
  and claim real addresses for fictional businesses.

## Consequences

- The site belongs to the account, not the app: its owner comes from the
  master key, so a Payky account opened in Finito sets up the same site.
- The switch is account data, so every device of the account shows the tab
  and one device keeps the site registered.
- An owner whose sync started keeps syncing until the account switches or
  the app starts again, though nothing writes under it once switched off.

## Enforced by

- `apps/native-app/src/components/app/app-background-jobs.test.ts > app background jobs and the service proxy consent > the business site syncs and registers only while the account's website switch is on (business-site/0007)`
- `apps/native-app/src/atoms/business-site.test.ts > the business site owner > a demo account registers no site owner`
- `apps/native-app/src/atoms/business-site.test.ts > the business site owner > only a real account outside an e2e build syncs and registers its site`
- `apps/native-app/src/atoms/business-site.test.ts > the business site owner > a real account syncs its site owner through the site's relay`
- `apps/native-app/src/atoms/business-site.test.ts > the business site owner > an account switch releases the previous account's site owner`
- `apps/native-app/src/core/menu-routes.test.ts > the website's tab (navigation/0007) > makes /website the root of its tab, with its details beside it`

That Payky has no website screen is structural: no web route or feature
imports the business site module. No test reads that a demo account's About
hides the Experimental features row.
