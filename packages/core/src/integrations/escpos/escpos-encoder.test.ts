import { describe, expect, it, test } from "vitest"
import type { PrintRow } from "../../modules/shared/print-rows.ts"
import {
  type ReceiptPrinterCharset,
  receiptPrinterCharsets,
  toPrinterBytes,
  toPrinterText,
} from "./escpos-charsets.ts"
import { encodePrint, wrapPrintLine } from "./escpos-encoder.ts"

const ESC = 0x1b
const GS = 0x1d
const LF = 0x0a
const leftPlain = [ESC, 0x61, 0, ESC, 0x45, 0]

const text = (value: string): PrintRow => ({
  type: "text",
  text: value,
  align: "left",
})

const encode = (value: string, charset: ReceiptPrinterCharset) =>
  toPrinterBytes(toPrinterText(value, charset), charset)

const print = (
  rows: ReadonlyArray<PrintRow>,
  charset: ReceiptPrinterCharset = "windows-1250"
) => Array.from(encodePrint([{ charset, rows }]))

const holds = (
  haystack: ReadonlyArray<number>,
  needle: ReadonlyArray<number>
): boolean =>
  haystack.some((_, start) =>
    needle.every((byte, offset) => haystack[start + offset] === byte)
  )

const feed = [LF, LF, LF, LF, LF]

describe("encodePrint", () => {
  it("wraps the 51-character item name at a space and loses no letter", () => {
    const name = "Domácí limonáda z bezového květu s mátou a citronem"
    expect(name).toHaveLength(51)
    expect(wrapPrintLine(name)).toEqual([
      "Domácí limonáda z bezového květu",
      "s mátou a citronem",
    ])
    expect(print([text(name)])).toEqual([
      ESC,
      0x40,
      ...leftPlain,
      ...encode("Domácí limonáda z bezového květu", "windows-1250"),
      LF,
      ...encode("s mátou a citronem", "windows-1250"),
      LF,
      ...feed,
    ])
  })

  it("breaks a word longer than a line inside the word", () => {
    expect(wrapPrintLine("x".repeat(40))).toEqual([
      "x".repeat(32),
      "x".repeat(8),
    ])
  })

  it("prints the first row whole, from its first letter", () => {
    expect(print([text("Kavárna u okna")])).toEqual([
      ESC,
      0x40,
      ...leftPlain,
      ...encode("Kavárna u okna", "windows-1250"),
      LF,
      ...feed,
    ])
  })

  it("prints a character the printer lacks as ?", () => {
    expect(print([text("Káva ☕")])).toEqual([
      ESC,
      0x40,
      ...leftPlain,
      ...encode("Káva ?", "windows-1250"),
      LF,
      ...feed,
    ])
  })

  it("prints a euro amount as EUR in Latin 2", () => {
    expect(print([text("12,50 €")], "cp852")).toEqual([
      ESC,
      0x40,
      ESC,
      0x74,
      18,
      ...leftPlain,
      ...encode("12,50 EUR", "cp852"),
      LF,
      ...feed,
    ])
  })

  it("ends a row of exactly 32 characters with one line feed before the next row", () => {
    const full = "1234567890".repeat(3).concat("12")
    expect(print([text(full), text("next")])).toEqual([
      ESC,
      0x40,
      ...leftPlain,
      ...encode(full, "windows-1250"),
      LF,
      ...leftPlain,
      ...encode("next", "windows-1250"),
      LF,
      ...feed,
    ])
  })

  it("aligns and emphasizes a row, and draws a separator across the line", () => {
    expect(
      print([
        { type: "text", text: "Total", align: "right", emphasis: true },
        { type: "separator" },
      ])
    ).toEqual([
      ESC,
      0x40,
      ESC,
      0x61,
      2,
      ESC,
      0x45,
      1,
      ...encode("Total", "windows-1250"),
      LF,
      ...leftPlain,
      ...Array.from({ length: 32 }, () => "-".charCodeAt(0)),
      LF,
      ...feed,
    ])
  })

  test.each(receiptPrinterCharsets)(
    "prints a large row at double height and in bold, and the plain row after it at neither, in %s",
    (charset) => {
      expect(
        holds(
          print(
            [
              {
                type: "text",
                text: "Kavárna U Lípy",
                align: "center",
                size: "large",
              },
              text("Lípa Gastro s.r.o."),
            ],
            charset
          ),
          [
            ESC,
            0x61,
            1,
            ESC,
            0x45,
            1,
            GS,
            0x21,
            0x01,
            ...encode("Kavárna U Lípy", charset),
            LF,
            GS,
            0x21,
            0x00,
            ...leftPlain,
            ...encode("Lípa Gastro s.r.o.", charset),
            LF,
          ]
        )
      ).toBe(true)
    }
  )

  test.each(receiptPrinterCharsets)("never sends FS . in %s", (charset) => {
    expect(
      holds(print([text("\u001C.\u001C. Káva")], charset), [0x1c, 0x2e])
    ).toBe(false)
  })

  test.each(receiptPrinterCharsets)(
    "sends ESC t only for Latin 2, in %s",
    (charset) => {
      expect(
        holds(print([text("Příliš žluťoučký kůň")], charset), [ESC, 0x74])
      ).toBe(charset === "cp852")
    }
  )
})

const band = (rows: number, paperRow: ReadonlyArray<number>) => [
  GS,
  0x76,
  0x30,
  0,
  48,
  0,
  rows,
  0,
  ...Array.from({ length: rows }, () => paperRow).flat(),
]

describe("encodePrint with an image", () => {
  test("prints an image of 50 dot rows as three bands of 48 bytes a row", () => {
    const allBlack = Array.from({ length: 48 }, () => 0xff)

    expect(
      print([
        {
          type: "image",
          raster: {
            width: 384,
            height: 50,
            dots: new Uint8Array(48 * 50).fill(0xff),
          },
        },
      ])
    ).toEqual([
      ESC,
      0x40,
      ...band(24, allBlack),
      ...band(24, allBlack),
      ...band(2, allBlack),
      ...feed,
    ])
  })

  test("centers a narrower image on the paper's 384 dots and goes on with the next row", () => {
    const eightDotsInTheMiddle = [
      ...Array.from({ length: 23 }, () => 0),
      0x0f,
      0xf0,
      ...Array.from({ length: 23 }, () => 0),
    ]

    expect(
      print([
        {
          type: "image",
          raster: { width: 8, height: 1, dots: Uint8Array.of(0xff) },
        },
        text("Kavárna U Lípy"),
      ])
    ).toEqual([
      ESC,
      0x40,
      ...band(1, eightDotsInTheMiddle),
      ...leftPlain,
      ...encode("Kavárna U Lípy", "windows-1250"),
      LF,
      ...feed,
    ])
  })
})
