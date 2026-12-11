# 0005 The identity is a legal entity of every country with a Czech extension, and the premises apart

Status: superseded by business-identity/0007
Date: 2026-12-10

## Context

`business-identity/0001` kept the whole identity in the `legalEntity` row:
the registered name, the sídlo, the IČO with its Czech check digit, the DIČ
as `CZ` and 8 to 10 digits, the register entry, an establishment address on
one line, and, from `business-identity/0004`, the documents switch. Only
the country, the VAT-payer flag and the public name of that row had been
released.

Evolu checks and merges a row column by column, so a column's schema cannot
depend on another column such as the country. A generic column holding a
Czech format would either keep refusing other countries or lose the check
that lets a reader trust a stored IČO. Slovakia, the other country the app
offers, keeps a DIČ and an IČ DPH that are two numbers, where Czechia's DIČ
is one.

EN 16931, the EU's semantic model of an invoice, names the seller's values
in terms every member state shares: the name (BT-27), the legal registration
identifier (BT-30), the VAT identifier (BT-31), additional legal
information (BT-33) and the postal address as a line, a city and a post
code (BT-35, BT-37, BT-38).

A document names the seller with its sídlo (ZDPH, the definition of a
person's designation for tax documents; OZ § 435). The premises where the
guest buys are not required on it, and OZ § 435 allows further values that
do not mislead. A sole trader's sídlo is often a home and the premises
elsewhere, and a company can move its premises without moving its sídlo.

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
  `addressLine`, `city` and `postalCode`, all optional, edited in their own
  section of the Business page in both apps and shown where the documents
  section is. A document names them, under "Provozovna", only when all three
  are filled and they differ from the sídlo.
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

- **Generic columns for every identifier.** A registration number or a
  VAT number checked by the country in code: the schema could no longer
  guarantee a valid stored IČO, and a merge of two devices could pair a
  country with a value of another.
- **The Czech values as JSON on the row.** A column is merged whole, so two
  devices editing different values would lose one of them.
- **Two queries instead of a join.** About 35 readers of the legal entity
  would each load a second query for nothing gained.
- **The street and the house number apart.** Their order differs by
  country, the Czech house number has several forms already composed from
  ARES, and no reader needs the parts.
- **The public name on the establishment.** It names the place, but it is
  released and is also the account's Nostr profile name.

## Consequences

- A Slovak or other country's identity gets a table of its own beside
  `legalEntityCz`, with its own checked formats.
- A sole trader whose sídlo is a home still prints it: the premises are
  added, never put in its place.
- A second line of an address or a region can be added later as a column.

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
- `packages/core/src/modules/establishment/establishment-utils.test.ts > establishmentAddressOf > is the address once all three parts are filled`
- `packages/core/src/modules/establishment/establishment-utils.test.ts > establishmentAddressOf > is none while a part is missing or no row exists`
- `packages/core/src/modules/shared/postal-address.test.ts > formatPostalAddress > writes the street, then the postal code and the city`
- `packages/core/src/modules/shared/postal-address.test.ts > isSamePostalAddress > is the same only when every part is`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > the seller's establishment on a document > names the premises where they differ from the registered office`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > the seller's establishment on a document > names none for premises at the registered office or not fully stated`
- `apps/web-app/src/features/settings/legal-entity/establishment-section.test.tsx > EstablishmentSection > saves the establishment's town and leaves its other parts unstated`
- `apps/web-app/src/features/settings/legal-entity/legal-entity-settings-page.test.tsx > LegalEntitySettingsPage > shows the establishment section beside the documents section, and neither where documents are not offered`
- `apps/web-app/src/features/settings/legal-entity/legal-entity-settings-page.test.tsx > LegalEntitySettingsPage > lists the DIČ a VAT payer has not filled and keeps the switch off`
