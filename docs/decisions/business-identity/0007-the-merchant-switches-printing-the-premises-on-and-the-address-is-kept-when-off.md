# 0007 The merchant switches printing the premises on, and the address is kept when it is off

Status: accepted
Date: 2026-12-11

## Context

`business-identity/0005` split the identity into a legal entity of every
country, a Czech extension and the premises (provozovna) apart. A document
named the premises whenever all three parts of their address were filled
and differed from the sídlo, so filling the address was the only way to
print it, and clearing it the only way to stop.

A document names the seller with its sídlo (ZDPH, the definition of a
person's designation for tax documents; OZ § 435). The premises are not
required on it, and OZ § 435 allows further values that do not mislead. A
merchant may want the premises known to the app, offered from ARES's list
of the business's premises (`business-identity/0006`), and still keep them
off the paper, or print them for a while and stop without typing them
again. The product owner decided on 2026-12-11 that printing them is a
switch of its own.

Everything else `business-identity/0005` decided still holds and is
restated here.

## Decision

- `legalEntity` holds what a legal person has in every country, under
  EN 16931's names: `legalName`, `legalNameAddition`, the sídlo as
  `addressLine` (street and number as written locally), `city` and
  `postalCode`, `vatNumber` and `registerEntry`, beside the released
  `country`, `vatPayer` and `publicName`.
- `vatNumber` carries its country prefix, so its schema checks it without
  reading the country. It accepts the Czech form, `CZ` followed by 8 to 10
  digits, only.
- `legalEntityCz`, under the same id, holds what only a Czech legal entity
  has: `registrationNumber`, the IČO, saved only with its mod-11 check
  digit; `registrationNumberEntered`, the true-or-null mark of
  `business-identity/0003`; and `documentsIssuedFrom`, the documents switch
  of `business-identity/0004`. `legalEntityQuery` joins the two into one row.
- An identity has held an IČO when `registrationNumberEntered` is set
  (`hasHeldRegistrationNumber`); an IČO present without it no longer counts,
  since every save writing an IČO sets it.
- The premises are an `establishment` of their own, in their own module:
  `addressLine`, `city` and `postalCode`, all optional, and
  `printOnDocuments`, true or null, null by default.
- A document names the premises, under "Provozovna", only while
  `printOnDocuments` is on, all three parts are filled and they differ from
  the sídlo. `establishmentPrintState` is the one reading of that rule and
  says which of these holds (`printed`, `off`, `incomplete`, `sameAsSeat`);
  `printedEstablishmentAddress` is the address a document names by it.
- Switching printing off keeps the address, and switching it on prints the
  address kept (`setEstablishmentPrinting`). An address picked from ARES's
  premises or typed whole is saved with printing switched on in the same
  write (`printEstablishmentAddress`). Saving a part of the address alone
  leaves the switch as it is (`saveEstablishmentAddress`).
- A document's frozen seller holds the sídlo and the premises as an address
  of three parts, printed in the Czech order (`formatPostalAddress`), and
  its buyer an `address` and a `vatNumber`.
- The identity is complete when the name, the three parts of the sídlo, the
  IČO and the register entry are filled, and the VAT number too on a VAT
  payer's account. `missingIdentityValues` is the one reading of that rule.
- Code names follow EN 16931. The Czech words stay in the Czech and Slovak
  labels and on the printed document; English and Vietnamese labels name
  the value and keep the Czech word beside it, as "Company ID (IČO)".

## Alternatives considered

- **Printing the premises whenever they are filled** (`business-identity/0005`).
  Rejected by the product owner: the merchant could not keep an address
  the app knows off the paper without deleting it.
- **On by default.** An account that had filled the premises before the
  switch would keep printing them, but the column is new on an unreleased
  table, so no account has a printed premises to lose, and off is the
  document the law asks for.
- **Clearing the address when printing goes off.** The merchant would type
  or pick it again to print it again.
- Every alternative `business-identity/0005` rejected stays rejected for
  the reasons it gave.

## Consequences

- A merchant who fills the premises in Payky's web app, which has no
  switch yet, does not see them printed until printing is switched on.
- The issuing job's trigger reads the switch with the address, so a change
  of either reaches the documents still to be issued.
- A Slovak or other country's identity still gets a table of its own beside
  `legalEntityCz`, with its own checked formats.
- A sole trader whose sídlo is a home still prints it: the premises are
  added, never put in its place.

## Enforced by

- `packages/core/src/modules/legal-entity/legal-entity-types.test.ts > IcoSchema > accepts 8 digits whose last one is the mod-11 check digit`
- `packages/core/src/modules/legal-entity/legal-entity-types.test.ts > IcoSchema > takes zero as the check digit where the weighted sum leaves 1`
- `packages/core/src/modules/legal-entity/legal-entity-types.test.ts > IcoSchema > refuses a wrong check digit`
- `packages/core/src/modules/legal-entity/legal-entity-types.test.ts > DicSchema > accepts CZ followed by 8 to 10 digits`
- `packages/core/src/modules/legal-entity/legal-entity-types.test.ts > DicSchema > refuses a value without the country prefix`
- `packages/core/src/modules/legal-entity/legal-entity-utils.test.ts > missingIdentityValues > names the DIČ a VAT payer has not filled`
- `packages/core/src/modules/legal-entity/legal-entity-utils.test.ts > missingIdentityValues > asks a non-payer for no DIČ`
- `packages/core/src/modules/legal-entity/legal-entity-utils.test.ts > missingIdentityValues > names a missing register entry`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > business identity > saves only the values given and keeps the others`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > business identity > saves a sole trader's register entry as the offered sentence`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > an identity that has held an IČO > has held one from its first IČO and still has once the IČO is cleared`
- `packages/core/src/modules/establishment/establishment-actions.test.ts > saveEstablishmentAddress > saves only the parts given and clears a part saved as null`
- `packages/core/src/modules/establishment/establishment-actions.test.ts > printing the establishment > a picked address is saved whole with printing on, and switching it off keeps the address`
- `packages/core/src/modules/establishment/establishment-utils.test.ts > establishmentAddressOf > is the address once all three parts are filled`
- `packages/core/src/modules/establishment/establishment-utils.test.ts > establishmentAddressOf > is none while a part is missing or no row exists`
- `packages/core/src/modules/establishment/establishment-utils.test.ts > establishmentPrintState > prints the premises only while switched on, complete and apart from the sídlo`
- `packages/core/src/modules/establishment/establishment-utils.test.ts > establishmentPrintState > prints none while switched off, and keeps the address`
- `packages/core/src/modules/establishment/establishment-utils.test.ts > establishmentPrintState > prints none while switched on with a part missing or at the sídlo`
- `packages/core/src/modules/shared/postal-address.test.ts > formatPostalAddress > writes the street, then the postal code and the city`
- `packages/core/src/modules/shared/postal-address.test.ts > isSamePostalAddress > is the same only when every part is`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > the seller's establishment on a document > names the premises where they differ from the registered office`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > the seller's establishment on a document > names none for premises at the registered office or not fully stated`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > the seller's establishment on a document > names none while printing the premises is switched off`
- `apps/web-app/src/features/settings/legal-entity/establishment-section.test.tsx > EstablishmentSection > saves the establishment's town and leaves its other parts unstated`
- `apps/web-app/src/features/settings/legal-entity/legal-entity-settings-page.test.tsx > LegalEntitySettingsPage > shows the establishment section beside the documents section, and neither where documents are not offered`
- `apps/web-app/src/features/settings/legal-entity/legal-entity-settings-page.test.tsx > LegalEntitySettingsPage > lists the DIČ a VAT payer has not filled and keeps the switch off`
