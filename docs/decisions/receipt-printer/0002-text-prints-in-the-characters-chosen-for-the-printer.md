# 0002 Text prints in the characters chosen for the printer

Status: accepted
Date: 2026-11-26

## Context

Neither printer has a datasheet. The DIR-E58V prints Windows-1250 whatever
`ESC t` selects, and `FS .`, which cancels Chinese mode on many clones,
swallows the three bytes after it. The Goojprt PT-210 prints no Czech
letters until a stored setting switches it to code page 852 (Latin 2). Other
clones may have neither. A receipt must read on all of them, as text, since
an image is about 35 times the data over a link that also runs the
printer's battery.

## Decision

Each chosen printer has characters: Windows-1250 (the default), Latin 2, or
without diacritics. Core encodes every print row into those characters. A
letter they lack prints without its diacritics, `€` prints as `EUR`, any
space prints as a space, and anything else prints as `?`. Only Latin 2 sends
`ESC t 18`. No print ever sends `FS .`, and no text can become a command,
because no control character is in any table. The test page prints a sample
line in each option, labeled in plain letters, so staff sees which one reads
right.

## Alternatives considered

Choosing the characters from the Bluetooth name, which clones share
(`MPT-II`). Sending `ESC t` for Windows-1250 too, which the DIR-E58V ignores
and clones number differently. Kamenický code for printers with only code
page 437, whose look-alike letters read worse than plain ones. Printing as
an image.

## Consequences

A printer that honors none of the options still prints readable text
without diacritics. Box-drawing characters, which Latin 2 has and
Windows-1250 lacks, are not used. A character with a plain form no longer
prints as `?` (receipt-printer/0008).

## Enforced by

- `packages/core/src/integrations/escpos/escpos-charsets.test.ts > printer characters > encodes the Czech and Slovak letters, § and ° to the Windows-1250 bytes the DIR-E58V printed`
- `packages/core/src/integrations/escpos/escpos-charsets.test.ts > printer characters > encodes the Czech and Slovak letters, § and ° to the Latin 2 bytes of the Goojprt character table`
- `packages/core/src/integrations/escpos/escpos-charsets.test.ts > printer characters > prints a letter the characters lack without its diacritics`
- `packages/core/src/integrations/escpos/escpos-charsets.test.ts > printer characters > prints € as EUR in Latin 2 and without diacritics`
- `packages/core/src/integrations/escpos/escpos-charsets.test.ts > printer characters > prints ☕ as ? in %s`
- `packages/core/src/integrations/escpos/escpos-charsets.test.ts > printer characters > never hands a control character to the printer in %s`
- `packages/core/src/integrations/escpos/escpos-encoder.test.ts > encodePrint > never sends FS . in %s`
- `packages/core/src/integrations/escpos/escpos-encoder.test.ts > encodePrint > sends ESC t only for Latin 2, in %s`
- `packages/core/src/integrations/escpos/receipt-printer-test-page.test.ts > receiptPrinterTestPage > prints one sample line per option, each labeled without diacritics`
- `packages/core/src/evolu/device-account.test.ts > selectReceiptPrinter > starts a newly chosen printer at Windows-1250`
