# 0004 Only Finito sets up a business site, and a demo account has none

Status: superseded by business-site/0007
Date: 2026-11-29

## Context

Business sites live at `sites.finito.fit/<slug>` (business-site/0006), on
Finito's domain, and this first version only tries the idea out. The core
module and the site's API serve either app. A demo account never syncs
(demo-data/0001), and an e2e build must not claim an address on the real
relay and site.

## Decision

Finito alone offers the Website screen (`/settings/website`), behind the
`settings` permission. It is experimental, so its row sits under Settings →
About → For developers, after the debug console, not among the sales
settings. Payky's web app
has no such screen; the ui-parity map lists the website screen as Finito's
only.

- **Sync.** `businessSiteOwnerAtom` derives the active account's site owner
  and syncs it through `businessSiteTransports`. `AppEvoluConsumers` mounts it
  (`app-background-jobs.tsx`) and registers the saved site there
  (business-site/0002), so a save still leaves for the relay and registers
  after the merchant moves on, and an account switch releases the previous
  account's owner.
- **The first save publishes.** A new site starts with Published on; later
  saves keep the switch's choice, and switching it off keeps the slug
  claimed.
- **A demo account** syncs no site owner and registers nothing
  (`syncsPublicOwners`), its Settings has no Website row, and the screen,
  reached anyway, says a demo account has no website.
- **An e2e build** (`EXPO_PUBLIC_PAYKY_E2E`) syncs no site owner and
  registers nothing in the background either, and points
  `EXPO_PUBLIC_FINITO_SITES_URL` (default `https://sites.finito.fit`) at the
  mock server, which the website screen alone registers with.

## Alternatives considered

- **Payky's web app too**: the address is Finito's, and a second screen
  would only double the trial. The module serves both apps, so a Payky
  screen can follow.
- **A demo site**: it would make a demo account sync, against demo-data/0001,
  and claim real addresses for fictional businesses.

## Consequences

- The site belongs to the account, not the app: its owner comes from the
  account's Evolu owner, so a Payky account opened in Finito sets up the same site.
- A demo account cannot try the website screen.

## Enforced by

- `apps/native-app/src/atoms/business-site.test.ts > the business site owner > a demo account registers no site owner`
- `apps/native-app/src/atoms/business-site.test.ts > the business site owner > only a real account outside an e2e build syncs and registers its site`
- `apps/native-app/src/atoms/business-site.test.ts > the business site owner > a real account syncs its site owner through the site's relay`
- `apps/native-app/src/atoms/business-site.test.ts > the business site owner > an account switch releases the previous account's site owner`

That Payky has no website screen is structural: no web route or feature
imports the business site module. No test reads that a demo account's
Settings hides the Website row.
