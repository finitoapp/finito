# 0025 Every document ends with the merchant's footer, frozen at its issue

Status: accepted
Date: 2026-12-11

## Context

A café's receipt often ends with a line of its own: a thanks, the Wi-Fi
password, a web address. A document ended with the payment method and the
EET code (`tax-document/0010`). The product owner asked on 2026-12-11 that
the merchant may write a text printed at the end of every document.

OZ § 435 allows values on a document beyond those the law requires as long
as they do not mislead. Everything a document shows is frozen at issue
(`tax-document/0006`), and its content schema is append only. The
merchant's image is presentation, read at each print (`tax-document/0015`),
because it is up to 11 kB and the law does not bind it.

A row holds 32 characters (`tax-document/0010`). Evolu merges a row column
by column, last write wins.

## Decision

- An account has one footer, `appSettings.documentFooter`: at most 4 lines
  and 255 characters (`DocumentFooterSchema`), `null` for none, which is
  the default. `setDocumentFooter` writes or clears it and nothing else.
- The footer is content, not presentation: a document freezes the footer
  the account holds at the moment of its issue, in its content's `footer`,
  absent when there is none. Every kind gets it, sales and corrective
  documents alike; a corrective document, a cancelled duplicate and a tax
  document replacing a receipt take the footer of their own issue, not
  their original's. Changing the footer changes only documents issued
  after it.
- A content stored before the field existed reads as a document without a
  footer.
- `documentText` gives the footer as its lines, each trimmed, a blank line
  kept. `documentPrintRows` prints them last, after the EET code, below a
  separator, each centered and wrapped at a space like a seller row, with a
  one-letter word kept with the word after it, in the plain weight
  (`tax-document/0014`). The browser's print and the PDF draw the same rows
  (`tax-document/0021`).
- The receipts settings preview the footer on a sample document,
  `sampleDocument`: the merchant's next sale as the identity, the premises
  and the footer stand now, over two invented lines at 12 % paid by card,
  drawn by `documentPrintRows`; none while the identity is incomplete.

## Alternatives considered

- **The footer read at each print, like the image.** A reprint would say
  other words than the paper the guest was given, and a footer can promise
  something, a discount until a day, that must stay as it was handed out.
  At 255 characters a document is not burdened by it.
- **The footer on the legal entity or the premises.** The identity holds
  the registered values ARES fills and its own decisions govern
  (`business-identity/0007`), and the premises print only while their
  switch is on. The footer prints regardless, once per account like the
  keypad's tax rate, so it is a column of the account's settings.
- **A footer per device.** Two tills of one café would hand out different
  documents.
- **A table of its own, as the image has.** The image needs one for its
  size and its one JSON column; a short text is one column like any other
  setting.

## Consequences

- A document issued before the merchant writes a footer never gets one,
  also when printed again.
- A long footer lengthens every document by the rows it wraps into.
- A footer for each premises is a later change, when an account has more
  than one.

## Enforced by

- `packages/core/src/modules/app-settings/app-settings-actions.test.ts > the document footer > is at most 4 lines and 255 characters`
- `packages/core/src/modules/app-settings/app-settings-actions.test.ts > the document footer > a new account has none, and setDocumentFooter saves one and clears it`
- `packages/core/src/modules/tax-document/tax-document-content-utils.test.ts > issueDraft > freezes the account's footer at issue, and holds none when the account has none`
- `packages/core/src/background-jobs/jobs/tax-document-issuing-job.test.ts > tax document issuing job: corrective documents > a document keeps the footer of its issue, and its corrective document takes the footer of its own`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > readDocumentContent > reads a document stored before the footer existed as one without a footer`
- `packages/core/src/modules/tax-document/tax-document-utils.test.ts > readDocumentContent > reads a document's footer back as it was frozen`
- `packages/core/src/modules/tax-document/tax-document-text.test.ts > documentText > ends a sale and a corrective document with the footer each was issued with, a line each`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > the footer ends a sale and a corrective document after the EET code, centered under a separator and wrapped at a space`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > no row of any sample is longer than 32 characters`
- `packages/app-shared/src/document-printout.test.ts > documentPrintout > ends with the document's footer as the printer prints it`
- `packages/core/src/modules/tax-document/tax-document-sample.test.ts > sampleDocument > reads as a VAT payer's next document: two lines at 12 % paid by card, with the premises and the footer`
- `packages/core/src/modules/tax-document/tax-document-sample.test.ts > sampleDocument > reads as a non-payer's receipt without rates, without premises switched off and without a footer`
- `packages/core/src/modules/tax-document/tax-document-sample.test.ts > sampleDocument > is none while the identity misses a value a document needs`
