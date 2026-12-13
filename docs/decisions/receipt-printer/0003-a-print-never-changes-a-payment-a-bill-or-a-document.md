# 0003 A print never changes a payment, a bill or a document

Status: accepted
Date: 2026-11-26

## Context

A portable printer runs out of paper, sleeps, walks out of range and loses
its pairing. A print can fail at any of these, or succeed on paper while the
phone hears an error. The payment it prints was already taken.

## Decision

Printing reads what it prints and writes nothing. A failed print says why
(Bluetooth off, no permission, the printer no longer paired, no answer
within 15 seconds) and offers to try again; the payment, its bill and its
document stay as they were.

## Alternatives considered

Recording that a document was printed, which would make a print a write that
can fail halfway and a reprint something to explain.

## Consequences

Staff can print a document again as often as needed. Finito does not know
whether a guest got a paper receipt.

## Enforced by

Untestable: the print path takes a printer address and the print rows to
print, and holds no Evolu client or run to write with
(`printOnReceiptPrinter` in `apps/native-app/src/platform/receipt-printer.ts`,
for a Bluetooth printer and the NEXGO terminal's own alike). Review keeps it
so.
