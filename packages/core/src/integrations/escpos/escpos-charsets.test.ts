import { describe, expect, it, test } from "vitest"
import {
  type ReceiptPrinterCharset,
  receiptPrinterCharsets,
  toPrinterBytes,
  toPrinterText,
} from "./escpos-charsets.ts"

const encode = (text: string, charset: ReceiptPrinterCharset) =>
  toPrinterBytes(toPrinterText(text, charset), charset)

const bytes = (hex: string) =>
  hex.split(" ").map((byte) => Number.parseInt(byte, 16))

const COMBINING_CARON = String.fromCharCode(0x30c)
const NO_BREAK_SPACE = String.fromCharCode(0xa0)
const NARROW_NO_BREAK_SPACE = String.fromCharCode(0x202f)
const VARIATION_SELECTOR_16 = String.fromCharCode(0xfe0f)

const capitals = "ÁÄČĎÉĚÍĹĽŇÓÔŔŘŠŤÚŮÝŽ"
const smallLetters = "áäčďéěíĺľňóôŕřšťúůýž"

describe("printer characters", () => {
  it("encodes the Czech and Slovak letters, § and ° to the Windows-1250 bytes the DIR-E58V printed", () => {
    expect(encode(capitals, "windows-1250")).toEqual(
      bytes("C1 C4 C8 CF C9 CC CD C5 BC D2 D3 D4 C0 D8 8A 8D DA D9 DD 8E")
    )
    expect(encode(smallLetters, "windows-1250")).toEqual(
      bytes("E1 E4 E8 EF E9 EC ED E5 BE F2 F3 F4 E0 F8 9A 9D FA F9 FD 9E")
    )
    expect(encode("§°", "windows-1250")).toEqual(bytes("A7 B0"))
    expect(encode("€", "windows-1250")).toEqual(bytes("80"))
  })

  it("encodes the Czech and Slovak letters, § and ° to the Latin 2 bytes of the Goojprt character table", () => {
    expect(encode(capitals, "cp852")).toEqual(
      bytes("B5 8E AC D2 90 B7 D6 91 95 D5 E0 E2 E8 FC E6 9B E9 DE ED A6")
    )
    expect(encode(smallLetters, "cp852")).toEqual(
      bytes("A0 84 9F D4 82 D8 A1 92 96 E5 A2 93 EA FD E7 9C A3 85 EC A7")
    )
    expect(encode("§°", "cp852")).toEqual(bytes("F5 F8"))
  })

  it("composes a letter written with a combining caron into one", () => {
    expect(encode(`c${COMBINING_CARON}`, "windows-1250")).toEqual(bytes("E8"))
    expect(encode(`c${COMBINING_CARON}`, "cp852")).toEqual(bytes("9F"))
  })

  it("prints Czech letters without their diacritics when the printer has none", () => {
    expect(toPrinterText("Příliš žluťoučký kůň", "plain")).toBe(
      "Prilis zlutoucky kun"
    )
  })

  it.each(receiptPrinterCharsets)(
    "prints m² and m³ as m2 and m3 on %s",
    (charset) => {
      expect(toPrinterText("m² m³", charset)).toBe("m2 m3")
    }
  )

  it("prints a letter the characters lack without its diacritics", () => {
    expect(toPrinterText("Łódź Ősz", "plain")).toBe("?odz Osz")
    expect(toPrinterText(`q${COMBINING_CARON}`, "windows-1250")).toBe("q")
  })

  it("prints € as EUR in Latin 2 and without diacritics", () => {
    expect(toPrinterText("12,50 €", "cp852")).toBe("12,50 EUR")
    expect(toPrinterText("12,50 €", "plain")).toBe("12,50 EUR")
  })

  test.each(receiptPrinterCharsets)("prints ☕ as ? in %s", (charset) => {
    expect(toPrinterText("Káva ☕", charset)).toBe(
      charset === "plain" ? "Kava ?" : "Káva ?"
    )
    expect(toPrinterText(`Káva ☕${VARIATION_SELECTOR_16}`, charset)).toBe(
      charset === "plain" ? "Kava ?" : "Káva ?"
    )
  })

  test.each(receiptPrinterCharsets)(
    "prints any space as a space in %s",
    (charset) => {
      expect(
        toPrinterText(
          `1${NO_BREAK_SPACE}234,50${NARROW_NO_BREAK_SPACE}Kč\t`,
          charset
        )
      ).toBe(charset === "plain" ? "1 234,50 Kc " : "1 234,50 Kč ")
    }
  )

  test.each(receiptPrinterCharsets)(
    "never hands a control character to the printer in %s",
    (charset) => {
      expect(encode("\u001B@\u001C.\u0000\u007F", charset)).toEqual(
        bytes("3F 40 3F 2E 3F 3F")
      )
    }
  )
})
