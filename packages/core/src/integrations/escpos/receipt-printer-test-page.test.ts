import { describe, expect, it, test } from "vitest"
import { receiptPrinterCharsets, toPrinterText } from "./escpos-charsets.ts"
import { encodePrint, goojprtLatin2Switch } from "./escpos-encoder.ts"
import {
  builtInPrinterTestPage,
  CHARSET_SAMPLE,
  CZECH_AND_SLOVAK_CAPITALS,
  CZECH_AND_SLOVAK_SMALL_LETTERS,
  CZECH_PANGRAM,
  receiptPrinterTestPage,
} from "./receipt-printer-test-page.ts"

const charsetNames = {
  "windows-1250": "Windows-1250",
  cp852: "Latin 2",
  plain: "Čeština bez háčků",
} as const

const testPage = (charset: (typeof receiptPrinterCharsets)[number]) =>
  receiptPrinterTestPage({
    appName: "Finito",
    printedAt: new Date("2026-11-26T16:05:00Z"),
    charset,
    charsetNames,
  })

const holds = (haystack: Uint8Array, needle: Uint8Array): boolean =>
  haystack.some((_, start) =>
    needle.every((byte, offset) => haystack[start + offset] === byte)
  )

describe("receiptPrinterTestPage", () => {
  it("prints the app, the time in Prague and every letter in the chosen characters", () => {
    const [chosen] = testPage("windows-1250")
    expect(chosen?.charset).toBe("windows-1250")
    expect(chosen?.rows).toEqual([
      { type: "text", text: "Finito", align: "center", emphasis: true },
      { type: "text", text: "26. 11. 2026 17:05", align: "center" },
      { type: "separator" },
      { type: "text", text: CZECH_AND_SLOVAK_CAPITALS, align: "left" },
      { type: "text", text: CZECH_AND_SLOVAK_SMALL_LETTERS, align: "left" },
      { type: "text", text: CZECH_PANGRAM, align: "left" },
      { type: "separator" },
    ])
  })

  it("prints one sample line per option, each labeled without diacritics", () => {
    const samples = testPage("cp852").slice(1)
    expect(samples).toEqual(
      receiptPrinterCharsets.map((charset) => ({
        charset,
        rows: [
          {
            type: "text",
            text: toPrinterText(charsetNames[charset], "plain"),
            align: "left",
            emphasis: true,
          },
          { type: "text", text: CHARSET_SAMPLE, align: "left" },
        ],
      }))
    )
    expect(samples.at(-1)?.rows[0]).toMatchObject({ text: "Cestina bez hacku" })
  })

  it("prints one sample with diacritics on a built-in printer, no characters to choose from", () => {
    const [chosen] = testPage("windows-1250")
    expect(
      builtInPrinterTestPage({
        appName: "Finito",
        printedAt: new Date("2026-11-26T16:05:00Z"),
      })
    ).toEqual([{ charset: "windows-1250", rows: chosen?.rows }])
  })

  it("is exactly the Goojprt Latin 2 switch captured in #278", () => {
    expect(Array.from(goojprtLatin2Switch)).toEqual([
      0x1b, 0x23, 0x23, 0x53, 0x4c, 0x41, 0x4e, 0x12,
    ])
  })

  test.each(receiptPrinterCharsets)(
    "holds no Goojprt switch with %s chosen",
    (charset) => {
      expect(holds(encodePrint(testPage(charset)), goojprtLatin2Switch)).toBe(
        false
      )
    }
  )

  test.each(receiptPrinterCharsets)(
    "holds no Goojprt switch in a print whose text spells it, in %s",
    (charset) => {
      const spelled = String.fromCharCode(...goojprtLatin2Switch)
      expect(
        holds(
          encodePrint([
            { charset, rows: [{ type: "text", text: spelled, align: "left" }] },
          ]),
          goojprtLatin2Switch
        )
      ).toBe(false)
    }
  )
})
