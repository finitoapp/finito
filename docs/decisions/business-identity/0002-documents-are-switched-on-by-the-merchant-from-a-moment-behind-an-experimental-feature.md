# 0002 Documents are switched on by the merchant from a moment, behind an experimental feature

Status: superseded by business-identity/0004
Date: 2026-12-03

## Context

Tax documents are not ready for every merchant, and a merchant who issues
them from another till must not get a second one by filling a form. Each
document that states VAT owes that VAT (ZDPH § 108 odst. 4 písm. g)), so a
document for a payment taken before the merchant decided to issue documents
would be a second document where the other till already issued one.

An account switches an unfinished feature by a column of its own
(`settings/0009`). `setFeatureEnabled` writes that one column and nothing
else, and Finito's developer page lists every such switch with no check.

## Decision

Two layers stand between an account and its documents.

| Layer | What it is | Where it is switched |
|---|---|---|
| Experimental feature | `appSettings.taxDocumentsEnabled`, a `FeatureToggle` member | Finito, Settings > About > For developers |
| Documents switch | `legalEntity.documentsIssuedFrom`, a moment, `null` is off | the documents section of the Business page, both apps |

The documents section shows only on an account whose country is CZ, whose
currency is CZK and whose experimental feature is on
(`documentsAreOffered`).

The switch turns on only while the identity is complete
(`business-identity/0001`) and records the moment it was turned on. Turning
it off clears the moment, and turning it on again records a new one. A
second press while it is on keeps the earlier moment.

Documents are on while the section shows and the switch is on
(`documentsAreOn`). An account issues documents only while documents are on
and its identity is complete. `issuesDocuments` is the one reading of that
rule, and whatever issues a document asks it at the moment of issue.

While documents are on, the actions behind the Business page refuse what
would break the rule: an identity save that empties a required value
(`saveBusinessIdentity`), becoming a VAT payer without a DIČ or changing the
country (`setGuardedLegalEntity`), and changing the currency
(`setFiatCurrency`). An edit that empties nothing is taken, also while
another value is missing. Where the section does not show, nothing is
refused, so the Business page works as it did before documents.

## Alternatives considered

- **One `FeatureToggle` for both layers.** `setFeatureEnabled` cannot record
  the start, and the developer page would switch documents on over an
  incomplete identity.
- **Guards as the rule.** Two devices offline can switch documents on and
  clear a value, and the experimental feature has no guard at all. The guards
  are best effort, so the rule decides at issue.
- **A guard inside `setLegalEntity`.** Onboarding and the demo write the row
  before any document can exist and expect no refusal, so the guarded change
  is an action of its own.
- **Guards that hold whenever the switch is on.** An offline device can leave
  the account in EUR or SK with the switch on, and a developer can switch the
  experimental feature off. The section with the switch is then hidden, so a
  guard would refuse the change back to CZK or CZ with no way to lift it.
- **Refusing every save that leaves the identity incomplete.** After a sync
  that emptied two values, filling either one would be refused, and the only
  way out would be switching off, which drops what still waits.

## Consequences

- No payment settled before the moment is ever documented.
- An account whose section stops showing while its switch is on stops
  issuing, and issues again once the section shows again. The moment does not
  move, so payments settled in between get their documents late.
- While the switch is on and a synced edit left the identity incomplete, the
  section says documents are not issued until what is missing is filled in.
- Switching off drops what still waits: the moment is one value, so a
  payment settled while documents were on gets no document once the switch
  was turned off, also after it is turned on again.
- The last change of the tax document stack removes the experimental
  feature. Its column stays in `appSettings`.
- Replacing or clearing the IČO is refused while documents are on, also
  where it empties nothing (`business-identity/0003`).

## Enforced by

- `packages/core/src/modules/app-settings/app-settings-actions.test.ts > setFeatureEnabled > switches tax documents on and off, writing no other setting`
- `packages/core/src/modules/app-settings/app-settings-actions.test.ts > setFiatCurrency > changes the currency while documents are off and refuses while they are on`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > documents switch > records the moment it is switched on, clears it when off and records a new one when on again`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > documents switch > refuses to switch on while the identity is incomplete`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > documents switch > keeps the earlier moment when switched on while already on`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > documents switch > refuses a save that empties a required value while documents are on`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > documents switch > takes a save that fills one of two values another device emptied`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > documents switch > refuses nothing where the documents section does not show`
- `packages/core/src/modules/app-settings/app-settings-actions.test.ts > setFiatCurrency > changes the currency back and forth where the documents section does not show`
- `packages/core/src/modules/legal-entity/legal-entity-utils.test.ts > documentsAreOn > is on where the section shows and the switch is on, whatever the identity lacks`
- `packages/core/src/modules/legal-entity/legal-entity-utils.test.ts > documentsAreOn > is off while the switch is off or the section does not show`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > documents switch > refuses becoming a VAT payer without a DIČ while documents are on`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > documents switch > refuses a change of the country while documents are on`
- `packages/core/src/modules/legal-entity/legal-entity-utils.test.ts > documentsAreOffered > shows on a Czech account in CZK with the feature on`
- `packages/core/src/modules/legal-entity/legal-entity-utils.test.ts > documentsAreOffered > hides while the feature is off or the settings have not loaded`
- `packages/core/src/modules/legal-entity/legal-entity-utils.test.ts > issuesDocuments > issues while the section shows, the switch is on and the identity is complete`
- `packages/core/src/modules/legal-entity/legal-entity-utils.test.ts > issuesDocuments > does not issue on a Slovak account`
- `packages/core/src/modules/legal-entity/legal-entity-utils.test.ts > issuesDocuments > does not issue on an account in EUR`
- `packages/core/src/modules/legal-entity/legal-entity-utils.test.ts > issuesDocuments > does not issue while the experimental feature is off`
- `packages/core/src/modules/legal-entity/legal-entity-utils.test.ts > issuesDocuments > does not issue while the switch is off`
- `packages/core/src/modules/legal-entity/legal-entity-utils.test.ts > issuesDocuments > does not issue while the IČO is missing`
- `apps/web-app/src/features/settings/legal-entity/legal-entity-settings-page.test.tsx > LegalEntitySettingsPage > shows no documents section while the feature is off`
- `apps/web-app/src/features/settings/legal-entity/legal-entity-settings-page.test.tsx > LegalEntitySettingsPage > shows no documents section on a Slovak account`
- `apps/web-app/src/features/settings/legal-entity/legal-entity-settings-page.test.tsx > LegalEntitySettingsPage > says documents wait while a synced edit left the identity incomplete`
- `apps/web-app/e2e/settings-documents.spec.ts > the documents section stays hidden while the experimental feature is off`
- `apps/web-app/e2e/settings-documents.spec.ts > the merchant fills the identity, switches documents on and cannot break them while they are on`
