# 0008 A character with a plain form prints in that form

Status: accepted
Date: 2026-12-17

## Context

A document names the unit a line was sold in (`catalog/0018`), and m² and m³
are among the units. None of the printers' characters hold `²` or `³`, so
`receipt-printer/0002` would print them as `?`, and "12 m?" says neither an
area nor a volume.

## Decision

A character the printer lacks prints in its plain Unicode compatibility form
when the printer has every character of it: `m²` prints as `m2`, `m³` as
`m3`. A character without one still prints as `?`.

## Alternatives considered

Printing the units' names without the exponent, which makes a square metre a
metre. A list of replacements of our own, which would name two characters
and leave the next one as `?`.

## Consequences

Other characters with a plain form print in it too, such as `…` as `...` and
`™` as `TM`.

## Enforced by

- `packages/core/src/integrations/escpos/escpos-charsets.test.ts > printer characters > prints m² and m³ as m2 and m3 on %s`
- `packages/core/src/integrations/escpos/escpos-charsets.test.ts > printer characters > prints ☕ as ? in %s`
