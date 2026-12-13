import {
  defaultReceiptPrinterCharset,
  type ReceiptPrinterCharset,
  receiptPrinterCharsets,
  toPrinterText,
} from "./escpos-charsets.ts"
import type { PrintSection } from "./escpos-encoder.ts"

export const CZECH_AND_SLOVAK_CAPITALS = "ÁÄČĎÉĚÍĹĽŇÓÔŔŘŠŤÚŮÝŽ"
export const CZECH_AND_SLOVAK_SMALL_LETTERS = "áäčďéěíĺľňóôŕřšťúůýž"
export const CZECH_PANGRAM = "Příliš žluťoučký kůň úpěl ďábelské ódy"
export const CHARSET_SAMPLE = "Příliš žluťoučký kůň"

const pragueDateTime = new Intl.DateTimeFormat("cs-CZ", {
  timeZone: "Europe/Prague",
  day: "numeric",
  month: "numeric",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
})

interface TestPageHeading {
  readonly appName: string
  readonly printedAt: Date
}

const lettersSection = (
  { appName, printedAt }: TestPageHeading,
  charset: ReceiptPrinterCharset
): PrintSection => ({
  charset,
  rows: [
    { type: "text", text: appName, align: "center", emphasis: true },
    {
      type: "text",
      text: pragueDateTime.format(printedAt),
      align: "center",
    },
    { type: "separator" },
    { type: "text", text: CZECH_AND_SLOVAK_CAPITALS, align: "left" },
    { type: "text", text: CZECH_AND_SLOVAK_SMALL_LETTERS, align: "left" },
    { type: "text", text: CZECH_PANGRAM, align: "left" },
    { type: "separator" },
  ],
})

export const receiptPrinterTestPage = ({
  charset,
  charsetNames,
  ...heading
}: TestPageHeading & {
  readonly charset: ReceiptPrinterCharset
  readonly charsetNames: Readonly<Record<ReceiptPrinterCharset, string>>
}): ReadonlyArray<PrintSection> => [
  lettersSection(heading, charset),
  ...receiptPrinterCharsets.map(
    (sampleCharset): PrintSection => ({
      charset: sampleCharset,
      rows: [
        {
          type: "text",
          text: toPrinterText(charsetNames[sampleCharset], "plain"),
          align: "left",
          emphasis: true,
        },
        { type: "text", text: CHARSET_SAMPLE, align: "left" },
      ],
    })
  ),
]

/**
 * A printer that draws its own letters (the NEXGO N92's, receipt-printer/0007)
 * has no characters to choose, so its test page is the letters alone.
 */
export const builtInPrinterTestPage = (
  heading: TestPageHeading
): ReadonlyArray<PrintSection> => [
  lettersSection(heading, defaultReceiptPrinterCharset),
]
