# Releases

| Target | Ships | Version shown |
| --- | --- | --- |
| `edge.app.finito.fit` (PWA) | every push to `main` | `<last release>-edge.<sha>` |
| `app.finito.fit` (PWA), Finito's Android app on Google Play (internal track) and GitHub Releases | a `v<version>` tag | `<version>` |
| Finito's Android app over the air | a manual run of the [`Publish OTA`](#over-the-air-updates) workflow | the published commit's `version` |

A tag ships Finito, the native app (`fit.finito.app`, `docs/finito-deployment.md`). Payky (`docs/decisions/brand/`), the web app and its Capacitor shell (`me.payky`), is no longer built in CI since 2026-12-09: v26.12.0 was its last Android release, and its iOS build (Codemagic), the Capacitor debug build and the web app's Playwright workflow are gone too.

Versions are CalVer `YY.M.MICRO` (`26.10.3`); MICRO restarts at 0 each month and stays below 100, because Payky's Android `versionCode` is `YY*10000 + M*100 + MICRO` (`apps/native-shell/android/app/build.gradle`). Finito's is `YY*1000000 + M*10000 + MICRO` (`apps/native-app/app.config.ts`). Each release's `versionCode` must be higher than that of every AAB Google Play already has for the app, one uploaded by hand included.

## How the version gets into a build

`version` in `package.json` is the last release. `bun run release` (`bin/release.ts`) is the only thing that changes it: it commits the next version as `chore(release): v<version>` and tags that commit. `apps/web-app/vite.config.ts` builds the release commit as the version itself and every other commit as `<version>-edge.<sha>`; that string is `__APP_VERSION__`, the About page's version and Sentry's release. Gradle reads the same `package.json`.

## Release

1. On an up-to-date `main` with a clean working tree, run `bun run release`.
2. The pushed tag starts `.github/workflows/release.yml`, which checks the tag matches `package.json`, runs `bun run check`, then in parallel:
   - `web` force-pushes the `production` branch to the tag; the `finito` Vercel project deploys it to `app.finito.fit`.
   - `finito-android` builds Finito's AAB from `apps/native-app` (`expo prebuild`, then Gradle, signed by `apps/native-app/plugins/with-release-signing.cjs`) and from that AAB, with `bundletool`'s system mode, one APK per ABI — `arm64-v8a`, `armeabi-v7a`, `x86_64` and `x86`, ~55–75 MB each (the universal APK of all four was ~200 MB) — each checked not to carry the debug key. It keeps the APKs for the release, then uploads the AAB to Google Play's internal track with the service account (`GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`), which may release `fit.finito.app`. Finito's AAB is also kept as the run's `finito-aab` artifact, for uploading to Google Play by hand should its upload fail.
   - `github-release` then creates the release, `Finito v<version>`, with Finito's four APKs, once the job has built them, even if the Google Play upload failed. Finito's landing links `https://github.com/finitoapp/finito/releases/latest/download/finito-release-signed.apk`, so that file keeps its name (`docs/decisions/landing/0005`); Payky's links v26.12.0's `app-release-signed.apk` (`docs/decisions/landing/0019`). `finito-release-signed.apk` is the `arm64-v8a` one, which nearly every Android phone runs, and it is the only one of Finito's without its ABI in the name: the others are `finito-release-signed-armeabi-v7a.apk` (older 32-bit phones), `-x86_64.apk` and `-x86.apk` (emulators, Chromebooks). arm64-v8a gets no suffixed copy, which would be a second 70 MB asset with the same bytes.

A failed job is re-run from the Actions page. A tag is never moved: a fix ships as the next version.

## Hotfix

1. `git switch -c hotfix/<name> v<version>`, commit the fix and push the branch.
2. Run `bun run release` on that branch; the release commit and tag land on it.
3. Cherry-pick the fix to `main`, or the next release drops it. `package.json` on `main` keeps the older version until then, which only affects edge's label.

## Over-the-air updates

Finito's release APK fetches JavaScript updates from `ota.finito.fit`, an xprem server built from github.com/kaladivo/xprem (the same one as Linky's `ota.linky.fit`), on the `production` channel; Settings > About > Over-the-air updates switches one device to `edge` (`docs/decisions/ota/0002`). An update reaches every APK whose native code it was built for, whatever its release: the runtime version is the fingerprint of the native side without the version (`apps/native-app/fingerprint.config.cjs`). A change to native code, a config plugin, a native dependency or `certs/certificate.pem` is a new runtime and ships as a release first. The one exception is `modules/finito-password-manager`, which the fingerprint leaves out so that v26.12.1, built before it, keeps getting updates; the exception goes with the next new runtime (`docs/decisions/ota/0005`).

To publish, open Actions > Publish OTA > Run workflow on `main` and give it a commit. The workflow (`.github/workflows/ota.yml`, `docs/decisions/ota/0008`, `ota/0009`) exports it once and then waits. In the run, Review deployments publishes that export to the channel you approve: `ota-edge`, `ota-production`, or both, in any order and at different times. Try it on edge first where you can.

Production is offered only for a commit of `main` or `hotfix/*` whose native code is the latest release's, once `bun run check` has passed; the run's warnings say why it was skipped. A new run cancels the previous one, so approve production before you start another. A change to the workflow or `.github/ota/` changes what holds the signing key; review it as such.

The workflow needs the environments `ota-edge` and `ota-production`, set up once by a repository admin:

```bash
for env in ota-edge ota-production; do
  gh api -X PUT repos/finitoapp/finito/environments/$env --input - <<< "{\"reviewers\":[{\"type\":\"User\",\"id\":$(gh api user -q .id)}],\"deployment_branch_policy\":{\"protected_branches\":false,\"custom_branch_policies\":true}}"
  gh api -X POST repos/finitoapp/finito/environments/$env/deployment-branch-policies -f name=main
  gh secret set OTA_SIGNING_KEY -R finitoapp/finito --env $env < ~/.config/finito-ota/private-key.pem
  gh secret set EOO_TOKEN -R finitoapp/finito --env $env
done
```

### From your machine

`bun run ota` does the same without GitHub. It is the way to roll back and to reach APKs with other native code than the latest release.

The server holds no key. `apps/native-app/scripts/ota.sh` signs every update and rollback on your machine with `~/.config/finito-ota/private-key.pem` (or `FINITO_OTA_PRIVATE_KEY`), the pair of `apps/native-app/certs/certificate.pem`; keep it backed up, since without it no APK out there takes another update until a release ships a new certificate. It needs `eoas` built from that fork (the npm one cannot sign) and an API token of the Finito app from the dashboard (`https://ota.finito.fit/dashboard`), which the dashboard's Channels page maps `production` and `edge` to the branches of their names. The script publishes to `ota.linky.fit`, the host the server hands its upload URLs out on; phones still fetch from `ota.finito.fit`.

From `apps/native-app`, on a clean tree at the commit to ship, try it on `edge` first:

```bash
EOO_TOKEN=<token> bun run ota publish edge -m "<what changed>"
EOO_TOKEN=<token> bun run ota publish production -m "<what changed>"
EOO_TOKEN=<token> bun run ota rollback production   # back to the bundle built into the APK; edge rolls back by publishing an older commit
```

`bun x expo-updates runtimeversion:resolve --platform android` prints the runtime an update is published for. A publish or rollback reaches only that runtime: to roll back APKs with other native code, run the rollback from a checkout of their release. The script installs from the lockfile first, so the runtime is the lockfile's, and refuses a shell with any `EXPO_PUBLIC_*` or `PAYKY_APP_VERSION` set, since the export would ship it. Production also needs a clean tree at a commit pushed to `main` or a `hotfix/*` branch, and `bun run check` to pass, which the script runs first (`docs/decisions/ota/0007`); edge and a rollback need neither. Select edge after publishing a compatible update. The choice survives a failed check, but an emergency launch without a runnable edge update restores production. A patch to a package's native code (`bun patch`) goes into `extraSources` in `fingerprint.config.cjs`. A phone downloads an update when the app starts or returns to the foreground (at most every 15 minutes) and starts it on its next launch, or at once from the update panel on a tab's root screen. The dashboard cannot roll back, republish or roll out gradually, since it cannot sign.

## Rollback

The PWA: Instant Rollback in the `payky` Vercel project, which lasts until the next release moves `production`. Google Play has no rollback; ship a hotfix.

## Edge

Edge is a separate origin with its own local storage, but it syncs through the same Evolu servers and calls the same services as production. Whatever edge writes must stay readable by the last release.

## Vercel and GitHub setup

Two Vercel projects build the payment app from this repository:

- `payky`: domain `payky.me`. Its Ignored Build Step is `exit 0` since 2026-12-09, so it builds nothing and payky.me keeps its last deployment.
- `payky-edge`: domain `edge.payky.me`. Its Ignored Build Step is `exit 0` since 2026-12-09 too, so neither `main` nor pull requests build there.

Each app project has its own environment variables (AI proxy key, donation wallet, Sentry); a new one goes into both, and into Finito's `finito` and `finito-edge`, which serve the same API on `app.finito.fit` (`docs/finito-deployment.md`).

GitHub secrets used by `release.yml`: `FINITO_ANDROID_KEYSTORE_BASE64`, `FINITO_ANDROID_KEYSTORE_PASSWORD`, `FINITO_ANDROID_KEY_ALIAS`, `FINITO_ANDROID_KEY_PASSWORD`, and `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`, which needs release access to `fit.finito.app`. Payky's `ANDROID_KEYSTORE_*` and `ANDROID_KEY_*` secrets are no longer read.

## Workspace build inputs

The root `package.json` remains the version source. Web/Vite and Sentry read it
from `apps/web-app`; Gradle reads it from `apps/native-shell/android/app`.
Run native commands through the root `cap:*` scripts. The keystore remains at
the repository root, outside the native project; release artifacts are under
`apps/native-shell/android/app/build/outputs`. Capacitor sync regenerates the
Android and iOS dependency references after installation.

The Vercel project root is `apps/web-app`. Enable access to source files outside
that root so the deployment can install the root lockfile, apply the Evolu patch
and build `packages/core`. The checked-in Vercel commands install and build from
the repository root and serve `apps/web-app/dist`. Validate a preview before
shipping: the local Node API smoke test does not verify Vercel tracing or rewrites.

## Landing site

Two further Vercel projects build `apps/landing`: `payky-landing-edge` ships
from `main`, and `payky-landing` from `landing-production`, independently of
the app's release branch and CalVer. Each app proxies `/landing` and
`/sitemap.xml` to its corresponding landing project's stable address. See
[landing deployment](landing-deployment.md) for setup, local development,
preview behavior and rollout order.
