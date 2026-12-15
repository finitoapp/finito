# 0002 Select the update channel in About

Status: superseded by ota/0004
Date: 2026-12-13

## Decision

Keep the signed APK updates, native fingerprint, publishing, rollback and
launch and foreground checks of ota/0001. The owner selects production or
edge in Settings > About. Both channels use the same APK. Persist the choice
through Expo and check immediately. An empty channel or a failed check leaves
the choice in place so the next check can retry. Expo matches launch headers,
and the embedded bundle belongs to production. If edge has no runnable update
and Expo starts in emergency mode, restore production for subsequent launches.

About shows the running update and offers a manual check. The existing banner
offers a restart on a tab root. A separate log viewer, report and installer
would duplicate Expo diagnostics and the banner.

## Enforced by

- `apps/native-app/src/core/ota-config.test.ts > the runtime is the native fingerprint, whatever the version`
- `apps/native-app/src/core/ota-config.test.ts > every build asks for production, so both channels share one runtime`
- `apps/native-app/src/core/ota-config.test.ts > takes only updates signed for the committed certificate`
- `apps/native-app/src/core/ota-config.test.ts > an e2e build runs the bundle it was built with`
- `apps/native-app/src/core/ota-config.test.ts > the runtime covers the files plugins copy into the APK`
- `apps/native-app/src/core/ota-config.test.ts > the runtime covers every patch to native code`
- `apps/native-app/src/platform/ota-updates.test.ts > edge keeps the app headers and production clears the override`
- `apps/native-app/src/platform/ota-updates.test.ts > an empty channel stays selected without downloading`
- `apps/native-app/src/platform/ota-updates.test.ts > an emergency launch on edge restores production`
- `apps/native-app/src/platform/ota-updates.test.ts > checks download updates and rollbacks`
