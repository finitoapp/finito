# 0004 Over-the-air updates get a screen of their own

Status: accepted
Date: 2026-12-15

## Context

ota/0002 kept the channel switch and a manual check in a section of
Settings > About and rejected a log viewer, a report and an installer as
duplicates of Expo's diagnostics and the update banner. Testing updates on
devices showed what that leaves out: whether a check ran and how it ended, a
download in progress, which update runs and when it was published, the
runtime and server it was published for, and expo-updates' own log, which a
developer can read only over ADB. Linky, which takes its updates from the
same xprem server, answered the same need with a screen of its own
(Settings > Advanced > OTA updates) and shares its log as a file rather than
showing it.

## Decision

Keep the signed APK updates, native fingerprint, publishing, rollback,
launch and foreground checks and the channel rules of ota/0001 and ota/0002,
and the Edge confirmation and running-bundle identity of ota/0003.

Settings > About opens Over-the-air updates (`/settings/about/updates`) from
one row, which says when a downloaded update waits. The screen shows:

- a warning when Expo launched the APK's bundle after an update failed;
- the state of the next update: checking, downloading with its progress, a
  failed check with its message, a downloaded update with Install and
  restart, up to date, or not checked since launch, with the last check's
  time and a Check for update button;
- the channel, production or Edge, as before;
- the running version: the app's version and version code, the running
  channel, the update id and its publication time or the APK's own bundle,
  the commit, the runtime and the server;
- Share the update report: a JSON file of the above and expo-updates' log of
  the last 24 hours, through the share sheet. The log is not shown on screen.

Anyone may check for an update and install a downloaded one, which only
restarts the app into a newer bundle of the channel the owner chose; only
changing the channel asks for the owner (`admin`). Install takes the same
restart the banner offers.

A build that takes no updates (a debug or e2e build, and the PWA, which
updates through its service worker) still lists the row, and the screen
says updates are off in this build.

## Alternatives considered

- Keep the section in About (ota/0002): no state, no install, no way to
  hand a misbehaving device's log to a developer.
- Show the log on the screen: unreadable on a phone and noisy for an owner;
  Linky dropped it for the shared file too.
- Ask for the PIN to check or install: neither changes what the device
  follows, and the banner already installs without one.
- Hide the row where updates are off: a developer on a debug build or the
  PWA would not know why the screen is missing.

## Consequences

- Staff can restart the terminal into a downloaded update from Settings;
  the banner's rule that it never restarts mid-payment holds, since the
  screen is not reachable from a payment in progress.
- The report holds no account data, only update metadata and Expo's log,
  so it can go to a developer by any channel.

## Enforced by

- `apps/native-app/src/features/settings/about/ota-updates-page.test.ts > the owner confirms edge before changing the channel or checking`
- `apps/native-app/src/features/settings/about/ota-updates-page.test.ts > anyone checks for and installs an update, only a channel change asks for the owner`
- `apps/native-app/src/platform/ota-updates.test.ts > edge keeps the app headers and production clears the override`
- `apps/native-app/src/platform/ota-updates.test.ts > an empty channel stays selected without downloading`
- `apps/native-app/src/platform/ota-updates.test.ts > an emergency launch on edge restores production`
- `apps/native-app/src/platform/ota-updates.test.ts > checks download updates and rollbacks`
