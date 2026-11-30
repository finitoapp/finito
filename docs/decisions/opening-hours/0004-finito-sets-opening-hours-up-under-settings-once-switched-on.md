# 0004 Finito sets opening hours up under Settings once switched on

Status: accepted
Date: 2026-11-30

## Context

Opening hours are not ready for every merchant, so they are switched on per
account (settings/0009), as the website is (business-site/0007). Unlike the
website, they are set up once and changed a few times a year. Their owner
syncs to a public relay (opening-hours/0001), which a demo account must
never do (demo-data/0001) and an e2e build must not do against the real
relay. Evolu pushes an owner's pending changes only while that owner is in
use, so a save made offline would wait for the screen to be opened again.

## Decision

Finito alone offers opening hours, behind the `settings` permission. An
account switches them on under Settings → About → For developers →
Experimental features (`openingHoursEnabled`, settings/0009). Payky's web
app has no such screen or switch; the ui-parity map lists the screens as
Finito's only.

- **A Settings row while on.** The sales group draws an Opening hours row
  (the `clock` glyph) after Tables while the switch is on. It opens
  `/settings/opening-hours`, with its season and exception screens under
  `seasons/` and `exceptions/`, each `new` or by id. Every one of them
  redirects to Settings while the switch is off.
- **The screen**: the week, saved whole with Save; the holiday country
  (opening-hours/0003), written once chosen and preselected from the legal
  entity's country while no hours are saved; the seasons and exceptions not
  yet ended (an ended one stays stored, unlisted); and the next 14 days as
  `openingHoursOn` resolves them, the merchant's check that holidays and
  exceptions do what they expect.
- **Sync, while switched on.** `openingHoursOwnerAtom`, made by
  `createSharedOwnerAtom` as the site owner's atom is, derives the active
  account's opening hours owner and syncs it while read. `AppEvoluConsumers`
  reads it (`OpeningHoursOwnerSync`, `app-background-jobs.tsx`), under a
  boundary and Suspense of its own, only while the switch is on, so a save
  still leaves for the relay after the merchant moves on. An account switch
  releases the previous account's owner. It registers nothing.
- **Only an account that `syncsPublicOwners`** syncs the owner: not a demo
  account, whose switch also reads as off, so it has no row; not an e2e
  build (`EXPO_PUBLIC_PAYKY_E2E`).
- **Switching off deletes nothing.** The tables stay as they were and
  nothing writes under the owner; switching back on finds the hours as they
  were left.

## Alternatives considered

- **A tab, like the website (navigation/0007)**: the hours are edited a few
  times a year, not watched, and they would be a sixth entry in the phone's
  bar.
- **Inside the Website tab**: the hours would follow the site's switch,
  though they serve the app without a site, and the site is to read them
  from their own owner anyway.
- **Payky's web app too**: switches exist only in Finito, and a second
  screen would only double the trial. The module serves both apps, so a
  Payky screen can follow.

## Consequences

- The hours belong to the account, not the app: their owner comes from the
  master key, so a Payky account opened in Finito finds the same hours.
- The switch is account data, so every device of the account shows the row
  and syncs the owner.
- An owner whose sync started keeps syncing until the account switches or
  the app starts again, though nothing writes under it once switched off.
- The time and date fields open Android's own dialogs
  (`@react-native-community/datetimepicker`), a native module: the feature
  reaches a phone with a new APK, not an update over the air.

## Enforced by

- `apps/native-app/src/components/app/app-background-jobs.test.ts > app background jobs and the service proxy consent > opening hours' owner syncs only while the account's opening hours switch is on (opening-hours/0004)`
- `apps/native-app/src/atoms/opening-hours.test.ts > the opening hours owner > a demo account syncs no opening hours owner`
- `apps/native-app/src/atoms/opening-hours.test.ts > the opening hours owner > only a real account outside an e2e build syncs its opening hours`
- `apps/native-app/src/atoms/opening-hours.test.ts > the opening hours owner > a real account syncs its opening hours owner through the site's relay`
- `apps/native-app/src/atoms/opening-hours.test.ts > the opening hours owner > an account switch releases the previous account's opening hours owner`
- `packages/core/src/modules/app-settings/app-settings-actions.test.ts > setFeatureEnabled > switches opening hours on and off, writing no other setting`
- `packages/core/src/modules/app-settings/app-settings-utils.test.ts > isFeatureEnabled > reads opening hours from their own column, not the website's`

That Payky has no opening hours screen is structural: no web route or
feature imports the opening hours module. No test renders the Settings row
or the redirect against the switch: both read it through
`useFeatureEnabled`, which is off in a demo account, and review keeps them
so.
