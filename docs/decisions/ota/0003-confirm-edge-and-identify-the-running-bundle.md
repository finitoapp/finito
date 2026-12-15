# 0003 Confirm Edge and identify the running bundle

Status: accepted
Date: 2026-12-13

## Decision

Edge updates can interrupt sales. Ask the owner to confirm before selecting
Edge. Cancelling leaves the selection unchanged and starts no check.

The selection in About targets future checks (ota/0002). Show the running
channel separately, with the short Git commit when available. The embedded
bundle is production, also when Expo starts it in emergency mode. For an OTA update read the branch from the signed
manifest and show an unknown channel if it cannot be identified.

## Enforced by

- `apps/native-app/src/features/settings/about/ota-updates-page.test.ts > the owner confirms edge before changing the channel or checking`
- `apps/native-app/src/platform/ota-updates.test.ts > the running version follows the bundle even after switching channels`
