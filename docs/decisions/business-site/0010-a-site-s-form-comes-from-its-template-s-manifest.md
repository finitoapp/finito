# 0010 A site's form comes from its template's manifest

Status: accepted
Date: 2026-11-30

## Context

A business site had one fixed layout and one fixed set of columns
(business-site/0001). Sites now render through templates that are code in
`apps/business-site` (`basic` first), and a template is to ask for what it
shows without a Finito release for each one. Finito, the PWA and the
Android app alike, may be older than the template it edits, and values
sync between the account's devices, which may run different versions.

## Decision

Each template has a manifest (`SiteTemplateManifest`, in core's
`site-template-contract.ts`, so the site's handlers and Finito validate
with the same schemas). Pairing answers it, `GET <url>/api` serves it, and
Finito stores it in the connection row and builds the site's form from it.

- **Fields** have a key (`/^[a-z][a-zA-Z0-9]{0,39}$/`, unique, at most 50
  per manifest), a label in English and optionally Czech, Slovak and
  Vietnamese, and a type: `text` (at most 255 characters) and `longText`
  (at most 2000), each with an optional lower `maxLength`; `url`, `email`
  and `phone`; `boolean` with an optional default; `select` with its
  options; `offer`; `openingHours`. Labels come from the manifest in the
  app's language, else English; they are not translation keys.
- **Forward compatible.** Finito parses each field on its own: a field of a
  type it does not know is kept in the stored manifest but skipped in the
  form, with a note asking to update Finito. Such a Finito pushes nothing
  to that site until updated (business-site/0009), since its push would
  blank the field it skips. A field of a known type that does not parse
  fails the whole manifest. A template's own manifest cannot name a type
  nobody knows.
- **`required` is the form's rule only.** The site takes null, or nothing,
  for any field, and drops a key its manifest lacks; otherwise a template
  that gains a required field would refuse every push from a Finito that
  has not fetched the new manifest yet. A template renders a missing value
  as absent. The same manifest builds the site's validation
  (`siteContentSchema`) and the form's.
- **The values** live in the connection row's `valuesJson`, one JSON column
  written whole, last writer wins, so the synced values are always ones a
  form validated together (the reasoning of opening-hours/0001). An `offer`
  field's value is the chosen `OfferId`.
- **`offer`** is a select of the account's offers plus "none". The push
  carries the chosen offer whole (`PublicOffer`: its name, status,
  validity, sections and lines in order, no ids), and the site decides at
  render time what is live (offer/0007).
- **`openingHours`** has no input: the form links to the opening hours
  settings, and the push carries the account's rules
  (`PublicOpeningHours`: the week, the holiday country, the seasons and
  the exceptions), which the site resolves day by day at render time, so
  nothing is pushed when the day changes.
- **The composer nulls what the template would refuse.** A stored value of
  the wrong type, a select option the template no longer has, or an offer
  that is gone goes as null, since the site would refuse the whole push for
  one bad value.

## Alternatives considered

- **Fixed columns per template in Finito's schema**: every new template or
  field would need a Finito release and a schema change.
- **Refusing a manifest with an unknown field type**: an older Finito could
  then edit nothing on a site whose template gained one field.
- **`required` checked by the site**: a template change would block pushes
  from every Finito not yet updated.
- **One column per value**: two devices editing at once could leave a mix
  no form ever validated.
- **Pushing computed days instead of the hours' rules**: the site would go
  stale each midnight until a device pushed again.

## Consequences

- A template change is a site deployment: a new manifest revision reaches
  Finito with the next push's answer (business-site/0009).
- An older Finito keeps the values of fields it skips, but cannot edit
  them, nor push the site, until updated.
- A template may only add a field type in step with Finito learning it.

## Enforced by

- `packages/core/src/integrations/business-site/site-template-contract.test.ts > template manifest > skips a field of an unknown type, and keeps it through storage`
- `packages/core/src/integrations/business-site/site-template-contract.test.ts > template manifest > refuses %s`
- `packages/core/src/integrations/business-site/site-template-contract.test.ts > template manifest > labels fall back to English`
- `packages/core/src/integrations/business-site/site-template-contract.test.ts > a template's own manifest cannot misspell a type, which a parse would skip`
- `packages/core/src/integrations/business-site/site-template-contract.test.ts > site content values > take null or nothing for any field, a required one included`
- `packages/core/src/integrations/business-site/site-template-contract.test.ts > site content values > drop a key the manifest does not have`
- `packages/core/src/integrations/business-site/site-template-contract.test.ts > site content values > check each value against its field`
- `packages/core/src/integrations/business-site/site-template-contract.test.ts > site content values > the form, not the site, asks for the required fields`
- `packages/core/src/integrations/business-site/site-template-contract.test.ts > public offer > is composed from the offer's detail, in order and without ids`
- `packages/core/src/integrations/business-site/site-template-contract.test.ts > public opening hours > carry the rules through JSON, so the site resolves each day the same`
- `packages/core/src/modules/business-site/business-site-utils.test.ts > composeSiteContent > gives each known field its value in manifest order, the chosen offer and the account's hours`
- `packages/core/src/modules/business-site/business-site-utils.test.ts > composeSiteContent > sends null for a value missing, of the wrong type or no longer offered`
- `packages/core/src/modules/business-site/business-site-utils.test.ts > composeSiteContent > sends null for an offer that is gone or a value that is no offer id`
- `apps/native-app/src/features/website/site-form.test.ts > the site's form > draws each field by its type, in order, and skips a type it does not know`
- `apps/native-app/src/features/website/site-form.test.ts > the site's form > saves trimmed texts, blank ones as none, each switch as shown, and keeps what it skipped`
- `apps/native-app/src/features/website/site-form.test.ts > the site's form > refuses an empty required field and a value the template does not take`
- `apps/business-site/src/templates/templates.test.ts > templates > each manifest parses as Finito reads it, names its template and has no field of an unknown type`
- `apps/business-site/src/templates/templates.test.ts > templates > the basic manifest asks for the plan's fields, labelled in every app language`
- `apps/business-site/src/server/site-api.test.ts > publishContent > reads a field the push leaves out as null, and drops a key the manifest does not have`
- `packages/core/src/background-jobs/jobs/business-site-publish-job.test.ts > business site publish job > pushes nothing while the stored manifest has a field this version skips`
