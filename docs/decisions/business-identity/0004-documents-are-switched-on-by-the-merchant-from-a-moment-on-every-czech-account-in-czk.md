# 0004 Documents are switched on by the merchant from a moment, on every Czech account in CZK

Status: accepted
Date: 2026-12-07

## Context

`business-identity/0002` put the documents section behind an experimental
feature while the tax document stack was being built. The stack now issues,
shows and prints every kind of document it names, and a payment of part of a
bill has its way to a document.

The experimental feature never decided whether a document is issued. It only
showed the documents section, and the way to it led through Finito's
developer page. What issues documents is the merchant's own switch, which
turns on only over a complete identity.

A document that states VAT owes that VAT (ZDPH § 108 odst. 4 písm. g)), so a
document for a payment taken before the merchant decided to issue documents
would be a second document where another till already issued one.

## Decision

The documents section shows on every account whose country is CZ and whose
currency is CZK (`documentsAreOffered`). No experimental feature stands in
front of it, and Finito's developer page has no switch for it.

One layer stands between an account and its documents: the documents switch,
`legalEntityCz.documentsIssuedFrom` (`business-identity/0005`), a moment where `null` is off, switched in
the documents section of the Business page in both apps.

The switch turns on only while the identity is complete
(`business-identity/0005`) and records the moment it was turned on. Turning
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

- **Keeping the experimental feature until a tax adviser has answered.** It
  hid the section and decided nothing else, so a merchant who has to issue
  documents would switch them on from a developer page. The open questions
  stay open either way and are named below.
- **Dropping the column `taxDocumentsEnabled`.** A switch's column stays in
  the table (`settings/0009`), since a build that knows it can still write
  it.
- **Guards as the rule.** Two devices offline can switch documents on and
  clear a value. The guards are best effort, so the rule decides at issue.
- **A guard inside `setLegalEntity`.** Onboarding and the demo write the row
  before any document can exist and expect no refusal, so the guarded change
  is an action of its own.
- **Guards that hold whenever the switch is on.** An offline device can leave
  the account in EUR or SK with the switch on. The section with the switch
  is then hidden, so a guard would refuse the change back to CZK or CZ with
  no way to lift it.
- **Refusing every save that leaves the identity incomplete.** After a sync
  that emptied two values, filling either one would be refused, and the only
  way out would be switching off, which drops what still waits.

## Consequences

- Every Czech account in CZK sees the documents section on its Business
  page, with the switch off until the merchant turns it on. An account in
  another country or currency sees none.
- An account that switched documents on while the feature was experimental
  keeps its identity, its switch and its moment. One that had the switch on
  and the feature off issues again, and payments settled in between get
  their documents late.
- `appSettings.taxDocumentsEnabled` stays a column that nothing reads.
- The reading of the VAT act behind the documents is ours until a tax
  adviser confirms it, and a merchant who switches documents on before then
  issues on that reading. The printed samples and the adviser's questions
  are kept by `tax-documents-leave-experimental`.
- Every account is offered the receipt printer with them
  (`receipt-printer/0006`). On a device without a printer a document prints
  through the browser or is shared as a PDF (`tax-document/0021`).
- No payment settled before the moment is ever documented.
- An account whose section stops showing while its switch is on stops
  issuing, and issues again once the section shows again. The moment does not
  move, so payments settled in between get their documents late.
- While the switch is on and a synced edit left the identity incomplete, the
  section says documents are not issued until what is missing is filled in.
- Switching off drops what still waits: the moment is one value, so a
  payment settled while documents were on gets no document once the switch
  was turned off, also after it is turned on again.
- Replacing or clearing the IČO is refused while documents are on, also
  where it empties nothing (`business-identity/0003`).

## Enforced by

- `packages/core/src/modules/legal-entity/legal-entity-utils.test.ts > documentsAreOffered > shows on a Czech account in CZK`
- `packages/core/src/modules/legal-entity/legal-entity-utils.test.ts > documentsAreOffered > hides in another country or currency and while the settings have not loaded`
- `packages/core/src/modules/legal-entity/legal-entity-utils.test.ts > documentsAreOn > is on where the section shows and the switch is on, whatever the identity lacks`
- `packages/core/src/modules/legal-entity/legal-entity-utils.test.ts > documentsAreOn > is off while the switch is off or the section does not show`
- `packages/core/src/modules/legal-entity/legal-entity-utils.test.ts > issuesDocuments > issues while the section shows, the switch is on and the identity is complete`
- `packages/core/src/modules/legal-entity/legal-entity-utils.test.ts > issuesDocuments > does not issue on a Slovak account`
- `packages/core/src/modules/legal-entity/legal-entity-utils.test.ts > issuesDocuments > does not issue on an account in EUR`
- `packages/core/src/modules/legal-entity/legal-entity-utils.test.ts > issuesDocuments > does not issue while the switch is off`
- `packages/core/src/modules/legal-entity/legal-entity-utils.test.ts > issuesDocuments > does not issue while the IČO is missing`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > documents switch > records the moment it is switched on, clears it when off and records a new one when on again`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > documents switch > refuses to switch on while the identity is incomplete`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > documents switch > keeps the earlier moment when switched on while already on`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > documents switch > refuses a save that empties a required value while documents are on`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > documents switch > takes a save that fills one of two values another device emptied`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > documents switch > refuses becoming a VAT payer without a DIČ while documents are on`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > documents switch > refuses a change of the country while documents are on`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > documents switch > refuses nothing where the documents section does not show`
- `packages/core/src/modules/app-settings/app-settings-actions.test.ts > setFiatCurrency > changes the currency while documents are off and refuses while they are on`
- `packages/core/src/modules/app-settings/app-settings-actions.test.ts > setFiatCurrency > changes the currency back and forth where the documents section does not show`
- `apps/web-app/src/features/settings/legal-entity/legal-entity-settings-page.test.tsx > LegalEntitySettingsPage > shows the documents section on a Czech account in CZK`
- `apps/web-app/src/features/settings/legal-entity/legal-entity-settings-page.test.tsx > LegalEntitySettingsPage > shows no documents section on a Slovak account`
- `apps/web-app/src/features/settings/legal-entity/legal-entity-settings-page.test.tsx > LegalEntitySettingsPage > shows no documents section on an account in another currency`
- `apps/web-app/src/features/settings/legal-entity/legal-entity-settings-page.test.tsx > LegalEntitySettingsPage > says documents wait while a synced edit left the identity incomplete`
- `apps/web-app/e2e/settings-documents.spec.ts > a Czech account in CZK is offered the documents section with its switch off, and a Slovak account is not`
- `apps/web-app/e2e/settings-documents.spec.ts > the merchant fills the identity, switches documents on and cannot break them while they are on`
