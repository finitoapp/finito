import {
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

export const receiptPrinterTestPage = ({
  appName,
  printedAt,
  charset,
  charsetNames,
}: {
  readonly appName: string
  readonly printedAt: Date
  readonly charset: ReceiptPrinterCharset
  readonly charsetNames: Readonly<Record<ReceiptPrinterCharset, string>>
}): ReadonlyArray<PrintSection> => [
  {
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
  },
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
