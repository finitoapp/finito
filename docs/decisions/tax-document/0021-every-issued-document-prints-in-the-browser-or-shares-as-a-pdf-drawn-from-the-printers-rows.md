# 0021 Every issued document prints in the browser or shares as a PDF, drawn from the printer's rows

Status: accepted
Date: 2026-12-04

## Context

A document reached paper only through Finito's receipt printer, which
needs a printer chosen on the device (`tax-document/0011`). Payky's web app
has no receipt printer. The law owes a document on request (ZDPH § 28 odst.
1, zákon o ochraně spotřebitele § 16), and a merchant needs a file of it for
a guest who asks by e-mail and for the accountant.

A document is one set of rows at 32 columns for every way out
(`tax-document/0010`), with its weights (`tax-document/0014`) and the
account's image at its head (`tax-document/0015`). The printer reads a row
after normalizing it: composed letters, no marks or format characters,
every whitespace a space.

CSS has no page of a fixed width and an automatic height: `size: 58mm
auto` is not valid, and `size: 58mm` alone is a square sheet that splits a
long document. iOS Safari prints the page that holds an iframe when the
iframe is printed. The web view of a Capacitor shell has no print.
`expo-print` turns HTML into a PDF of a given width and height on Android.

## Decision

- Every issued document on the payment detail offers a way out with or
  without a printer chosen on the device: Print or save
  as PDF in Payky's web app and in Finito's PWA, Share as PDF in Finito's
  Android app.
- The way out draws the rows the receipt printer is given, normalized as
  the printer normalizes them and wrapped where it wraps them, in a
  fixed-width type over the printer's 384 dots, 48 mm: a strong row bold, a
  large row bold at double height, a separator as the printer's hyphens,
  and the image first from the same 1-bit BMP at 8 dots per mm. Every text
  is escaped.
- The printout is 58 mm wide and as long as what it holds: 4 mm above,
  3 mm a row, 6 mm a large row, the image's dots at 8 per mm, and 4 mm
  below that absorbs the browser's rounding.
- The browser prints it from the app's own document, not from an iframe.
  For the length of the print the printout sits in the page, and a
  print-only rule hides every other child of the body and prints on white.
  It leaves when the browser says it has printed, and a second press
  replaces one left behind. The browser's own dialog prints it or saves a
  PDF.
- Finito on Android gives the same HTML to `expo-print` at the printout's
  width and height in whole points, at a text zoom of 100 %, shares the
  PDF's bytes named `<number>.pdf` through the share flow of the database
  export, and removes the file `expo-print` wrote. A PDF that cannot be made
  or shared says so.
- Payky inside its Capacitor shell offers neither, because its web view has
  no print. A document issued there has no way out of the app yet.

## Alternatives considered

- Printing from an iframe. Rejected: iOS Safari prints the app around it.
- A second drawing of the document for the page. Rejected: two drawings of
  one document drift (`tax-document/0010`).
- A PNG captured from a native view. Rejected: the app has no view capture
  library, the PWA cannot capture a native view, and it is a second drawing.
- Checking one page by the page count `expo-print` answers. Rejected: on
  Android it divides the web view's content height in CSS pixels by the
  page height in points, so a page that fits counts as two.
- Offering a way out only to a device without a receipt printer. Rejected:
  the guest who asks by e-mail and the accountant need a file whatever
  printer stands by the till.

## Consequences

- A browser that ignores the page size prints the printout on its own
  paper, still 58 mm wide and holding only the document.
- The browser names its PDF, the Android app names it by the document's
  number.
- When a PDF from the Android app takes more than one page on a phone, a
  new record changes how its size is set.
- A document issued on Payky's Android shell has no way out of the app
  until one is built for it.
- The way out waits, as Print does, until EET confirmed a document it
  reports or is out (`eet/0023`).

## Enforced by

- `packages/app-shared/src/document-printout.test.ts > documentPrintout > is 58 mm wide and asks the browser for paper of its own height`
- `packages/app-shared/src/document-printout.test.ts > documentPrintout > draws every row the receipt printer prints, in its order, as the printer reads an item's name`
- `packages/app-shared/src/document-printout.test.ts > documentPrintout > draws an image first and the rows after it`
- `packages/app-shared/src/document-printout.test.ts > documentPrintout > draws a large row bold at the height of two rows, its letters at double height`
- `packages/app-shared/src/document-printout.test.ts > documentPrintout > grows by one row for each plain, strong and separator row`
- `packages/app-shared/src/document-printout.test.ts > documentPrintout > counts a large row as two`
- `packages/app-shared/src/document-printout.test.ts > documentPrintout > adds an image 240 dots high as 30 mm, at 8 dots per mm`
- `packages/app-shared/src/document-printout.test.ts > documentPrintout > takes as many rows for a long row as the printer wraps it into`
- `apps/web-app/src/features/activity/document-printout-button.test.tsx > DocumentPrintoutButton > prints in the browser, on paper 58 mm wide, the rows the receipt printer prints in their order, under the account's image`
- `apps/web-app/src/features/activity/document-printout-button.test.tsx > DocumentPrintoutButton > draws the business bold at the height of two rows with its letters at double height, and the heading bold`
- `apps/web-app/src/features/activity/document-printout-button.test.tsx > DocumentPrintoutButton > shows an item named like markup as its own text`
- `apps/web-app/src/features/activity/document-printout-button.test.tsx > DocumentPrintoutButton > takes the printout away once the browser has printed it`
- `apps/web-app/src/features/activity/document-printout-button.test.tsx > DocumentPrintoutButton > prints one printout when pressed again before the browser said it printed the first`
- `apps/web-app/src/features/activity/document-printout-button.test.tsx > DocumentPrintoutButton > offers no print in the Capacitor shell, whose web view has none`
- `apps/web-app/e2e/tax-document-browser-print.spec.ts > the printout of a document of 3 lines renders to one PDF page 58 mm wide`
- `apps/web-app/e2e/tax-document-browser-print.spec.ts > the printout of a document of 40 lines renders to one PDF page 58 mm wide`
- `apps/web-app/e2e/tax-document-browser-print.spec.ts > the printout of a document of 40 lines under an image 240 dots high renders to one PDF page 58 mm wide`
- `apps/web-app/e2e/tax-document-browser-print.spec.ts > Print hands the browser one page 58 mm wide that holds only the document, and the app returns after it`
- `apps/web-app/e2e/tax-document-browser-print.spec.ts > chooses an image in the documents section and reads it at the head of the printout, which stays one page`
- `apps/native-app/src/platform/hand-out-document-printout.web.test.ts > handOutDocumentPrintout in the browser > prints in the browser, on paper 58 mm wide, the rows the receipt printer prints in their order, under the image`
- `apps/native-app/src/platform/hand-out-document-printout.web.test.ts > handOutDocumentPrintout in the browser > takes the printout away once the browser has printed it`
- `apps/native-app/src/platform/hand-out-document-printout.web.test.ts > handOutDocumentPrintout in the browser > prints one printout when pressed again before the browser said it printed the first`
- `apps/native-app/src/platform/hand-out-document-printout.test.ts > handOutDocumentPrintout on Android > prints a longer document on a taller PDF page 58 mm wide, at the text's own size, and shares it named by its number`
- `apps/native-app/src/platform/hand-out-document-printout.test.ts > handOutDocumentPrintout on Android > asks for a PDF page at least as long as the document's printout, so one page holds every row`
- `apps/native-app/src/platform/hand-out-document-printout.test.ts > handOutDocumentPrintout on Android > hands the print module every row the receipt printer prints, in its order, under the image`
- `apps/native-app/src/platform/hand-out-document-printout.test.ts > handOutDocumentPrintout on Android > removes the PDF the print module wrote once its bytes are read`
- `apps/native-app/src/platform/hand-out-document-printout.test.ts > handOutDocumentPrintout on Android > says the document was not handed out, and leaves no PDF behind, when $when`
- `apps/native-app/src/features/shared/use-hand-out-document.test.ts > says the document could not be shared when its PDF was not handed out, and hands it out again on the next press`
- `apps/native-app/src/features/shared/use-hand-out-document.test.ts > hands out one PDF of a document pressed twice while its PDF is being made`
