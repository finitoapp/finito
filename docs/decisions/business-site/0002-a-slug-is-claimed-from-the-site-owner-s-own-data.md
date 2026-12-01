# 0002 A slug is claimed from the site owner's own data, first come, first served

Status: superseded by business-site/0008
Date: 2026-11-29

## Context

The merchant picks the slug of `sites.finito.fit/<slug>`
(business-site/0006). The site has to know who may claim a slug, yet Finito
has no user accounts, passwords or request signatures to prove it with. Only
the holder of a site owner's write key can write to that owner on the relay
(business-site/0001). The site runs as serverless functions, so two
instances may be asked for one slug at once.

## Decision

The slug is read from the owner's own data, never from the request.

- **Registration.** `POST /api/sites` on `sites.finito.fit` carries only the
  readonly half, `{ ownerId, encryptionKey }` (`SiteOwnerSchema`). The site
  reads the owner with `readBusinessSite` from its own relay
  (`BUSINESS_SITE_EVOLU_RELAY`, never one the request names) and claims the
  slug the row holds. Every outcome is a 200 answer: `registered` with the
  page's URL (`siteUrl`), `notSynced` while the relay holds no row of the
  owner, `taken`, `reserved` or `invalid`. A relay that cannot be read, or a registry that
  cannot be written, answers 503.
- **The slug.** A DNS label of 3–63 lowercase letters, digits and inner
  hyphens, with no hyphens in the third and fourth place (an `xn--` label,
  which a browser shows as other letters), and none of the reserved
  names (`app`, `www`, `api`, `sites`, ... in `reservedSiteSlugs`): the
  format and the list keep a slug fit to become `<slug>.finito.fit`.
  `SiteSlugSchema`, the column's schema, checks the format only; the
  reserved list is asked where a slug is claimed or served
  (`validateSiteSlug`), so registration answers `reserved` for a reserved
  slug, and a list that grows still reads the rows written before it.
- **The registry.** Upstash Redis holds `site:<slug>` → the readonly owner
  and `owner:<ownerId>` → `{ slug, updatedAt }`. `SET NX` claims a free slug
  atomically: first come, first served. Registering one's own slug again
  changes nothing. An owner has one site: a new slug releases the old one,
  if that still points at the owner, and a taken new slug keeps the old one.
  Both addresses are revalidated.
- **Claims are ordered per owner.** `readBusinessSite` returns the row's
  `updatedAt`, the time of its latest change, and the pointer keeps the one
  its slug was claimed from. A claim read from an older row answers
  `registered` with the slug already held and changes nothing, so a
  registration that read the relay before a slug change and lands after it
  cannot move the owner back; Finito sees a slug other than the one it
  saved and asks again. One claim of an owner runs at a time, under
  `SET lock:<ownerId> NX PX 30000` (a claim waits up to 5 s for another),
  so two claims never interleave their reads and writes and leave a slug
  orphaned.
- **Availability.** `GET /api/sites/<slug>` answers `available`, `taken`,
  `reserved` or `invalid` as the merchant types; the owner's own slug answers
  `taken`, which Finito shows as the merchant's own.
- **Finito.** Saving only writes the row. Registration is a TanStack query
  keyed on the row's slug and `updatedAt` (`useSiteRegistration`), which
  `AppEvoluConsumers` runs in the background for the active account, so
  every save registers, one made offline, synced from another device or
  left behind by a merchant who closed the screen included; the website
  screen reads the same query, and registers when it opens with no answer
  cached. It asks again after 1, 2, 4 and 8 s while the answer is
  `notSynced` or names the slug the row held before, then shows the site as
  waiting for sync; that answer, or a failed request, asks again each minute
  while the account is active.

## Alternatives considered

- **The slug in the request, with a signature**: a signing scheme of its
  own, while the owner's data on the relay is already writable only with its
  key.
- **A registry owner in Evolu**: a CRDT has no atomic "create if absent", so
  two instances could both promise one slug, and every cold lookup would sync
  the whole registry's history.
- **Vercel Edge Config**: writes go through Vercel's API, propagate slowly,
  are capped in size and have no `NX`.
- **Vercel Blob**: no atomic claim, and CDN-cached reads go stale after a
  delete.

## Consequences

- Anyone may send a readonly owner, but it registers only the slug its
  writer chose.
- The registry is only an index: each site's data still names its slug, so a
  lost registry fills again as Finito registers.
- After a slug change the old address keeps serving until the new one is
  registered (business-site/0003), so a taken slug or an offline device
  does not take a site down.
- An account with a site registers once per app start, and every save
  registers again: a few requests a day per merchant, each reading the
  owner from the relay.
- First come, first served leaves a name with whoever claims it first; the
  reserved list is the only protection built in.

## Enforced by

- `packages/core/src/modules/business-site/business-site-types.test.ts > site slug > accepts %s`
- `packages/core/src/modules/business-site/business-site-types.test.ts > site slug > refuses the reserved %s`
- `packages/core/src/modules/business-site/business-site-types.test.ts > site slug > refuses a slug with %s`
- `apps/business-site/src/server/site-registry.test.ts > createStoreSiteRegistry > claims a free slug for its owner`
- `apps/business-site/src/server/site-registry.test.ts > createStoreSiteRegistry > first come, first served: a slug another owner holds is taken`
- `apps/business-site/src/server/site-registry.test.ts > createStoreSiteRegistry > registering the same slug again is idempotent`
- `apps/business-site/src/server/site-registry.test.ts > createStoreSiteRegistry > a slug change claims the new slug and releases the old one`
- `apps/business-site/src/server/site-registry.test.ts > createStoreSiteRegistry > one site per owner: a taken new slug keeps the old one`
- `apps/business-site/src/server/site-registry.test.ts > createStoreSiteRegistry > a slug change never releases an old slug someone else holds now`
- `apps/business-site/src/server/site-registry.test.ts > createStoreSiteRegistry > a claim read from an older row than the registered one answers the newer slug and changes nothing`
- `apps/business-site/src/server/site-registry.test.ts > createStoreSiteRegistry > claims of one owner started together run one at a time and leave one slug`
- `apps/business-site/src/server/site-registry.test.ts > createStoreSiteRegistry > a claim waits while another claim of the owner holds its lock`
- `apps/business-site/src/server/site-registry.test.ts > createUpstashStore > claims with SET NX over the REST API`
- `apps/business-site/src/server/site-registry.test.ts > createUpstashStore > locks with SET NX PX`
- `apps/business-site/src/server/site-api.test.ts > registerSite > registers the slug read from the owner's data and revalidates its page`
- `apps/business-site/src/server/site-api.test.ts > registerSite > answers taken for a slug another owner holds`
- `apps/business-site/src/server/site-api.test.ts > registerSite > answers notSynced while the relay holds no row of the owner`
- `apps/business-site/src/server/site-api.test.ts > registerSite > answers reserved for a reserved slug in the owner's data`
- `apps/business-site/src/server/site-api.test.ts > registerSite > answers the registered slug to a registration read from an older row`
- `packages/core/src/runtime/business-site-reader.test.ts > readBusinessSite > dates the row by its latest change, so a later save reads later`
- `apps/business-site/src/server/site-api.test.ts > answerSlugAvailability > answers available, taken, reserved or invalid`
- `apps/native-app/src/hooks/use-site-registration.test.ts > registering a saved site > asks again while the relay has not got the save`
- `apps/native-app/src/hooks/use-site-registration.test.ts > registering a saved site > takes an answer about the previous slug for a save not synced yet`

That `AppEvoluConsumers` runs the registration for the active account is
wiring no unit test renders: `app-background-jobs.test.ts` mocks it out, and
the screen has no Maestro flow yet.
