# 0004 Finito changes a setting stored in a printer only when staff asks and confirms

Status: accepted
Date: 2026-11-26

## Context

The Goojprt PT-210 prints Czech letters only after the command
`ESC # # S L A N` and the byte 18 (`1B 23 23 53 4C 41 4E 12`), which the
reporter of finitoapp/finito#278 captured from the vendor's app. It rewrites
the code page the printer stores, so it outlives the print. What it does on
another model is unknown, and Finito has no PT-210 to try it on.

## Decision

The switch is an experimental action on the printer page, shown while Latin 2
is chosen. Finito sends it once, only after staff confirms a message that it
changes a setting stored in the printer and is meant for Goojprt printers. No
print holds it.

## Alternatives considered

Sending it before every Latin 2 print, which rewrites the printer's stored
setting each time and does who knows what on another model. Leaving it to
the vendor's app, which the reporter recalls charging for just this.

## Consequences

A Goojprt owner switches once and then prints in Latin 2. Whether `ESC t 18`
alone would have been enough is checked with the reporter (task 6.4 of the
change). The Maestro flow `apps/native-app/e2e/flows/receipt-printer/goojprt-switch.yaml`
checks that a cancelled confirmation sends nothing.

## Enforced by

- `packages/core/src/integrations/escpos/receipt-printer-test-page.test.ts > receiptPrinterTestPage > is exactly the Goojprt Latin 2 switch captured in #278`
- `packages/core/src/integrations/escpos/receipt-printer-test-page.test.ts > receiptPrinterTestPage > holds no Goojprt switch with %s chosen`
- `packages/core/src/integrations/escpos/receipt-printer-test-page.test.ts > receiptPrinterTestPage > holds no Goojprt switch in a print whose text spells it, in %s`
