# 0009 A feature is switched per account by a column of its own

Status: accepted
Date: 2026-11-30

## Context

Some features are not ready for every merchant. The business site
(`business-site/`) is the first one: its tab and its sync should appear only
for a merchant who asked for them. More will follow, such as opening hours, a
menu or reservations.

Such a switch belongs to the business, not to one phone: a merchant who
switches the site on expects every device of the account to show it. So it is
account data, synced through Evolu, not device state.

Evolu merges a row column by column, and the last write of a column wins.
Devices of one account can run different app versions. An older version does
not know a column added after it, so it never writes it.

## Decision

Each feature an account can switch has its own nullable `SqliteBoolean`
column of `appSettings`, named by its member of `FeatureToggle`. The business
site's column is `websiteEnabled`. `null` means off, so an account that never
touched a switch, and a row written before the column existed, has the
feature off.

`setFeatureEnabled` writes only that feature's column, without reading the
row first. `isFeatureEnabled` reads it, and is off while the settings row has
not loaded or synced yet.

Finito offers the switches under Settings > About > For developers, on a
screen titled as experimental features. The word is copy only; no
identifier, column or key carries it.

## Alternatives considered

- **One JSON array of enabled features in one column.** An older version
  writing that column, even to change another feature, would overwrite the
  whole array, and a write of one switch would need the current array first.
  Two devices switching two different features would then lose one of the
  two writes. One column per feature has neither problem.
- **Device settings.** Each device would need the switch set separately, and
  a feature such as the business site works on account data anyway.

## Consequences

- A new switchable feature adds a column to `appSettings` and a member to
  `FeatureToggle`; `isFeatureEnabled`'s parameter type fails to compile if
  the two disagree.
- Every switch costs a column that stays in the table after the feature
  ships to everyone.

## Enforced by

- `packages/core/src/modules/app-settings/app-settings-actions.test.ts > setFeatureEnabled > switches the website on and off, writing no other setting`
- `packages/core/src/modules/app-settings/app-settings-actions.test.ts > setFeatureEnabled > switches opening hours on and off, writing no other setting`
- `packages/core/src/modules/app-settings/app-settings-actions.test.ts > setFeatureEnabled > switches the receipt printer apart from the other features`
- `packages/core/src/modules/app-settings/app-settings-actions.test.ts > setFeatureEnabled > switches reservations apart from the other features`
- `packages/core/src/modules/app-settings/app-settings-utils.test.ts > isFeatureEnabled > is off until its column is true`
- `packages/core/src/modules/app-settings/app-settings-utils.test.ts > isFeatureEnabled > reads opening hours from their own column, not the website's`
