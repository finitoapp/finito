# 0001 The business identity is entered once and complete only with the register entry

Status: superseded by business-identity/0005
Date: 2026-12-03

## Context

Every document a Czech merchant hands a guest names the seller: the name,
the sídlo, the IČO, the DIČ of a VAT payer (ZDPH § 29 odst. 1 písm. a), b))
and the register entry (OZ § 435 odst. 1). Before this decision the app held
the country, the VAT-payer flag and a public name, which is not the
registered name.

Devices of one account print the same documents, so the identity belongs to
the account. Evolu merges a row column by column and the last write of a
column wins.

## Decision

The identity is nullable columns of the `legalEntity` row: the name, an
optional addition to it, the sídlo as street, town and postal code, the IČO,
the DIČ, the register entry and an optional establishment address. It is
entered on the Business settings page of either app. The row is synced by
Evolu like every other row of the account, so every device reads the same
identity.

An IČO is saved only as 8 digits whose last one is the mod-11 check digit of
the first seven. A DIČ is saved only as `CZ` followed by 8 to 10 digits.

The identity is complete when the name, the street, the town, the postal
code, the IČO and the register entry are filled, and the DIČ too on a VAT
payer's account. `missingIdentityValues` is the one reading of that rule.

## Alternatives considered

- **A table of its own.** A second singleton for the same business, edited on
  the same page.
- **An optional register entry.** No authority read says a till receipt is not
  a commercial document under OZ § 435, and a sole trader is entered in the
  živnostenský rejstřík, so every document prints the entry and completeness
  asks for it.
- **Checking the DIČ against the VAT register.** Left for a follow-up. A DIČ
  of the right form and the wrong digits prints wrong.

## Consequences

- A sole trader in no register at all cannot complete the identity.
- The columns stay in `legalEntity` for good: a released Evolu schema is only
  added to.
- A value is checked where it is entered, not where it is printed, so a later
  reader can rely on a stored IČO having a valid check digit.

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
- `apps/web-app/src/features/settings/legal-entity/legal-entity-settings-page.test.tsx > LegalEntitySettingsPage > lists the DIČ a VAT payer has not filled and keeps the switch off`
