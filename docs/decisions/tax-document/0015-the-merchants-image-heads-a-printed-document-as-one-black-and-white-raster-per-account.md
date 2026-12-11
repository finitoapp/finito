# 0015 The merchant's image heads a printed document as one black-and-white raster per account

Status: accepted
Date: 2026-12-04

## Context

A café's receipt usually starts with its logo, and a document started with
the seller's name as text (`tax-document/0010`). The product owner asked on
2026-12-03 that the merchant may put an image of their own on the
documents.

A thermal printer prints dots, not images: 58 mm paper at 203 dpi holds 384
dots a row. ESC/POS prints a raster with `GS v 0`, and a small printer
buffer can be overrun by one large command. Some printers ignore `ESC a`
for a raster.

The law binds a document's content, which is frozen at issue (§ 34,
`tax-document/0006`), and a print is a copy of it (`tax-document/0011`).

Evolu syncs rows, not blobs, and two devices write without an arbiter, last
write wins per column. `catalog/0009`, which restates `catalog/0006`, keeps
an item's own photo out of the synced data, because a photo per item in a
column would travel to every device on every change. The EET certificates
already sync as base64 columns.

## Decision

- An account has one document image, in a table of its own
  (`documentImage`, in the `legal-entity` module), one row per account. It
  never rides on the identity row.
- The image is stored as what the printer prints: a black-and-white raster
  of at most 384 by 240 dots (48 by 30 mm), one bit per dot, so at most
  11 520 bytes and 15 360 characters of base64. Its width, height and dots
  are one JSON column, so two devices that choose at once leave one whole
  image.
- The image is converted once, on the device where the merchant chooses it:
  scaled down to fit, never enlarged, its mid-tones dithered by error
  diffusion, and a transparent dot white. The section takes a PNG or a
  JPEG and saves nothing else.
- A raster above the cap is refused on write and read as no image, so a
  row another device synced, written by any version, never prints out of
  bounds.
- The image is presentation, not content. No document row holds it. A
  print reads the account's image at the moment of the print, so an older
  document printed again starts with the image of the day over the rows it
  was issued with.
- A print starts with the image, centered, and goes on with the seller in
  full as text. The image never stands for the name, the sídlo or the IČO.
- The receipt printer prints the image as `GS v 0` in bands of at most 24
  dot rows, each band padded to the paper's 384 dots, which centers the
  image without `ESC a`. A print without an image keeps every byte it had.
- The same bits build a 1-bit BMP. The documents section shows it as the
  preview, and a page that draws the rows draws the same dots as the
  paper.
- Removing the image writes none, and every device prints without one.

This image is the exception to `catalog/0009` because it is one per
account, capped at 15 360 characters and changed a few times in a
business's life, as the EET certificates are. Item photos stay out of the
synced data.

## Alternatives considered

- Keeping the original file and converting it at each print. Rejected:
  every printing device would decode an image on every print, and the
  printer and the page could differ.
- An image per device. Rejected: two tills of one café would print
  different documents.
- The image in the document's content. Rejected: up to 11 kB more per
  document for something the law does not bind, and a reprint would keep a
  logo the merchant has replaced.
- A per-device switch to print the image. Left for a follow-up: the
  merchant can remove the image.

## Consequences

- A printer that cannot print a raster image prints noise above the
  document. The merchant removes the image until a per-device switch
  exists.
- An image adds up to 11.5 kB to a print, and the PWA gives a print over
  Bluetooth LE 15 seconds (`NO_ANSWER_AFTER_MS`). The cap of 240 dots is
  lowered by a new record when a print with the largest image does not
  end within 10 seconds on the PWA.
- Finito on Android decodes the PNG its image manipulator writes in
  JavaScript, over the `fflate` the web app already ships, so no package
  enters the lockfile for it.

## Enforced by

- `packages/core/src/modules/shared/print-raster.test.ts > rasterOfPixels > scales a colour image of 1200 by 600 pixels down to 384 by 192 dots`
- `packages/core/src/modules/shared/print-raster.test.ts > rasterOfPixels > scales an image of 3000 by 2 pixels to 384 by 1 dots, never to no row`
- `packages/core/src/modules/shared/print-raster.test.ts > rasterOfPixels > keeps an image of 200 by 100 pixels at 200 by 100 dots, dot for pixel`
- `packages/core/src/modules/shared/print-raster.test.ts > rasterOfPixels > prints a transparent pixel white and an opaque black one black`
- `packages/core/src/modules/shared/print-raster.test.ts > rasterOfPixels > dithers a mid-gray to about half of its dots black`
- `packages/core/src/modules/shared/print-raster.test.ts > rasterBmp > builds a 1-bit BMP that decodes back to the same bits`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > the documents' image > reads back whole, and a later choice replaces it whole`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > the documents' image > refuses a raster above $above and keeps the image it had`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > the documents' image > reads an image another device stored $stored as no image`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > the documents' image > reads an image another device stored within the cap`
- `packages/core/src/modules/legal-entity/legal-entity-actions.test.ts > the documents' image > is gone once removed`
- `packages/core/src/integrations/escpos/escpos-encoder.test.ts > encodePrint with an image > prints an image of 50 dot rows as three bands of 48 bytes a row`
- `packages/core/src/integrations/escpos/escpos-encoder.test.ts > encodePrint with an image > centers a narrower image on the paper's 384 dots and goes on with the next row`
- `packages/core/src/integrations/escpos/escpos-encoder.test.ts > encodePrint > prints the first row whole, from its first letter`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > an account's image heads the print, and the whole seller follows it as text`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > a document printed again after the image was replaced starts with the new image, and every row stays as issued`
- `packages/core/src/modules/tax-document/tax-document-print-rows.test.ts > documentPrintRows > without an image the print starts with the first row of the seller`
- `apps/web-app/src/features/settings/legal-entity/document-image-field.test.tsx > DocumentImageField > shows a chosen colour image of 1200 by 600 pixels black and white at 384 by 192 dots, as it prints`
- `apps/web-app/src/features/settings/legal-entity/document-image-field.test.tsx > DocumentImageField > refuses a PDF, saves nothing and says it takes a PNG or a JPEG`
- `apps/web-app/src/features/settings/legal-entity/document-image-field.test.tsx > DocumentImageField > removes the image`
- `apps/web-app/src/features/settings/legal-entity/document-image-field.test.tsx > DocumentImageField > keeps the image removed when an image chosen before the removal is read after it`
- `apps/web-app/src/features/settings/legal-entity/document-image-pixels.test.ts > readDocumentImagePixels > draws an image of $picked.width by $picked.height pixels at $asked.width by $asked.height dots`
- `apps/native-app/src/platform/pick-document-image.web.test.ts > pickDocumentImage in the browser > draws an image of $picked.width by $picked.height pixels at $asked.width by $asked.height dots`
- `apps/native-app/src/platform/pick-document-image.test.ts > pickDocumentImage > asks the image manipulator for $asked.width by $asked.height dots of an image of $picked.width by $picked.height pixels`
- `apps/native-app/src/features/settings/receipts/document-image-preview.test.ts > documentImagePreview > draws each dot as a square of whole device pixels, as many as fit the width`
- `apps/native-app/src/platform/decode-png.test.ts > decodePng > decodes an RGBA PNG whose rows use each of the five filters`
- `apps/native-app/src/platform/decode-png.test.ts > decodePng > decodes an RGB PNG as opaque`
- `apps/native-app/src/platform/decode-png.test.ts > decodePng > reads $png as nothing`
