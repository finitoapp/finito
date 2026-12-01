# 0009 Finito pushes each site's content from a background job, and the site keeps the latest version

Status: accepted
Date: 2026-11-30

## Context

The site read its content from the relay through the site owner's readonly
half (business-site/0001) and rebuilt from it at most once a minute
(business-site/0003). Every rebuild read the relay, so a relay that was
down blanked every site visited first after a redeploy, and the server
held keys that read each owner's whole history. A site now holds a token
Finito got by pairing (business-site/0008), and its form, its chosen offer
and the opening hours change on any of the account's devices, offline
included. business-site/0007 decided when Finito keeps a site up to date:
only Finito, while the account's website switch is on, never for a demo
account.

## Decision

Finito composes each connected site's content and pushes it to the site
API; the site keeps the latest version in Upstash Redis and renders from
there.

- **The content** (`SiteContent`, `composeSiteContent`): a value for each
  field of the template's manifest (business-site/0010), the chosen offer
  and the account's opening hours composed in, and the Published switch.
  Its `versions` hold the latest `updatedAt ?? createdAt` of each part it
  is composed from, deleted rows included: `connection`, the connection
  row's; `offers`, over the three offer tables under the offer owner
  (`offerOwnerVersionQuery`); `openingHours`, over the three opening hours
  tables (`openingHoursOwnerVersionQuery`); the last two null while the
  owner has no row. `version` is the latest of the three, which the site
  answers as `contentVersion` for Finito's status. Two devices with the
  same synced state compose the same content and versions; a lagging one
  composes an older one in some part.
- **The publish job** (`business-site-publish-job.ts`, the group
  `businessSiteBackgroundJobs(sitesUrl)`) composes again whenever a
  connection, an offer or the opening hours change, and pushes a site whose
  content differs from what this device last settled with it. That is held
  in memory, so every start pushes once. `saved` and `stale` settle it; a
  manifest revision other than the stored one refetches and stores the
  template's manifest. A 401, 413, 422 or `blocked` waits for new content or
  a new token; a 422 also reads the site and stores its manifest when the
  revision differs, since a template change can refuse values the stored
  manifest took, and the new manifest, a change to the connection,
  composes them as null. Anything else retries with backoff (2 s doubling
  to 15 min), and at once when the device comes back online.
- **The job pushes only to sites under the app's sites host.** Finito
  builds the job with `EXPO_PUBLIC_FINITO_SITES_URL` and skips, logging at
  debug level, a connection whose URL is not exactly `<sitesUrl>/<slug>`
  (`isSiteUrlUnder`, the rules `parsePairingLink` reads a link by), such as
  one synced from a dev or e2e build of the same account, so its token and
  content go nowhere else. The Website tab shows such a site as
  unreachable and does not ask it either.
- **Never a push while the manifest has fields this build skips.** A
  manifest with a field of a type this Finito does not know
  (business-site/0010) composes nothing (`loadSiteContent` answers
  `BusinessSiteManifestOutdated`, the job logs it at debug level and waits
  for the manifest or the content to change): the push would leave that
  field out, the site would store it as null, and an older and a newer
  device would blank each other's value. The form asks to update Finito.
- **The site** (`PUT <url>/api/content`, under `bs:lock:<slug>`) refuses a
  push older than the stored one in any part (`isStaleSiteContent`:
  `stale`), null counting as older than any time, and takes one equal or
  newer in every part; canonical `DateIso` strings compare as the times
  they name. So a device that has synced the connection but not yet the
  offer or opening hours owner, and so composes the menu or the hours as
  null, cannot blank them, even when its latest version equals the stored
  one. A site with no content takes any push.
  A push above 256 KB (`maxSiteContentBytes`) answers 413, which caps each
  site's share of the one database. An accepted push is stored at
  `bs:content:<slug>` and revalidates every page of the site's template.
- **Rendering stays ISR** (`revalidate = 60`, `dynamicParams`,
  `generateStaticParams` returning `[]`), now over Redis: a page reads the
  site, its takedown key and its content together, answers 404 for a slug no
  site holds, a site taken down, no push or an unpublished one, and throws
  when the store fails, so Next keeps serving the last good page.
  Time-dependent content (a live offer, today's hours) is at most a minute
  old, as the site evaluates it at render time.
- **New connections start unpublished.** Pairing stores a connection with
  `published` null, pushed as unpublished; its form's Published switch
  starts on (`publishedSwitchValue`), so its first save publishes. Pairing
  a connected site again keeps its values and its switch.
- **When the job runs** (restating business-site/0007): Finito alone offers
  business sites, behind the `settings` permission, once the account
  switches them on under Settings → About → For developers → Experimental
  features (`websiteEnabled`, settings/0009); they are set up from the
  Website tab (navigation/0007). Finito mounts the job only while that
  switch is on (`BusinessSiteBackgroundJobs`), so switched off, a site
  stays online as it was last pushed. A demo account runs no job, and its
  switch reads as off, so it has no Website tab. An e2e build
  (`EXPO_PUBLIC_PAYKY_E2E`) points `EXPO_PUBLIC_FINITO_SITES_URL` at the
  mock server, and since Finito pairs and pushes only under that URL, its
  job pushes nowhere else. Payky's web app mounts no such job and has no such screen;
  the ui-parity map lists the screens as Finito's only.

This replaces business-site/0001, business-site/0003 and
business-site/0007.

## Alternatives considered

- **Reading the relay through a readonly owner** (business-site/0001): a
  relay outage or a redeploy blanked sites, and the server held keys to
  the owners' whole history.
- **Pushing only on save, from the screen**: a save made offline, on
  another device, or a change to the hours or an offer would never reach
  the site.
- **A version counter kept by the server**: two devices would race to
  bump it; Evolu's timestamps already order the account's changes.
- **Refusing an equal version**: two devices with the same state would
  refuse each other's push and retry for nothing.
- **Ordering by the latest version alone**: the connection row syncs under
  the app owner, apart from the offer and opening hours owners, so a device
  could compose the menu or the hours as null at a version equal to the
  stored one, and the site would take it.
- **Pushing what this build knows of an outdated manifest**: the fields it
  skips would go as null and wipe what a newer device pushed.

## Consequences

- A redeploy or a relay outage no longer matters to a site: Redis holds
  its latest content.
- The version is Evolu's timestamp, so a device whose clock runs far ahead
  can win a push it should lose until the others catch up; acceptable for
  this data.
- Every app start pushes each site once, and a change pushes again; an
  extra push is harmless.
- A device that lags in one part gets `stale` until it syncs that part,
  which composes and pushes again.
- A site whose template gains a field of a new type keeps its last content
  until a Finito that knows the type pushes; older devices push nothing.
- Disconnecting a site leaves it showing what it last received; switching
  Published off and saving first takes it down.
- Older Finitos keep writing `businessSite` rows under the old site owner,
  which no new Finito syncs and nothing reads. The table left the schema:
  Evolu quarantines a synced change to a table it does not know, stored but
  never applied.

## Enforced by

- `packages/core/src/modules/business-site/business-site-utils.test.ts > composeSiteContent > is versioned by the latest of the connection, the offers and the hours`
- `packages/core/src/modules/business-site/business-site-utils.test.ts > composeSiteContent > is the same for the same state`
- `packages/core/src/modules/business-site/business-site-actions.test.ts > loadSiteContent > composes the chosen offer and the account's hours, versioned by their latest change`
- `packages/core/src/modules/offer/offer-actions.test.ts > offerOwnerVersionQuery > is the owner's latest change over the three tables, a deletion included`
- `packages/core/src/modules/opening-hours/opening-hours-actions.test.ts > openingHoursOwnerVersionQuery > is the owner's latest change over the three tables, a deletion included`
- `packages/core/src/background-jobs/jobs/business-site-publish-job.test.ts > getBusinessSitePublishDelayMs > doubles from two seconds up to 15 minutes`
- `packages/core/src/background-jobs/jobs/business-site-publish-job.test.ts > business site publish job > pushes each site once per start, with its token`
- `packages/core/src/background-jobs/jobs/business-site-publish-job.test.ts > business site publish job > pushes again when a chosen offer changes`
- `packages/core/src/background-jobs/jobs/business-site-publish-job.test.ts > business site publish job > backs off and retries a failing site until it saves the push`
- `packages/core/src/background-jobs/jobs/business-site-publish-job.test.ts > business site publish job > retries at once when the device comes back online`
- `packages/core/src/background-jobs/jobs/business-site-publish-job.test.ts > business site publish job > stops on %s until the content changes`
- `packages/core/src/background-jobs/jobs/business-site-publish-job.test.ts > business site publish job > pushes again with the token of a new pairing`
- `packages/core/src/background-jobs/jobs/business-site-publish-job.test.ts > business site publish job > stores the template's new manifest when the site names another revision`
- `packages/core/src/background-jobs/jobs/business-site-publish-job.test.ts > business site publish job > stores the template's new manifest after a push it refuses, and pushes against it`
- `packages/core/src/background-jobs/jobs/business-site-publish-job.test.ts > business site publish job > pushes nothing while the stored manifest has a field this version skips`
- `packages/core/src/background-jobs/jobs/business-site-publish-job.test.ts > business site publish job > pushes only to sites under its sites host`
- `packages/core/src/background-jobs/jobs/business-site-publish-job.test.ts > business site publish job > forgets a disconnected site, its pending retry included`
- `packages/core/src/integrations/business-site/site-template-contract.test.ts > pairing link > a site's URL is under the sites host only exactly as pairing stores it`
- `apps/business-site/src/server/site-api.test.ts > publishContent > stores a push the manifest takes and revalidates every page of the template`
- `apps/business-site/src/server/site-api.test.ts > publishContent > refuses a version older than the stored one, and takes an equal or a newer one`
- `apps/business-site/src/server/site-api.test.ts > publishContent > refuses a push older than the stored one in any part, even at the same latest version`
- `apps/business-site/src/server/site-api.test.ts > publishContent > pushes started together are stored one at a time, the newest kept`
- `apps/business-site/src/server/site-api.test.ts > publishContent > answers 413 above the size limit and 422 for a push the manifest refuses`
- `apps/business-site/src/server/site-api.test.ts > answerSiteState > answers the site's status, manifest and the version it holds`
- `apps/business-site/src/app/s/[slug]/[[...page]]/page.test.tsx > business site page > renders the template's home and menu pages from the last push`
- `apps/business-site/src/app/s/[slug]/[[...page]]/page.test.tsx > business site page > answers 404 for a slug no site holds, a site taken down, no push or an unpublished one`
- `apps/business-site/src/app/s/[slug]/[[...page]]/page.test.tsx > business site page > throws when the store fails, so ISR keeps serving the last good page`
- `packages/core/src/modules/business-site/business-site-actions.test.ts > connectBusinessSite > pairs and stores an unpublished connection with no values, under the app owner`
- `packages/core/src/modules/business-site/business-site-actions.test.ts > connectBusinessSite > pairing a connected site again replaces its token and manifest and keeps its values and Published`
- `apps/native-app/src/features/website/site-form.test.ts > the site's form > starts Published on until the form is first saved, then as saved`
- `apps/native-app/src/features/website/site-form.test.ts > a connected site's status > is live once the site holds this device's version or a newer one`
- `apps/native-app/src/components/app/app-background-jobs.test.ts > app background jobs and the service proxy consent > the business sites' publish job runs only while the account's website switch is on (business-site/0007)`
- `apps/native-app/src/components/app/app-background-jobs.test.ts > app background jobs and the service proxy consent > a demo account runs no publish job, even with the website switched on`
- `packages/core/src/background-jobs/background-jobs.test.ts > background job groups > keeps the business site job apart, for Finito to mount behind its website switch`
- `apps/native-app/src/core/menu-routes.test.ts > the website's tab (navigation/0007) > makes /website the root of its tab, with its details beside it`

The one-minute window is the page's `revalidate` export, which Next reads
and no test does. That Payky has no website screen or job is structural: no
web route or feature imports the business site module. No test reads that
a demo account's About hides the Experimental features row.
