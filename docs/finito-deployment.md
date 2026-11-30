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
`https://app.finito.fit`, resp. `https://edge.app.finito.fit`. The prerender
writes the site's `sitemap.xml` and `robots.txt`; `apps/landing/vercel.json`
forwards `/.well-known/lnurlp/donate` to the matching app, which answers
`donate@finito.fit`.

## The business site

`apps/business-site` serves every business site and its API on one host,
`sites.finito.fit`: a site at `https://sites.finito.fit/<slug>`, the API at
`/api/*` (`docs/decisions/business-site/`; business-site/0006 says why not
`<slug>.finito.fit` yet).

**State on 2026-11-29.** The project runs in production, deployed once from a
local checkout before the app was on `main`. `sites.finito.fit` is verified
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

Left over from that first test, to clean up:

- The Upstash variables (`KV_*`, `REDIS_URL`) are scoped to Production *and*
  Preview. Narrow them to Production before connecting Git (see "Registry and
  environment").
- `BUSINESS_SITE_CORS_ORIGINS` adds `http://localhost:8081`, for Finito run
  from Expo's dev server. Delete the variable to fall back to the default.
- `BUSINESS_SITE_REGISTRY_JSON` holds the throwaway demo site. Upstash wins
  over it, so it does nothing; delete it.
- `sites.finito.fit/demo` is registered in Upstash for a throwaway owner
  (`_OglW2srecmvfGkFJe2G8Q`) whose key nobody kept, so nobody can edit it.
  Take it down as under "By hand" when it is no longer wanted.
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
  registry.

### Domains

`sites.finito.fit` is the one domain in use: every site is a path on it
(business-site/0006). `*.finito.fit` is attached too, for the day slugs get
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

After a deployment, `https://sites.finito.fit/api/sites/bistro` answers
`{"status":"available"}`, `https://sites.finito.fit/` redirects to
`https://finito.fit`, `https://sites.finito.fit/s/bistro` answers 404, and a
registered site renders at `https://sites.finito.fit/<slug>`.

### Registry and environment

The site registry is Upstash Redis from the Vercel Marketplace (Storage →
Upstash for Redis), in Frankfurt (`eu-central-1`), connected to the
project's Production environment only. When connecting it, untick Preview
and Development, and check afterwards (Settings → Environment Variables)
that `KV_REST_API_URL` and `KV_REST_API_TOKEN` are scoped to Production
alone: a pull request's preview runs any branch's code, and with these it
could write the production registry. A preview without them runs on
`BUSINESS_SITE_REGISTRY_JSON`; give Preview a second database if previews
are to register.

| Variable | Value |
| --- | --- |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | set by the Upstash integration, Production only |
| `BUSINESS_SITE_REGISTRY_JSON` | unset once Upstash is connected (see below) |
| `BUSINESS_SITE_EVOLU_RELAY` | unset (`wss://evolu.linky.fit/`, `businessSiteRelayUrl`) |
| `BUSINESS_SITE_CORS_ORIGINS` | unset (default `https://app.finito.fit,https://edge.app.finito.fit`) |
| `PRODUCT_LIBRARY_BASE_URL` | unset (default `https://products.finito.fit`, the menu's pictures, offer/0005) |

`src/server/site-env.ts` reads them per request. An invalid value fails
every request with "Invalid business site environment." and logs nothing
else, since the registry map holds encryption keys. With both the KV
variables and the JSON map set, Upstash wins. Finito's Android app needs no
CORS; the edge PWA calls the production API too, hence its origin above.

### Firewall

A Vercel Firewall rule rate-limits `/api/sites` (path starts with
`/api/sites`, per IP, answering 429): it stops one client from claiming
slugs in bulk or using the site to sync arbitrary owners. A save makes up to
five `POST`s (business-site/0002), an app start one, a registration that
has not settled one a minute, and the slug field one `GET` per debounced
change, so start around 30 requests a minute per IP.

### By hand

Vercel → Storage → the database → "Open in Upstash" (or
`vercel integration open`) leads to Upstash's Data Browser and its CLI tab.
From a terminal, the REST API takes one command per request as a JSON array:

```sh
cd apps/business-site && vercel env pull .env.local --environment=production
set -a && . ./.env.local && set +a
curl -s "$KV_REST_API_URL" -H "Authorization: Bearer $KV_REST_API_TOKEN" -d '["GET","site:bistro"]'
curl -s "$KV_REST_API_URL" -H "Authorization: Bearer $KV_REST_API_TOKEN" -d '["SCAN","0","MATCH","site:*","COUNT","100"]'
```

A site has two keys: `site:<slug>` → `{"ownerId":"…","encryptionKey":"<base64url>"}`
and `owner:<ownerId>` → `{"slug":"<slug>","updatedAt":"<ISO time>"}`. A test
entry sets both: the page serves a slug only while the owner's pointer names
it back. `lock:<ownerId>` lives for the length of a claim (30 s at most). A
change shows on the page after its next rebuild, within a minute of a visit.

A takedown (business-site/0005) blocks the owner and frees the slug; deleting
`site:<slug>` alone does not stick, since the owner's next registration
claims it again:

```sh
curl -s "$KV_REST_API_URL" -H "Authorization: Bearer $KV_REST_API_TOKEN" -d '["GET","site:bistro"]'   # its ownerId
curl -s "$KV_REST_API_URL" -H "Authorization: Bearer $KV_REST_API_TOKEN" -d '["SET","blocked:<ownerId>","1"]'
curl -s "$KV_REST_API_URL" -H "Authorization: Bearer $KV_REST_API_TOKEN" -d '["DEL","site:bistro"]'
```

The page answers 404 after its next rebuild. `DEL blocked:<ownerId>` lifts
the block.

### First test without Upstash

Before Upstash exists, `BUSINESS_SITE_REGISTRY_JSON` holds a fixed registry,
`{ "<slug>": { "ownerId": "…", "encryptionKey": "<base64url>" } }`: the
readonly half of a test account's site owner
(`createSharedReadonlyOwner(deriveBusinessSiteOwner(appOwner))`, written
with `SiteOwnerSchema`). It is read-only: pages and `GET /api/sites/<slug>`
read it, and `POST /api/sites` answers 503 (`registryReadOnly`), which Finito
shows as the site out of reach. A change takes effect on the next deployment.
Replace it with Upstash before anyone else claims a slug.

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
`finito-release-signed-<abi>.apk` (`armeabi-v7a`, `x86_64`, `x86`). The AAB is
uploaded to Google Play's internal track.
