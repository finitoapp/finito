# 0008 An admin creates a site, and Finito pairs with it over the site's own API

Status: accepted
Date: 2026-11-30

## Context

Until now any Finito claimed a slug from its site owner's own data
(business-site/0002), the site registry held each site owner's readonly
half, which reads the owner's whole history, and a takedown had to block
the owner so the next registration would not claim the slug again
(business-site/0005). Sites are now made by the project's admin, an account
may connect to several (business-site/0011), and Finito pushes their
content (business-site/0009). Finito has no user accounts or passwords, so
each site needs a credential of its own that Finito can hold, and that only
the admin can hand out.

## Decision

Two APIs, which share no route, handler or credential.

- **The admin API** (`/api/admin/*`, `apps/business-site/src/server/admin-api.ts`)
  only creates sites: `POST /api/admin/sites { slug, template }` with
  `Authorization: Bearer <BUSINESS_SITE_ADMIN_TOKEN>`. The token is an env
  value of at least 32 characters, compared in constant time over the
  SHA-256 of both; while it is unset the admin API refuses everyone. A site
  is claimed with `SET NX` on `bs:site:<slug>`, so a slug is created once:
  the answer is `created` with the site's URL and its pairing link, `taken`,
  `reserved`, or `invalid` (a malformed body or an unknown template). It is
  called with curl (`docs/finito-deployment.md`), so it answers no CORS
  preflight. The site API never accepts the admin token.
- **The slug** keeps the format and the reserved list business-site/0002
  gave it: a DNS label of 3–63 lowercase letters, digits and inner hyphens,
  no hyphens in the third and fourth place, and none of `reservedSiteSlugs`
  (`validateSiteSlug`). The admin sets it once; it never changes in this
  version, so a site's API address stays stable.
- **The site API** lives at the site's URL plus `/api`
  (business-site/0011): `POST <url>/api/pair`, `GET <url>/api` and
  `PUT <url>/api/content`. It answers CORS for `BUSINESS_SITE_CORS_ORIGINS`,
  Finito's PWA. Every endpoint takes the slug from its path and accepts only
  that slug's credential.
- **The pairing link.** Creating a site mints a pairing code (32 random
  bytes, base64url), stores its SHA-256 at `bs:pairing:<slug>` for seven
  days and answers `https://sites.finito.fit/<slug>#pair=<code>`. The code
  sits in the fragment, so it never reaches a server log. Finito
  (`parsePairingLink`) takes only a link on the origin of
  `EXPO_PUBLIC_FINITO_SITES_URL`, so it never pairs anywhere else, and the
  link without its fragment is the site's URL. Its publish job pushes only
  to such a URL (business-site/0009).
- **Pairing** (`POST <url>/api/pair { code }`) compares the code's hash in
  constant time, mints a site token (32 random bytes), stores its SHA-256 in
  the site's record, deletes the code and answers the token, the URL and
  the template's manifest. A wrong, used or expired code, a slug no site
  holds and a site taken down all answer `invalid`. The code is compared
  before the site's lock is taken, so requests with a wrong one hold up no
  push, and again under it, so it works once.
- **One token per site.** Pairing again overwrites the hash, which revokes
  the previous token: that is how a site moves to another account or
  recovers from a lost or leaked token. A bad or revoked token answers 401.
- **Finito keeps the token** in the site's `businessSiteConnection` row
  under the app owner: encrypted end to end, synced to the account's
  devices and restored from the recovery phrase.
  `business-site-actions.ts` is the table's one writer, every write there
  names the app owner, and the token is never logged.
- **By hand**, in Upstash, as `docs/finito-deployment.md` describes: a
  takedown is `SET bs:blocked:<slug> 1` (the site API answers `blocked` and
  takes no push or pairing, the pages answer 404 within a minute), a new
  pairing link is a new code's hash at `bs:pairing:<slug>`, and deleting a
  site deletes its five `bs:*:<slug>` keys.

This replaces business-site/0002 and business-site/0005.

## Alternatives considered

- **Claiming a slug from the merchant's own data** (business-site/0002):
  anyone could claim names in bulk, and the server held a key that read the
  site owner's whole history.
- **Signed requests** with a key the account derives: a signing scheme of
  our own, while one random token per site, revocable by pairing again,
  does the same.
- **Admin endpoints for takedowns, new links and deletion**, or an admin
  UI: rare operations, one Redis command each.
- **The code in a query parameter**: it would land in the logs of the site
  and of Vercel.

## Consequences

- No merchant gets a site without the admin; a lost token or a move to
  another account takes a new pairing link, made by hand.
- Stealing a token takes the account's Evolu data, which is the whole
  account anyway.
- Rotating the admin token means changing the env.
- A takedown is a key of its own, so lifting it (`DEL bs:blocked:<slug>`)
  leaves the site and its token as they were.

## Enforced by

- `apps/business-site/src/server/admin-api.test.ts > createSite > refuses a missing or wrong admin token, and every token while none is set`
- `apps/business-site/src/server/admin-api.test.ts > createSite > claims the slug and answers the site's URL and its first pairing link`
- `apps/business-site/src/server/admin-api.test.ts > createSite > answers taken for a slug a site holds, changing nothing`
- `apps/business-site/src/server/admin-api.test.ts > createSite > answers reserved or invalid for a slug no site may take, a malformed body or an unknown template`
- `apps/business-site/src/server/site-store.test.ts > createUpstashStore > claims with SET NX over the REST API`
- `apps/business-site/src/server/site-store.test.ts > createUpstashStore > locks with SET NX PX and expires a pairing code with SET PX`
- `packages/core/src/modules/business-site/business-site-types.test.ts > site slug > accepts %s`
- `packages/core/src/modules/business-site/business-site-types.test.ts > site slug > refuses the reserved %s`
- `packages/core/src/modules/business-site/business-site-types.test.ts > site slug > refuses a slug with %s`
- `packages/core/src/integrations/business-site/site-template-contract.test.ts > pairing link > gives the site's URL, its slug and the code`
- `packages/core/src/integrations/business-site/site-template-contract.test.ts > pairing link > refuses %s`
- `apps/business-site/src/server/site-api.test.ts > pairSite > trades the pairing code once for a token and the template's manifest`
- `apps/business-site/src/server/site-api.test.ts > pairSite > answers invalid for a wrong or expired code, another site's code, or a malformed request`
- `apps/business-site/src/server/site-api.test.ts > pairSite > answers a wrong code without taking the site's lock, so it holds up no push`
- `apps/business-site/src/server/site-api.test.ts > pairSite > pairing again with a new code revokes the previous token`
- `apps/business-site/src/server/site-api.test.ts > pairSite > a site taken down cannot pair`
- `apps/business-site/src/server/site-api.test.ts > answerSiteState > a token works for its own site only, and the admin token for none`
- `apps/business-site/src/server/site-api.test.ts > publishContent > takes no push for a site taken down`
- `apps/business-site/src/server/site-api.test.ts > the site API > allows the configured origins only, for every method it takes`
- `apps/business-site/src/app/s/[slug]/[[...page]]/page.test.tsx > business site page > answers 404 for a slug no site holds, a site taken down, no push or an unpublished one`
- `packages/core/src/modules/business-site/business-site-actions.test.ts > connectBusinessSite > pairs and stores an unpublished connection with no values, under the app owner`
- `packages/core/src/modules/business-site/business-site-actions.test.ts > connectBusinessSite > refuses a link that is not a pairing link of the sites host`
- `packages/core/src/modules/business-site/business-site-actions.test.ts > connectBusinessSite > stores nothing when the site refuses the code`
- `packages/core/src/modules/business-site/business-site-isolation.test.ts > the site connection table is isolated > only business-site-actions.ts writes it`
- `packages/core/src/modules/business-site/business-site-isolation.test.ts > the site connection table is isolated > every write names the app owner`

That the code never reaches a log is the fragment's nature, which no test
reads, and so is that the token is never logged.
