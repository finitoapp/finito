# 0001 Finito's APK takes over-the-air updates signed by the publisher

Status: superseded by ota/0002
Date: 2026-12-12

## Context

A fix to Finito's JavaScript reached Android phones only through a new
release: a tag, the AAB on Google Play's internal track, the APKs on GitHub,
and each merchant installing it. A terminal stays on the version it has until
then. Linky already takes over-the-air updates from an xprem server
(github.com/kaladivo/xprem) at `ota.linky.fit`; `ota.finito.fit` is the same
server, where Finito is an app of its own, in the keys mode `external`: the
server holds no signing key, so a stolen server or bucket cannot push code
into the app. That mode exists only in the kaladivo fork, whose `eoas` signs
on the publisher's machine (`--private-key-path`); the npm `eoas` cannot.

## Decision

Finito's release APK takes over-the-air updates with expo-updates from
`https://ota.finito.fit/manifest` (`app.config.ts`). The app trusts only
updates signed for `apps/native-app/certs/certificate.pem`, whose private key
stays on the publisher's machine (`~/.config/finito-ota/private-key.pem` by
default) and in no repository, CI secret or server. Updates are published by
hand, `bun run ota publish production|edge` or `bun run ota rollback
production` from `apps/native-app` (`scripts/ota.sh`), which installs from
the lockfile first; a release keeps shipping the APK and AAB as before.

The runtime version is the fingerprint of the native side
(`fingerprint.config.cjs`), without `version` and `versionCode`, which every
release bumps: an update reaches every APK with the same native code, of
whichever release, and none with other native code. The fingerprint also
hashes what config plugins copy into the APK from files the config does not
name (the icon font `LucideGlyph` draws from, the data extraction rules) and
any root patch to a package's native code, since a package counts by name and
version only, and skips the package's scripts and `.gitignore`, which build nothing native.
Within one channel expo-updates takes only an update newer than the one it
runs.

Every build asks for the `production` channel. Settings > About >
Over-the-air updates switches one device to `edge` and back
(`setUpdateRequestHeadersOverride`), which expo-updates keeps across
launches; each channel serves the branch of its name. A launch runs only an
update downloaded on the channel it follows, or the APK's own bundle, which
counts as production's; so a switch to edge holds only once an edge update
for the APK's runtime is downloaded, or the device already runs one, and is
undone otherwise, since the next launch would find nothing to run and fall
back to the APK's bundle as after a failure. An edge device that launches
that way anyway (an APK with other native code, an edge update that crashed)
goes back to production. Production always has that bundle, and only
production rolls back to it: an edge device would never launch it, while the
rollback would still date it after production's updates, so edge rolls back
by publishing an older commit. The channel is not set
per build, because the request headers are part of the fingerprint: an APK
built for production would be a runtime no edge update was published for.
The same screen shows what runs, the last check and expo-updates' log, and
checks or installs on demand.

expo-updates checks on every launch and downloads in the background; a
downloaded update starts on the next launch. The app also checks whenever it
returns to the foreground, at most every 15 minutes, and offers a downloaded
update in the panel the PWA offers a new deployment in (`PwaUpdateBanner`),
only on a tab's root screen, so it never restarts the app mid-payment. Debug
builds (the dev client included, which reports updates on) load Metro's
bundle and e2e builds (`EXPO_PUBLIC_PAYKY_E2E`) keep theirs: neither takes
updates. `bun run ota` refuses to publish from a shell with any
`EXPO_PUBLIC_*` set, which the export would inline and the release build
never has.

## Alternatives considered

- Signing on the server or in CI: simpler to publish, but whoever holds the
  server or the repository's secrets could ship code to every terminal.
- The runtime as the app version (`appVersion`): no fingerprint to keep equal
  between CI and the publisher's machine, but nothing stops an update that
  needs a native module the APK lacks, and a release could never fix an older
  one over the air.
- A runtime per release (the fingerprint with the version): an update would
  reach only APKs of the version it was published from.
- A channel per build, as Linky's build profiles set it: splits the runtime,
  see above.

## Consequences

- A change to native code, a config plugin, a native dependency or the
  certificate is a new runtime: it ships as a release first, and updates
  published from it reach only its APKs.
- The fingerprint `eoas` computes on the publisher's machine must equal the
  one Gradle computed in CI; both come from the same lockfile, and the
  generated `android/` is ignored. `bun x expo-updates runtimeversion:resolve
  --platform android` shows it, the screen shows the APK's.
- Losing the private key means no APK out there can take another update until
  a release ships a new certificate; it must be kept backed up.
- The dashboard cannot roll back, republish or roll out gradually, since it
  cannot sign; `bun run ota rollback production` sends phones back to the APK's bundle,
  but only those of the runtime of the checkout it runs from: APKs with other
  native code need a rollback from a checkout of theirs.
- A device switched from edge back to production runs production's latest
  update from its next launch, even an older one than the edge update it
  ran, or the APK's bundle until production has one.
- An APK with new native code takes edge devices back to production unless
  edge has an update for its runtime first: publish to edge before releasing
  it.

## Enforced by

- `apps/native-app/src/core/ota-config.test.ts > the runtime is the native fingerprint, whatever the version`
- `apps/native-app/src/core/ota-config.test.ts > every build asks for production, so both channels share one runtime`
- `apps/native-app/src/core/ota-config.test.ts > takes only updates signed for the committed certificate`
- `apps/native-app/src/core/ota-config.test.ts > an e2e build runs the bundle it was built with`
- `apps/native-app/src/core/ota-config.test.ts > the runtime covers the files plugins copy into the APK`
- `apps/native-app/src/core/ota-config.test.ts > the runtime covers every patch to native code`
- `apps/native-app/src/platform/ota-updates.test.ts > a switch to edge holds once an edge update is downloaded`
- `apps/native-app/src/platform/ota-updates.test.ts > a switch to edge with no update for this runtime is undone`
- `apps/native-app/src/platform/ota-updates.test.ts > a switch back to edge holds while the device runs an edge update`
- `apps/native-app/src/platform/ota-updates.test.ts > a switch the device cannot make keeps the channel it follows`
- `apps/native-app/src/platform/ota-updates.test.ts > an edge device that launched the APK's bundle goes back to production`
- `apps/native-app/src/platform/ota-updates.test.ts > an update expo-updates cannot restart on waits for the next launch`
