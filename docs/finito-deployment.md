# Finito deployment

Finito is the native app in `apps/native-app` and the PWA exported from it
(`docs/decisions/brand/`). Its PWA and the API it calls are served from
`app.finito.fit`; the Android app calls the same API by URL.

## Vercel projects

All four live in the `josef-ks-projects` team, connected to `finitoapp/finito`,
with files outside the Root Directory enabled as build inputs and Node 24:

| Project | Root Directory | Production Branch | Domain |
| --- | --- | --- | --- |
| `finito-edge` | `apps/native-app` | `main` | `edge.app.finito.fit` |
| `finito` | `apps/native-app` | `production` | `app.finito.fit` |
| `finito-landing-edge` | `apps/landing` | `main` | `edge.finito.fit` |
| `finito-landing` | `apps/landing` | `landing-production` | `finito.fit`, `www.finito.fit` (308 to `finito.fit`) |

The product library (`docs/product-library.md`) is a fifth project in the same
team, `product-library`, built from its own repository
(`finitoapp/product-library`) and served at `products.finito.fit`. Like the
other `finito.fit` hosts, the subdomain is verified through a
`vc-domain-verify` TXT record on `_vercel.finito.fit` in Cloudflare, where
`finito.fit`'s DNS lives.

`finito` and `finito-landing` share their production branches with `payky`
and `payky-landing`, so a release (`docs/releases.md`) or a landing promotion
ships both brands at once. Both have preview deployments off and an Ignored
Build Step of `[ "$VERCEL_GIT_COMMIT_REF" != "production" ]`, resp.
`!= "landing-production"`; `finito-edge` skips `production`.

## The app project

`apps/native-app/vercel.json` installs from the repository root and runs
`bun run build:native:web`: Expo's web export into `apps/native-app/dist`,
stamped with the build's version (`bin/app-build.ts`, an edge build carries
its commit), plus the `repo-snapshot.json` the assistant reads. Every path
without a dot falls back to `index.html` for expo-router.

The build ends with Workbox's `generateSW`, which writes `sw.js` precaching
every file of the export but the repository snapshot, and fails when a file
would be left out. An installed PWA therefore starts without a network, and a
tab opened before a deploy keeps the lazy chunks the new deployment no longer
serves. `src/platform/service-worker.web.ts` registers it (not in Expo's dev
server or the e2e exports); a new deployment's worker waits until the
"new version" panel above a tab's root screen (`PwaUpdateBanner`) is
accepted, which reloads the app, or until every window of it is closed, and
the app looks for one whenever it returns to the foreground and hourly. A page
the worker does not control, after a hard reload, came from the network and is
offered nothing: taking a worker over would not reload it.
Should a precache ever serve a shell whose chunks fail, the error screen's
"Clear cache and reload" unregisters the worker and deletes its caches. Once
the device holds an onboarded account the app asks the browser to keep its
storage (`navigator.storage.persist()`, on every start, so a PWA installed
later is granted then); Diagnostics shows the answer. `vercel.json` serves
`/_expo/static/` and `/assets/`, whose file names all carry a content hash,
as `immutable` for a year.

The API is the web app's, unchanged. Vercel deploys only the functions under
the project's own `api/`, so `apps/native-app/api` holds one re-export per
handler of `apps/web-app/api`; `src/core/api-reexports.test.ts` fails on a
handler without its twin. A deployment names its brand through `PAYKY_BRAND`
(brand/0003).

Among them are the service proxies `/api/proxy/fio` and `/api/proxy/moneta`,
through which the PWA reaches the banks once a device allows it
(service-proxy/0001). They answer only their own origin, so the PWA calls
them on the origin it was served from, a `*.vercel.app` alias included; only
Expo's dev server, which has no `/api`, calls `EXPO_PUBLIC_PAYKY_API_BASE_URL`
and needs its origin in `PAYKY_SERVICE_PROXY_ALLOWED_ORIGINS`. `vercel.json` sets
`"regions": ["fra1"]` at the top level, as `apps/web-app/vercel.json` does for
Payky: it keeps the bank data in the EU and moves every function of the
project, not just the proxies, to Frankfurt.

## Environment

| Variable | `finito` | `finito-edge` |
| --- | --- | --- |
| `PAYKY_BRAND` | `finito` | `finito` |
| `PAYKY_APP_CHANNEL` | `production` | `edge` for Production, `prev` for Preview |
| `EXPO_PUBLIC_PAYKY_API_BASE_URL` | unset (`https://app.finito.fit`) | `https://edge.app.finito.fit` |
| `EXPO_PUBLIC_SENTRY_DSN` | Payky's DSN | Payky's DSN |
| `PAYKY_DONATE_IDENTIFIER` | `donate@finito.fit` | `donate@edge.finito.fit` |
| `PAYKY_DONATE_SPARK_MNEMONIC` | Payky's | Payky's |
| `PAYKY_AI_UPSTREAM_API_KEY` | Payky's | Payky's |
| `PAYKY_AI_UPSTREAM_URL`, `_MODEL`, `PAYKY_AI_MAX_TOKENS` | Payky's | unset |
| `PAYKY_SERVICE_PROXY_ALLOWED_ORIGINS` | unset | local dev origins, such as `http://localhost:8081` |
| `EXPO_PUBLIC_FINITO_SITES_URL` | unset (`https://sites.finito.fit`) | unset |

The secrets are Payky's own values (one donation wallet, one AI key, one Sentry
project); Vercel does not reveal sensitive values, so they are entered by hand.
`PAYKY_DONATE_IDENTIFIER` is needed because the Lightning address
`donate@finito.fit` is answered through the landing on `finito.fit`, while the
function sees its own host, `app.finito.fit`.

`PAYKY_SERVICE_PROXY_ALLOWED_ORIGINS` lists, comma-separated, the foreign
origins the service proxies answer with CORS besides their own: Expo web on
`localhost:8081` (and Payky's `bun run dev` on `payky-edge`) point their API at
an edge deployment and call it cross-origin. It is set on the edge projects
only; production answers its own origin alone. Unset or invalid, it allows
none.

## Channels

A build names its channel in the name an installed app shows (brand/0005),
so a home screen tells the builds apart:

| Channel | Build | Name |
| --- | --- | --- |
| `production` | `finito` (app.finito.fit); the release APK and AAB | `Finito` |
| `edge` | `finito-edge`, Production (edge.app.finito.fit) | `Finito edge` |
| `prev` | `finito-edge`, Preview (pull requests) | `Finito prev` |
| `dev` | Expo's dev server, a local `bun run build:native:web`, the debug APK | `Finito dev` |

The PWA takes its channel from `PAYKY_APP_CHANNEL`, which
`scripts/build-web.ts` reads and writes into the exported `index.html` and
`manifest.webmanifest`. Unset, it is `dev`, so plain `Finito` is only ever
set on purpose. Expo's dev server names only its tab. The APK takes its
channel from the Gradle build type instead: the release build keeps the
config's `name`, and `plugins/with-debug-app-id.cjs` names the debug build
types `Finito dev`.

## The landing projects

`finito-landing` and `finito-landing-edge` build `apps/landing` with
`PAYKY_LANDING_BRAND=finito` (landing/0013): the same pages as Payky's, at
the root of `finito.fit`, naming Finito, plus the card terminal
documentation Comgate certifies Finito by, which Payky's landing does not
have (landing/0015). After a deployment, verify `/`, `/en`, `/eet-2-0`,
`/jak-to-funguje`, `/privacy` and `/terminal` with their `/en` and `/sk`
variants. The terminal page's screenshots come from
`apps/native-app/docs/terminal/<language>/` (see below); a missing one fails
`landing-terminal-shots.test.ts`. `VITE_PAYKY_API_BASE_URL` names the
app they send visitors to and whose `/api/contact` the form calls:
`https://app.finito.fit`, resp. `https://edge.app.finito.fit`. The build
writes the site's `sitemap.xml` and `robots.txt`; `apps/landing/vercel.json`
forwards `/.well-known/lnurlp/donate` to the matching app, which answers
`donate@finito.fit`.

## The business site

`apps/business-site` serves every business site on one host,
`sites.finito.fit`: a site's pages at `https://sites.finito.fit/<slug>` and
`/<slug>/<page>`, its site API at `/<slug>/api`, and the admin API at
`/api/admin/*` (`docs/decisions/business-site/`; business-site/0011, and
business-site/0006 before it, say why not `<slug>.finito.fit` yet). The
admin creates sites; Finito pairs with one through its pairing link and
pushes its content, which the site keeps in Upstash Redis
(business-site/0008, business-site/0009).

**State on 2026-12-01.** The project runs in production, deployed from a
local checkout before the app was on `main`: first on 2026-11-29, then on
2026-12-01 with the pushed content (business-site/0009) and
`BUSINESS_SITE_ADMIN_TOKEN` set for Production. `sites.finito.fit` is verified
and Upstash is connected; Git is not. Until it is, deploy the same way from
the repository root, with a token of the team:

```sh
# .vercelignore (temporary): **/node_modules **/.next **/dist **/dist-ssr
# **/dist-native **/.tmp **/coverage apps/native-shell/android
# apps/native-shell/ios apps/native-app/android docs/videos
VERCEL_ORG_ID=team_mhJL95FZWLAEJibOLaIuaz5y \
VERCEL_PROJECT_ID=prj_Q2LZA3bBxvGGmXhFKitSPqDD2ibm \
  bunx vercel@65.16.0 deploy --prod --yes --token "$VERCEL_TOKEN"
```

Left over from the first test, to clean up:

- The Upstash variables (`KV_*`, `REDIS_URL`) are scoped to Production *and*
  Preview. Narrow them to Production before connecting Git (see "Store and
  environment").
- `BUSINESS_SITE_CORS_ORIGINS` adds `http://localhost:8081`, for Finito run
  from Expo's dev server. Delete the variable to fall back to the default.
- `BUSINESS_SITE_REGISTRY_JSON` and `BUSINESS_SITE_EVOLU_RELAY`, if set, are
  left from the registry over site owners, which nothing reads any more;
  delete them.
- The old registry's keys are still in Upstash: `site:<slug>`,
  `owner:<ownerId>`, `blocked:<ownerId>` and `lock:<ownerId>`, among them
  `sites.finito.fit/demo` of a throwaway owner. Those sites are test sites
  and are not migrated: delete the keys (see "By hand"), and have the admin
  create again any site still wanted.
- `*.finito.fit` stays attached to the project, unverified.
- The firewall rule below is not set up yet.

### The project

A sixth project in the same team, `finito-business-site`
(`prj_Q2LZA3bBxvGGmXhFKitSPqDD2ibm`, created 2026-11-29):

- Root Directory `apps/business-site`, files outside it included as build
  inputs, Node 24, framework Next.js, functions in `fra1`.
- Vercel Authentication on everything but custom domains (the team default).
- Not yet connected to `finitoapp/finito`. Connect it (Settings → Git) once
  `apps/business-site` is on `main`. Before then every push and every pull
  request of the repository would start a build of a Root Directory that
  does not exist and fail. Production Branch `main`, previews on pull
  requests.
- `apps/business-site/vercel.json` sets the framework (Next.js), installs
  with `bun install --frozen-lockfile` from the repository root and builds
  `bun run build:business-site`, which emits `@payky/core`'s `dist` before
  `next build`. `"regions": ["fra1"]` keeps the functions next to the
  store.

### Domains

`sites.finito.fit` is the one domain in use: every site is a path on it
(business-site/0011). `*.finito.fit` is attached too, for the day slugs get
hosts of their own, and stays unverified until then; the routing already
knows `<slug>.finito.fit`, dormant. An explicit host wins over the
wildcard, so `finito.fit`, `www.`, `app.`, `edge.`, `products.` and
`live-relay.finito.fit` stay where they are; their slugs are reserved
(`reservedSiteSlugs`), so no site can take or serve them anyway.

Both are attached to `finito-business-site` (2026-11-29). `finito.fit` is not
a domain of this team in Vercel, so like every host above each one is verified
by a `vc-domain-verify` TXT record on `_vercel.finito.fit` in Cloudflare. For
now only `sites.finito.fit` needs its record; the wildcard's waits until slugs
get a certificate:

| Name | Type | Value | |
| --- | --- | --- | --- |
| `_vercel` | TXT | `vc-domain-verify=sites.finito.fit,b18c642c554fe52a384a` | needed now |
| `_vercel` | TXT | `vc-domain-verify=*.finito.fit,33f7cd9c047e0205beea` | later, with the certificate |

The TXT records go next to the existing ones, never replacing them.

The hosts already resolve to Vercel through the wildcard A records
(`216.198.79.1`, `216.198.79.65`, DNS only). `sites.finito.fit`, an explicit
host, gets its certificate through the HTTP challenge.

A wildcard certificate needs the DNS challenge, at `_acme-challenge.finito.fit`.
**Do not delegate that name to Vercel's nameservers.** `live-relay.finito.fit`
is proxied through Cloudflare. Its edge certificate (Google Trust Services,
`finito.fit`, `live-relay.finito.fit`, `*.live-relay.finito.fit`, valid until
2027-01-31) is renewed by Cloudflare through TXT records at that very name. A
delegation would break that renewal and, with it, TLS on the live relay. This
is why every site lives under `sites.finito.fit` for now (business-site/0006,
which lists the ways out).

Before 2026-11-29 a random subdomain already presented a Let's Encrypt
`CN=*.finito.fit` certificate valid until 2027-01-15 and answered
`404 DEPLOYMENT_NOT_FOUND`. The certificate is not in this team's list, and
nothing in it held the wildcard.

After a deployment, `https://sites.finito.fit/` redirects to
`https://finito.fit`, `https://sites.finito.fit/s/bistro` and
`https://sites.finito.fit/api/sites/bistro` answer 404, `POST /api/admin/sites`
without the admin token answers 401, and a published site renders at
`https://sites.finito.fit/<slug>`.

### Store and environment

The sites' store is Upstash Redis from the Vercel Marketplace (Storage →
Upstash for Redis), in Frankfurt (`eu-central-1`), connected to the
project's Production environment only. When connecting it, untick Preview
and Development, and check afterwards (Settings → Environment Variables)
that `KV_REST_API_URL` and `KV_REST_API_TOKEN` are scoped to Production
alone: a pull request's preview runs any branch's code, and with these it
could write the production sites. A preview without them falls back to an
in-memory store, as `next dev` does (`src/server/site-deps.ts`; only
Production answers 503 without one): each function instance holds its own,
lost when the instance goes, so a site created there may be missing on the
next request. Give Preview a second database, and an admin token of its
own, if previews are to serve sites.

| Variable | Value |
| --- | --- |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | set by the Upstash integration, Production only |
| `BUSINESS_SITE_ADMIN_TOKEN` | the admin API's bearer token, at least 32 characters (`openssl rand -base64 32`), Production only, Sensitive; unset, the admin API refuses everyone |
| `BUSINESS_SITE_CORS_ORIGINS` | unset (default `https://app.finito.fit,https://edge.app.finito.fit`) |
| `PRODUCT_LIBRARY_BASE_URL` | unset (default `https://products.finito.fit`, the menu's pictures, offer/0005) |

`src/server/site-env.ts` reads them per request. An invalid value fails
every request with "Invalid business site environment." and logs nothing
else, since the env holds the admin token. Rotating the admin token is
changing the variable. Finito's Android app needs no CORS; the edge PWA
calls the production site API too, hence its origin above.

One database holds every site, each key naming its slug:

| Key | Value |
| --- | --- |
| `bs:site:<slug>` | `{"template":"basic","tokenHash":"<sha256 hex>"\|null,"createdAt":"<ISO time>"}`, created with `SET NX` |
| `bs:pairing:<slug>` | the pairing code's SHA-256 in hex, for 7 days |
| `bs:content:<slug>` | `{"version":"<ISO time>","content":{…}}`, the last accepted push |
| `bs:blocked:<slug>` | `1` while the site is taken down |
| `bs:lock:<slug>` | a pairing's or a push's lock, 30 s at most |

### Creating a site

The admin API takes one request, with the admin token (business-site/0008):

```sh
cd apps/business-site && vercel env pull .env.local --environment=production
set -a && . ./.env.local && set +a
curl -s https://sites.finito.fit/api/admin/sites \
  -H "Authorization: Bearer $BUSINESS_SITE_ADMIN_TOKEN" \
  -H "content-type: application/json" \
  -d '{"slug":"bistro","template":"basic"}'
```

It answers `{"status":"created","url":"https://sites.finito.fit/bistro","pairingUrl":"https://sites.finito.fit/bistro#pair=<code>"}`,
or `taken`, `reserved` or `invalid` (a malformed body, slug or an unknown
template). Hand the pairing link to the merchant, who pastes it under
Website → Connect a site in Finito; it works once, within seven days. The
site answers 404 until the merchant's first save publishes it.

### Firewall

A Vercel Firewall rule rate-limits the site API (path matches `/*/api/*`,
and `/*/api`, per IP, answering 429), replacing the old rule on
`/api/sites`. Finito's publish job pushes each site once per app start and
once per change, and the Website tab reads each site's status, so start
around 30 requests a minute per IP. Guessing a pairing code (256 bits) or a
token is no threat; the limit only keeps one client from flooding the
store.

### By hand

Vercel → Storage → the database → "Open in Upstash" (or
`vercel integration open`) leads to Upstash's Data Browser and its CLI tab.
From a terminal, the REST API takes one command per request as a JSON
array, with the variables pulled as under "Creating a site":

```sh
kv() { curl -s "$KV_REST_API_URL" -H "Authorization: Bearer $KV_REST_API_TOKEN" -d "$1"; }
kv '["GET","bs:site:bistro"]'
kv '["SCAN","0","MATCH","bs:site:*","COUNT","100"]'
```

A takedown (business-site/0008) is a key of its own: the site API answers
`blocked` and takes no push or pairing, and the pages answer 404 after their
next rebuild, within a minute. `DEL` lifts it, leaving the site as it was:

```sh
kv '["SET","bs:blocked:bistro","1"]'
kv '["DEL","bs:blocked:bistro"]'
```

A new pairing link, for a lost or leaked token or a move to another
account, is a new code's hash; using it revokes the current token. The
code is 32 random bytes in base64url, and the key holds its SHA-256 in hex
for seven days, as `site-store.ts` writes it:

```sh
code=$(openssl rand 32 | basenc --base64url | tr -d '=\n')
hash=$(printf %s "$code" | sha256sum | cut -d' ' -f1)
kv "[\"SET\",\"bs:pairing:bistro\",\"$hash\",\"PX\",\"604800000\"]"
echo "https://sites.finito.fit/bistro#pair=$code"
```

Deleting a site deletes its five keys, which frees the slug:

```sh
kv '["DEL","bs:site:bistro","bs:pairing:bistro","bs:content:bistro","bs:blocked:bistro","bs:lock:bistro"]'
```

The old registry's keys (`site:*`, `owner:*`, `blocked:*`, `lock:*`) are
read by nothing since sites moved to the admin API. List them and delete
each:

```sh
kv '["SCAN","0","MATCH","site:*","COUNT","100"]'   # then owner:*, blocked:*, lock:*
kv '["DEL","site:demo","owner:_OglW2srecmvfGkFJe2G8Q"]'
```

## The digital receipt viewer

`apps/document-link` is the page a customer opens from a digital receipt's
QR code (`docs/decisions/document-link/`): a static Vite build that reads the
receipt from the relays in the browser, with no API of its own.
`apps/document-link/vercel.json` installs from the repository root, builds
`bun run build:document-link` into `dist` and rewrites every path to
`index.html`. It needs no environment variables: the relays are
`documentLinkRelayUrls` unless a build sets `VITE_DOCUMENT_LINK_RELAY_URLS`.

Which viewer Finito's links open is `EXPO_PUBLIC_FINITO_DOCUMENT_LINK_URL`
(`native-env.ts`), its origin only. Unset, a dev build (Expo's dev server, the
debug APK) links to edge's and any other to production's; the PWA export
(`scripts/build-web.ts`) sets it per channel, production's for `production`
and edge's for every other, so `finito-edge` links to edge with no project
variable. A release APK and both OTA channels link to production; a release
build that should link elsewhere sets the variable at build time.

Two projects in the same team, created 2026-12-18, set up as the landing
pair is: Root Directory `apps/document-link`, files outside it included as
build inputs, Node 24, framework Vite, skipping deployments without changes
to the root directory or its dependencies.

| Project | Id | Production Branch | Ignored Build Step | Domain |
| --- | --- | --- | --- | --- |
| `finito-document-link-edge` | `prj_w4A2sjYBeVpdKQPr0xtMGGwRs5Qm` | `main` | `[ "$VERCEL_GIT_COMMIT_REF" != "main" ]` | `edge.uctenka.finito.fit` |
| `finito-document-link` | `prj_ykPyvSGkYNXe3VlW6BK9K5hLJgID` | `document-link-production` | `[ "$VERCEL_GIT_COMMIT_REF" != "document-link-production" ]` | `uctenka.finito.fit` |

`finito-document-link` has preview deployments off and Vercel
Authentication on previews only, as `finito-landing` has; the edge project
has neither. Both domains resolve to Vercel already (`finito.fit`'s DNS in
Cloudflare); each is verified (2026-12-18) by a `vc-domain-verify` TXT
record on `_vercel.finito.fit`, next to the existing ones:

| Name | Type | Value |
| --- | --- | --- |
| `_vercel` | TXT | `vc-domain-verify=uctenka.finito.fit,3b316ba7f97705cca024` |
| `_vercel` | TXT | `vc-domain-verify=edge.uctenka.finito.fit,9d1c4328461dfe8951eb` |

Both projects are connected to `finitoapp/finito` (2026-12-18). The viewer
ships apart from the app's release, as the landing does: a push to `main`
deploys edge's, and production's is promoted by moving
`document-link-production` to a commit verified on edge,
`git push origin <sha>:document-link-production`, with no CalVer bump or app
release. Instant Rollback in the project reverts it. A viewer must read
every receipt any earlier Finito published, since the links live on paper;
a change to the `documentLink` row moves the branch only after the release
of the app that writes it.

## The ways of selling on the home page

`bun run docs:sale-ways` films them (landing/0029): it drives Finito's web
export through a sale of each way in cs, en and sk and rewrites
`apps/native-app/docs/sale-ways/`, a WebP per tap and `frames.json` with the
taps' places. Run it with `docs:screenshots:native` when the app's look
changes; `PAYKY_SCREENSHOT_SKIP_BUILD=1` reuses the last export, in about two
minutes.

## The card terminal screenshots

The terminal page shows the app's own screens, captured from Finito's web
export at the NEXGO N92's 720×1600 display and committed as WebP in
`apps/native-app/docs/terminal/<cs|en|sk>/<shot>.webp`, under the names of
`packages/doc-mockups/src/terminal-shots.ts`:

```sh
bun run docs:screenshots:terminal                            # every scenario, en/cs/sk
PAYKY_SCREENSHOT_SCENARIOS=closure bun run docs:screenshots:terminal
PAYKY_SCREENSHOT_LANGUAGES=en bun run docs:screenshots:terminal
PAYKY_SCREENSHOT_SKIP_BUILD=1 bun run docs:screenshots:terminal  # the last export
```

It exports the app with `EXPO_PUBLIC_PAYKY_E2E=1` into
`apps/native-app/.tmp/docs-web-e2e`, so the fake SwitchioPay
(`src/e2e/e2e-switchio-presets.ts`) stands in for the terminal, and drives
the scenarios of `scripts/screenshots/terminal-scenarios.ts` (`activation`,
`payment`, `reversal`, `refund`, `reversal-declined`, `closure`, `edges`,
`restored`, `canceled-but-paid`, `not-installed`, `demo`), each in a fresh
app, onboarded on the keypad with card payments on, at the same moment
(13 November 2026, 10:30 in Prague: Playwright's clock in the page, a pinned
`Date` in Evolu's workers). The account, its device name and the payments'
ids are new on every run, so a regenerated set still differs where they
show. A failed scenario leaves
its last screen in `apps/native-app/.tmp/docs-terminal/<language>/`.
Regenerate the set when the card flow, the app's design or its copy changes:
the test notices a missing screenshot, not a stale one. SwitchioPay's own
screens cannot be captured; the page draws a placeholder for them.

## Outside Vercel

- `live-relay.finito.fit`: DNS and TLS to the live relay's server, which
  routes by path, not host. New Finito accounts start on it (brand/0003).
- Android: the Play listing for `fit.finito.app`, its upload keystore and the
  `FINITO_ANDROID_*` GitHub secrets the release job signs with
  (`docs/releases.md`), and release permission for `fit.finito.app` in the
  Play Console for the service account Payky's upload already uses
  (`GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`). Google Play takes API uploads only
  once an app has a first release, so the first AAB is uploaded by hand in
  the Play Console.

## Android release

`finito-android` in `.github/workflows/release.yml` builds the APK and AAB from
the same tag as Payky's. `plugins/with-release-signing.cjs` signs the release
build with the key Gradle is handed as `finitoReleaseStoreFile` and its
passwords; without them it keeps the debug key, as a local or e2e release
build does, and the job fails on an APK signed by it. From the AAB, bundletool
makes one APK per ABI. The release publishes all four: the `arm64-v8a` one as
`finito-release-signed.apk`, the name Finito's landing links, and the others as
`finito-release-signed-<abi>.apk` (`armeabi-v7a`, `x86_64`, `x86`), and the
NEXGO N92's APK beside them (below). The AAB is uploaded to Google Play's
internal track.

## The NEXGO N92's built-in printer

`apps/native-app/modules/finito-nexgo-printer` prints on the N92's own
printer through the NEXGO SmartPOS SDK, which is proprietary and not in the
repository. Only a build asked for it carries the SDK: Gradle's
`finitoNexgoSdk` property (`-PfinitoNexgoSdk=true`) compiles the module's
`src/nexgo`; without it, the module's `src/stub` answers `isAvailable()` with
`false` and downloads nothing. Both have the same module name and functions,
and a Gradle property is no input of the fingerprint, so the two builds share
one runtime version and take the same over-the-air updates (`ota/0002`).

With the property, the module's `android/build.gradle` downloads Comgate's SDK
zip when Gradle configures it, checks the zip's sha256 and that of the AAR
inside, and unpacks the AAR's jars and native libraries into
`~/.gradle/caches/finito-nexgo-sdk/<zip sha256>/unpacked/` (`$GRADLE_USER_HOME`),
so a machine downloads it once. A failed download or a hash that does not match
fails that build. The native libraries (EMV kernels, about 5.5 MB per ABI) ship
too: the SDK's `DeviceEngineImpl` loads `libnexgo_sdkemvjni.so` and
`libnexgo_cardsjni.so` before anything prints, and those link nearly every
other library in the AAR. The printer itself is reached through
`libxgd_ddi_jni.so`, a system library of the terminal's firmware. A new SDK
version changes the three constants at the top of that `build.gradle`: the
zip's URL, its sha256 and the AAR's.

The release job builds the N92's APK last, after Google Play's upload: the
same Gradle run again with the property (only the module, R8 and packaging are
redone), bundletool's `arm64-v8a` APK from that AAB, signed with the release
key, as `finito-nexgo-n92.apk`. The job caches the SDK keyed on that
`build.gradle`. The GitHub release takes the APK in a step of its own, so a
failed N92 build fails the job but still leaves the release the landing links,
without that APK; the landing never links it. Google Play's AAB and the other
APKs carry no SDK, so Finito from Google Play prints on an N92 only over
Bluetooth.

The N92 takes Finito from the Switchio Store, where Comgate tests and signs
the build; `finito-nexgo-n92.apk` from the GitHub release is uploaded there by
hand. A development N92 in debug mode installs it over USB. A local build for
it is `./gradlew assembleRelease -PfinitoNexgoSdk=true` in
`apps/native-app/android` after `expo prebuild`.
