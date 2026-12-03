# 0015 An establishment number unlike DIS+'s only warns

Status: accepted
Date: 2026-12-02

## Context

DIS+ assigns every establishment its number: at least two digits, the last
of them 1 to 4. EET itself checks only the format of `id_jednotky`, never
against the register, and answers a number that does not look like DIS+'s
with warning 6, while still accepting the sale. The interface description
(v1.2a, chapter 3.4.4) calls the format what the number "typically" looks
like, so a number outside it may still be valid. A typo in the number is
otherwise invisible: every sale goes through.

## Decision

The setup accepts any whole number without leading zeros, as reporting
does, and warns under the field when the number does not look like DIS+'s
(`looksLikeDisEstablishmentId`). The warning does not block saving. The
check before going live translates warning 6 into the same advice and
offers to fix the number.

## Alternatives considered

Refusing such a number. It would turn the tax administration's "typically"
into a rule it does not enforce, and a merchant with a valid number outside
it could not report at all.

## Consequences

A typo that breaks the format is caught twice, at the field and in the
check, without ever stopping a merchant whose number is valid. A typo that
keeps the format, another valid-looking number, is not caught by anyone.

## Enforced by

- `packages/core/src/modules/eet/eet-utils.test.ts > looksLikeDisEstablishmentId > judges %s as %s`
