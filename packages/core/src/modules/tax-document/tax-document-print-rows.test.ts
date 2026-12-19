import { describe, expect, test } from "vitest"

import {
  receiptPrinterCharsets,
  toPrinterText,
} from "../../integrations/escpos/escpos-charsets.ts"
import { RECEIPT_LINE_WIDTH } from "../../integrations/escpos/escpos-encoder.ts"
import {
  testCorrectiveDocumentContent,
  testDocumentContent,
  testNonPayerDocumentContent,
} from "../../testing/tax-documents.ts"
import type { PrintRaster } from "../shared/print-raster.ts"
import type { PrintRow } from "../shared/print-rows.ts"
import { documentPrintRows } from "./tax-document-print-rows.ts"
import type { DocumentLine, TaxDocumentContent } from "./tax-document-types.ts"
import type { DocumentEet } from "./tax-document-utils.ts"

const asPrinted = (row: PrintRow): string => {
  if (row.type === "image") {
    return `[image ${row.raster.width} x ${row.raster.height}]`
  }
  if (row.type === "separator") return "-".repeat(RECEIPT_LINE_WIDTH)
  return row.align === "center"
    ? " ".repeat(Math.floor((RECEIPT_LINE_WIDTH - row.text.length) / 2)) +
        row.text
    : row.text
}

const noEet: DocumentEet = { type: "none" }
const confirmed = (pok: string): DocumentEet => ({ type: "confirmed", pok })

const printed = (
  document: TaxDocumentContent,
  eet: DocumentEet = noEet,
  accountImage: PrintRaster | null = null
) => documentPrintRows(document, eet, accountImage).map(asPrinted).join("\n")

const weightOf = (row: PrintRow): "plain" | "strong" | "large" => {
  if (row.type !== "text") {
    return "plain"
  }
  if (row.size === "large") {
    return "large"
  }
  return row.emphasis === true ? "strong" : "plain"
}

const rowsThatStandOut = (
  document: TaxDocumentContent,
  eet: DocumentEet = noEet
) =>
  documentPrintRows(document, eet, null)
    .filter((row) => weightOf(row) !== "plain")
    .map((row) => ({ weight: weightOf(row), row: asPrinted(row) }))

const seller = {
  publicName: "Kavárna U Lípy",
  legalName: "Lípa Gastro s.r.o.",
  legalNameAddition: null,
  address: { addressLine: "Dlouhá 12", city: "Praha 1", postalCode: "110 00" },
  establishmentAddress: null,
  registrationNumber: "25596641",
  vatNumber: "CZ25596641",
  registerEntry: "C 123456 vedená u Městského soudu v Praze",
}

const line = (
  name: string,
  quantity: number,
  amount: number,
  ratePercentage: number | null,
  discount = 0,
  unitAmount = Math.round(amount / quantity)
): DocumentLine => ({
  itemId: name,
  catalogItemId: null,
  name,
  quantity,
  unitAmount,
  amount,
  discount,
  ratePercentage,
  rateName: ratePercentage === null ? null : "Sazba",
})

const recapRow = (
  ratePercentage: number,
  base: number,
  tax: number,
  total: number
) => ({ ratePercentage, rateName: "Sazba", base, tax, total })

const paidByTransferTheNextDay = testDocumentContent({
  seller: {
    ...seller,
    establishmentAddress: {
      addressLine: "Náměstí 3",
      city: "Brno",
      postalCode: "602 00",
    },
  },
  suppliedOn: "2027-03-14",
  tip: 1_000,
  paid: 16_500,
  paymentMethod: "transfer",
})

const paidInCash = testDocumentContent({
  seller,
  number: "K7QM-2027-000039",
  issuedOn: "2027-03-14",
  issuedAtTime: "12:31",
  lines: [
    line("Polévka dne s domácím chlebem a máslem", 1, 7_890, 1200),
    line("Espresso", 2, 13_000, 2100, -1_300),
    line("Kniha", 1, 30_000, 0),
  ],
  recap: [
    recapRow(2100, 9_669, 2_031, 11_700),
    recapRow(1200, 7_045, 845, 7_890),
    recapRow(0, 30_000, 0, 30_000),
  ],
  goodsTotal: 49_590,
  rounding: 10,
  tip: 1_000,
  paid: 50_600,
  paymentMethod: "cash",
})

const nonPayersReceipt = testNonPayerDocumentContent({
  seller: {
    ...seller,
    legalName: "Jana Lípová",
    vatNumber: null,
    registerEntry: "Fyzická osoba zapsaná v živnostenském rejstříku",
  },
  number: "M3T8-2027-000017",
  issuedOn: "2027-03-14",
  issuedAtTime: "18:42",
  lines: [line("Espresso", 1, 6_500, null)],
  goodsTotal: 6_500,
  paid: 6_500,
  paymentMethod: "cash",
})

const dinnerWithItsBuyer = testDocumentContent({
  kind: "fullTaxDocument",
  seller,
  number: "K7QM-2027-000040",
  issuedOn: "2027-03-14",
  issuedAtTime: "22:10",
  buyer: {
    name: "Firma a.s.",
    address: "Dlouhá 1, 110 00 Praha 1",
    vatNumber: "CZ12345678",
  },
  lines: [
    {
      ...line("Degustační menu", 8, 1_240_000, 2100),
      unitAmountWithoutVat: 128_099,
    },
  ],
  recap: [recapRow(2100, 1_024_793, 215_207, 1_240_000)],
  goodsTotal: 1_240_000,
  paid: 1_240_000,
  paymentMethod: "card",
})

const dinnerWithWaterAndABook = testDocumentContent({
  ...dinnerWithItsBuyer,
  lines: [
    ...dinnerWithItsBuyer.lines,
    {
      ...line("Minerální voda", 4, 24_000, 1200),
      unitAmountWithoutVat: 5_357,
    },
    { ...line("Kniha", 1, 30_000, 0), unitAmountWithoutVat: 30_000 },
  ],
  recap: [
    recapRow(2100, 1_024_793, 215_207, 1_240_000),
    recapRow(1200, 21_429, 2_571, 24_000),
    recapRow(0, 30_000, 0, 30_000),
  ],
  goodsTotal: 1_294_000,
  paid: 1_294_000,
})

const partyWithoutABuyer = testDocumentContent({
  kind: "receiptWithoutBuyer",
  seller,
  number: "K7QM-2027-000041",
  issuedOn: "2027-03-14",
  issuedAtTime: "23:10",
  // Keeps the rate and recap for the records, and prints neither (tax-document/0033).
  lines: [line("Svatební menu", 20, 2_500_000, 2100)],
  recap: [recapRow(2100, 2_066_116, 433_884, 2_500_000)],
  goodsTotal: 2_500_000,
  paid: 2_500_000,
  paymentMethod: "card",
})

const partyWithItsBuyerAfterTheReceipt = testDocumentContent({
  ...partyWithoutABuyer,
  kind: "fullTaxDocument",
  number: "K7QM-2027-000047",
  replacedNumber: partyWithoutABuyer.number,
  issuedOn: "2027-03-20",
  issuedAtTime: "10:05",
  suppliedOn: "2027-03-14",
  buyer: dinnerWithItsBuyer.buyer,
  lines: [
    {
      ...line("Svatební menu", 20, 2_500_000, 2100),
      unitAmountWithoutVat: 103_306,
    },
  ],
  recap: [recapRow(2100, 2_066_116, 433_884, 2_500_000)],
})

const croissantRefunded = testCorrectiveDocumentContent({
  seller,
  number: "K7QM-2027-000045",
  originalNumber: "K7QM-2027-000042",
  issuedOn: "2027-03-16",
  issuedAtTime: "10:12",
  correctedOn: "2027-03-16",
  lines: [line("Croissant", -1, -4_500, 1200)],
  recap: [recapRow(1200, -4_018, -482, -4_500)],
  total: -4_500,
  refundMethod: "cash",
})

const partOfTheDinnerRefunded = testCorrectiveDocumentContent({
  seller,
  number: "K7QM-2027-000046",
  originalNumber: "K7QM-2027-000040",
  issuedOn: "2027-03-16",
  issuedAtTime: "11:40",
  correctedOn: "2027-03-16",
  buyer: dinnerWithItsBuyer.buyer,
  corrects: "partOfPayment",
  lines: [],
  recap: [recapRow(2100, -100_000, -21_000, -121_000)],
  total: -121_000,
  refundMethod: "card",
})

const nonPayersEspressoRefunded = testCorrectiveDocumentContent({
  kind: "refundReceipt",
  seller: nonPayersReceipt.seller,
  number: "M3T8-2027-000019",
  originalNumber: "M3T8-2027-000017",
  issuedOn: "2027-03-16",
  issuedAtTime: "09:15",
  correctedOn: "2027-03-16",
  lines: [line("Espresso", -1, -6_500, null)],
  recap: [],
  total: -6_500,
  refundMethod: "cash",
})

const duplicateCancelled = testCorrectiveDocumentContent({
  seller,
  number: "B2XR-2027-000008",
  originalNumber: "B2XR-2027-000007",
  issuedOn: "2027-03-16",
  issuedAtTime: "12:05",
  correctedOn: "2027-03-16",
  reason: "duplicate",
  lines: [
    line("Espresso", -1, -6_500, 2100),
    line("Croissant", -2, -9_000, 1200),
  ],
  recap: [
    recapRow(2100, -5_372, -1_128, -6_500),
    recapRow(1200, -8_036, -964, -9_000),
  ],
  total: -15_500,
  refundMethod: null,
  cancelledDocument: {
    suppliedOn: "2027-03-15",
    rounding: 0,
    tip: -2_000,
    overpayment: 0,
  },
})

const tiramisuLineRefunded = testCorrectiveDocumentContent({
  seller,
  number: "K7QM-2027-000049",
  originalNumber: "K7QM-2027-000047",
  issuedOn: "2027-03-16",
  issuedAtTime: "11:05",
  correctedOn: "2027-03-16",
  corrects: "linesAndPartOfPayment",
  lines: [{ ...line("Tiramisu", -1, -5_000, 1200, 0, 20_000), partOf: 40_000 }],
  recap: [
    recapRow(2100, -12_397, -2_603, -15_000),
    recapRow(1200, -4_464, -536, -5_000),
  ],
  total: -20_000,
  refundMethod: "other",
})

const corrections = [
  croissantRefunded,
  partOfTheDinnerRefunded,
  nonPayersEspressoRefunded,
  duplicateCancelled,
  tiramisuLineRefunded,
]

const pizzaAndPartOfTheTiramisu = testDocumentContent({
  seller,
  number: "K7QM-2027-000047",
  issuedOn: "2027-03-15",
  issuedAtTime: "20:40",
  lines: [
    line("Pizza", 1, 25_000, 2100),
    { ...line("Tiramisu", 2, 5_000, 1200, 0, 20_000), partOf: 40_000 },
  ],
  recap: [
    recapRow(2100, 20_661, 4_339, 25_000),
    recapRow(1200, 4_464, 536, 5_000),
  ],
  goodsTotal: 30_000,
  paid: 30_000,
  paymentMethod: "transfer",
})

const partOfTheTastingMenu = testDocumentContent({
  seller,
  number: "K7QM-2027-000048",
  issuedOn: "2027-03-15",
  issuedAtTime: "22:15",
  lines: [
    {
      ...line("Degustační menu", 8, 125_000, 2100, 0, 155_000),
      partOf: 1_240_000,
    },
  ],
  recap: [recapRow(2100, 103_306, 21_694, 125_000)],
  goodsTotal: 125_000,
  paid: 125_000,
  paymentMethod: "transfer",
})

const partOfTheDinnerWithItsBuyer = testDocumentContent({
  ...dinnerWithItsBuyer,
  number: "K7QM-2027-000050",
  lines: [
    {
      ...line("Degustační menu", 8, 1_100_000, 2100, 0, 155_000),
      unitAmountWithoutVat: 128_099,
      partOf: 1_240_000,
    },
  ],
  recap: [recapRow(2100, 909_091, 190_909, 1_100_000)],
  goodsTotal: 1_100_000,
  paid: 1_100_000,
  paymentMethod: "transfer",
})

const partOfThePartyWithoutABuyer = testDocumentContent({
  ...partyWithoutABuyer,
  number: "K7QM-2027-000051",
  lines: [
    {
      ...line("Svatební menu", 20, 1_100_000, null, 0, 125_000),
      partOf: 2_500_000,
    },
  ],
  goodsTotal: 1_100_000,
  paid: 1_100_000,
  paymentMethod: "transfer",
})

const partWiderThanTheRow = testDocumentContent({
  ...dinnerWithItsBuyer,
  number: "K7QM-2027-000052",
  lines: [
    {
      ...line("Svatební hostina", 100, 123_456_789, 2100, 0, 12_345_679),
      unitAmountWithoutVat: 10_203_040,
      partOf: 1_234_567_890,
    },
  ],
  recap: [recapRow(2100, 102_030_404, 21_426_385, 123_456_789)],
  goodsTotal: 123_456_789,
  paid: 123_456_789,
  paymentMethod: "transfer",
})

const partOfTheBanquetCorrected = testCorrectiveDocumentContent({
  seller,
  number: "K7QM-2027-000053",
  originalNumber: "K7QM-2027-000052",
  issuedOn: "2027-03-16",
  issuedAtTime: "12:20",
  correctedOn: "2027-03-16",
  buyer: dinnerWithItsBuyer.buyer,
  lines: [
    {
      ...line("Banket", -1, -12_500_000, 2100, 0, 1_550_000),
      partOf: 124_000_000,
    },
  ],
  recap: [recapRow(2100, -10_330_579, -2_169_421, -12_500_000)],
  total: -12_500_000,
  refundMethod: "other",
})

const thanksAndWiFi =
  "Děkujeme za návštěvu a těšíme se na vás zase brzy!\nWi-Fi: KavarnaULipy, heslo: espresso2027"

const paidInCashWithAFooter = testDocumentContent({
  ...paidInCash,
  footer: thanksAndWiFi,
})

const croissantRefundedWithAFooter = testCorrectiveDocumentContent({
  ...croissantRefunded,
  footer: thanksAndWiFi,
})

const samples = [
  paidByTransferTheNextDay,
  paidInCashWithAFooter,
  croissantRefundedWithAFooter,
  paidInCash,
  nonPayersReceipt,
  dinnerWithItsBuyer,
  dinnerWithWaterAndABook,
  partyWithoutABuyer,
  partyWithItsBuyerAfterTheReceipt,
  pizzaAndPartOfTheTiramisu,
  partOfTheTastingMenu,
  partOfTheDinnerWithItsBuyer,
  partOfThePartyWithoutABuyer,
  partWiderThanTheRow,
  partOfTheBanquetCorrected,
  ...corrections,
]

const logo: PrintRaster = {
  width: 200,
  height: 100,
  dots: new Uint8Array(25 * 100).fill(0b10101010),
}

const replacedLogo: PrintRaster = {
  width: 96,
  height: 48,
  dots: new Uint8Array(12 * 48).fill(0b11110000),
}

describe("documentPrintRows", () => {
  test("a VAT payer's document paid by transfer the day after, with a tip and its EET code", () => {
    expect(
      printed(
        paidByTransferTheNextDay,
        confirmed("b3a09b52-7c87-4014-a496-4c7a53cf9125-03")
      )
    ).toBe(`         Kavárna U Lípy
       Lípa Gastro s.r.o.
   Dlouhá 12, 110 00 Praha 1
         IČO: 25596641
        DIČ: CZ25596641
  C 123456 vedená u Městského
         soudu v Praze
 Provozovna: Náměstí 3, 602 00
              Brno
--------------------------------
       Doklad o zaplacení
   Zjednodušený daňový doklad
Číslo: K7QM-2027-000042
Vystaveno: 15. 3. 2027 9:05
DUZP: 14. 3. 2027
--------------------------------
Espresso
  1 x 65,00  DPH 21 %      65,00
Croissant
  2 x 45,00  DPH 12 %      90,00
--------------------------------
Sazba   Základ      DPH   Celkem
21 %     53,72    11,28    65,00
12 %     80,36     9,64    90,00
--------------------------------
Celkem                 155,00 Kč
Spropitné               10,00 Kč
Zaplaceno              165,00 Kč
Platba: převodem
--------------------------------
EET POK:
b3a09b52-7c87-4014-a496-
4c7a53cf9125-03`)
  })

  test("the same kind paid in cash, with a long name, a discount, an exempt line, the rounding and a tip", () => {
    expect(printed(paidInCash)).toBe(`         Kavárna U Lípy
       Lípa Gastro s.r.o.
   Dlouhá 12, 110 00 Praha 1
         IČO: 25596641
        DIČ: CZ25596641
  C 123456 vedená u Městského
         soudu v Praze
--------------------------------
       Doklad o zaplacení
   Zjednodušený daňový doklad
Číslo: K7QM-2027-000039
Vystaveno: 14. 3. 2027 12:31
--------------------------------
Polévka dne s domácím chlebem a
máslem
  1 x 78,90  DPH 12 %      78,90
Espresso
  2 x 65,00  DPH 21 %     130,00
  Sleva                   -13,00
Kniha
  1 x 300,00              300,00
  osvobozeno od DPH
--------------------------------
Sazba   Základ      DPH   Celkem
21 %     96,69    20,31   117,00
12 %     70,45     8,45    78,90
Osvobozeno od DPH         300,00
--------------------------------
Celkem                 495,90 Kč
Zaokrouhlení             0,10 Kč
Spropitné               10,00 Kč
Zaplaceno              506,00 Kč
Platba: hotově`)
  })

  test("a non-payer's receipt", () => {
    expect(printed(nonPayersReceipt)).toBe(`         Kavárna U Lípy
          Jana Lípová
   Dlouhá 12, 110 00 Praha 1
         IČO: 25596641
          Neplátce DPH
     Fyzická osoba zapsaná
   v živnostenském rejstříku
--------------------------------
       Doklad o zaplacení
Číslo: M3T8-2027-000017
Vystaveno: 14. 3. 2027 18:42
--------------------------------
Espresso
  1 x 65,00                65,00
--------------------------------
Celkem                  65,00 Kč
Zaplaceno               65,00 Kč
Platba: hotově`)
  })

  test("a VAT payer's full tax document names its buyer below the dates and each line's unit price without VAT", () => {
    expect(printed(dinnerWithItsBuyer)).toBe(`         Kavárna U Lípy
       Lípa Gastro s.r.o.
   Dlouhá 12, 110 00 Praha 1
         IČO: 25596641
        DIČ: CZ25596641
  C 123456 vedená u Městského
         soudu v Praze
--------------------------------
       Doklad o zaplacení
         Daňový doklad
Číslo: K7QM-2027-000040
Vystaveno: 14. 3. 2027 22:10
--------------------------------
Odběratel:
Firma a.s.
Dlouhá 1, 110 00 Praha 1
DIČ: CZ12345678
--------------------------------
Degustační menu
  8 x 1 550,00  DPH 21 %
                       12 400,00
  bez DPH 1 280,99 za kus
--------------------------------
DPH 21 %
  Základ               10 247,93
  DPH                   2 152,07
  Celkem               12 400,00
--------------------------------
Celkem              12 400,00 Kč
Zaplaceno           12 400,00 Kč
Platba: kartou`)
  })

  test("a VAT payer's receipt without a buyer keeps the seller, says it is not a tax document and states no VAT", () => {
    expect(printed(partyWithoutABuyer)).toBe(`         Kavárna U Lípy
       Lípa Gastro s.r.o.
   Dlouhá 12, 110 00 Praha 1
         IČO: 25596641
        DIČ: CZ25596641
  C 123456 vedená u Městského
         soudu v Praze
--------------------------------
       Doklad o zaplacení
     Není daňovým dokladem
Číslo: K7QM-2027-000041
Vystaveno: 14. 3. 2027 23:10
--------------------------------
Svatební menu
  20 x 1 250,00        25 000,00
--------------------------------
Celkem              25 000,00 Kč
Zaplaceno           25 000,00 Kč
Platba: kartou`)
  })

  test("a tax document issued six days after a receipt without a buyer names the receipt under its number and the day of the payment as DUZP", () => {
    expect(
      printed(partyWithItsBuyerAfterTheReceipt)
    ).toBe(`         Kavárna U Lípy
       Lípa Gastro s.r.o.
   Dlouhá 12, 110 00 Praha 1
         IČO: 25596641
        DIČ: CZ25596641
  C 123456 vedená u Městského
         soudu v Praze
--------------------------------
       Doklad o zaplacení
         Daňový doklad
Číslo: K7QM-2027-000047
Nahrazuje: K7QM-2027-000041
Vystaveno: 20. 3. 2027 10:05
DUZP: 14. 3. 2027
--------------------------------
Odběratel:
Firma a.s.
Dlouhá 1, 110 00 Praha 1
DIČ: CZ12345678
--------------------------------
Svatební menu
  20 x 1 250,00  DPH 21 %
                       25 000,00
  bez DPH 1 033,06 za kus
--------------------------------
DPH 21 %
  Základ               20 661,16
  DPH                   4 338,84
  Celkem               25 000,00
--------------------------------
Celkem              25 000,00 Kč
Zaplaceno           25 000,00 Kč
Platba: kartou`)
  })

  test("a tax document issued on the day of the payment names the receipt and holds no DUZP", () => {
    const rows = printed({
      ...partyWithItsBuyerAfterTheReceipt,
      issuedOn: "2027-03-14",
      issuedAtTime: "23:40",
      suppliedOn: null,
    })

    expect(rows).toContain(
      "Číslo: K7QM-2027-000047\nNahrazuje: K7QM-2027-000041\nVystaveno: 14. 3. 2027 23:40\n-----"
    )
    expect(rows).not.toContain("DUZP")
  })

  test("a full tax document lists each line's unit price without VAT at its own rate, an exempt line included, above a recap per rate", () => {
    expect(printed(dinnerWithWaterAndABook)).toBe(`         Kavárna U Lípy
       Lípa Gastro s.r.o.
   Dlouhá 12, 110 00 Praha 1
         IČO: 25596641
        DIČ: CZ25596641
  C 123456 vedená u Městského
         soudu v Praze
--------------------------------
       Doklad o zaplacení
         Daňový doklad
Číslo: K7QM-2027-000040
Vystaveno: 14. 3. 2027 22:10
--------------------------------
Odběratel:
Firma a.s.
Dlouhá 1, 110 00 Praha 1
DIČ: CZ12345678
--------------------------------
Degustační menu
  8 x 1 550,00  DPH 21 %
                       12 400,00
  bez DPH 1 280,99 za kus
Minerální voda
  4 x 60,00  DPH 12 %     240,00
  bez DPH 53,57 za kus
Kniha
  1 x 300,00              300,00
  bez DPH 300,00 za kus
  osvobozeno od DPH
--------------------------------
DPH 21 %
  Základ               10 247,93
  DPH                   2 152,07
  Celkem               12 400,00
DPH 12 %
  Základ                  214,29
  DPH                      25,71
  Celkem                  240,00
Osvobozeno od DPH         300,00
--------------------------------
Celkem              12 940,00 Kč
Zaplaceno           12 940,00 Kč
Platba: kartou`)
  })

  test("a discount on a full tax document prints including VAT, below the unit price without VAT", () => {
    expect(
      printed(
        testDocumentContent({
          ...dinnerWithItsBuyer,
          lines: [
            {
              ...line("Degustační menu", 8, 1_240_000, 2100, -124_000),
              unitAmountWithoutVat: 128_099,
            },
          ],
          recap: [recapRow(2100, 922_314, 193_686, 1_116_000)],
          goodsTotal: 1_116_000,
          paid: 1_116_000,
        })
      )
    ).toContain(`Degustační menu
  8 x 1 550,00  DPH 21 %
                       12 400,00
  bez DPH 1 280,99 za kus
  Sleva                -1 240,00
--------------------------------`)
  })

  test("the business and the total of both kinds above 10 000 Kč print large, and their heading and Není daňovým dokladem strong", () => {
    expect(rowsThatStandOut(dinnerWithItsBuyer)).toEqual([
      { weight: "large", row: "         Kavárna U Lípy" },
      { weight: "strong", row: "       Doklad o zaplacení" },
      { weight: "strong", row: "         Daňový doklad" },
      { weight: "large", row: "Celkem              12 400,00 Kč" },
    ])
    expect(rowsThatStandOut(partyWithoutABuyer)).toEqual([
      { weight: "large", row: "         Kavárna U Lípy" },
      { weight: "strong", row: "       Doklad o zaplacení" },
      { weight: "strong", row: "     Není daňovým dokladem" },
      { weight: "large", row: "Celkem              25 000,00 Kč" },
    ])
  })

  test("the business and the total of each sample print large and its heading strong, and every other row plain", () => {
    expect(
      rowsThatStandOut(
        paidByTransferTheNextDay,
        confirmed("b3a09b52-7c87-4014-a496-4c7a53cf9125-03")
      )
    ).toEqual([
      { weight: "large", row: "         Kavárna U Lípy" },
      { weight: "strong", row: "       Doklad o zaplacení" },
      { weight: "strong", row: "   Zjednodušený daňový doklad" },
      { weight: "large", row: "Celkem                 155,00 Kč" },
    ])
    expect(rowsThatStandOut(paidInCash)).toEqual([
      { weight: "large", row: "         Kavárna U Lípy" },
      { weight: "strong", row: "       Doklad o zaplacení" },
      { weight: "strong", row: "   Zjednodušený daňový doklad" },
      { weight: "large", row: "Celkem                 495,90 Kč" },
    ])
    expect(rowsThatStandOut(nonPayersReceipt)).toEqual([
      { weight: "large", row: "         Kavárna U Lípy" },
      { weight: "strong", row: "       Doklad o zaplacení" },
      { weight: "large", row: "Celkem                  65,00 Kč" },
    ])
  })

  test("a business name of 40 characters prints large on both rows it wraps onto", () => {
    const publicName = "Kavárna a cukrárna U Lípy v Dlouhé ulici"
    expect(publicName).toHaveLength(40)

    expect(
      rowsThatStandOut(
        testDocumentContent({ seller: { ...seller, publicName } })
      )
    ).toEqual([
      { weight: "large", row: "   Kavárna a cukrárna U Lípy" },
      { weight: "large", row: "         v Dlouhé ulici" },
      { weight: "strong", row: "       Doklad o zaplacení" },
      { weight: "strong", row: "   Zjednodušený daňový doklad" },
      { weight: "large", row: "Celkem                 155,00 Kč" },
    ])
  })

  test("keeps two one-letter words in a row with the word after them", () => {
    const publicName = "Kavárna a cukrárna U Lípy a v Dlouhé"

    expect(
      rowsThatStandOut(
        testDocumentContent({ seller: { ...seller, publicName } })
      ).slice(0, 2)
    ).toEqual([
      { weight: "large", row: "   Kavárna a cukrárna U Lípy" },
      { weight: "large", row: "           a v Dlouhé" },
    ])
  })

  test("a business without a public name prints its legal name large", () => {
    expect(
      rowsThatStandOut(
        testDocumentContent({ seller: { ...seller, publicName: null } })
      )
    ).toEqual([
      { weight: "large", row: "       Lípa Gastro s.r.o." },
      { weight: "strong", row: "       Doklad o zaplacení" },
      { weight: "strong", row: "   Zjednodušený daňový doklad" },
      { weight: "large", row: "Celkem                 155,00 Kč" },
    ])
  })

  test("wraps a 50-character name onto a second row and keeps its price whole on the right", () => {
    const name = "Domácí hovězí vývar s játrovými knedlíčky a nudlem"
    expect(name).toHaveLength(50)

    expect(
      printed(testDocumentContent({ lines: [line(name, 1, 8_900, 1200)] }))
    ).toContain(`Domácí hovězí vývar s játrovými
knedlíčky a nudlem
  1 x 89,00  DPH 12 %      89,00`)
  })

  test("moves an amount that does not fit beside its line to a row of its own, right-aligned", () => {
    expect(
      printed(
        testDocumentContent({ lines: [line("Víno", 12, 1_500_000, 2100)] })
      )
    ).toContain(`Víno
  12 x 1 250,00  DPH 21 %
                       15 000,00`)
  })

  test("prints the unit price the item was sold at, not the amount divided by a weighed quantity", () => {
    expect(
      printed(
        testDocumentContent({
          lines: [line("Sýr", 0.333, 9_987, 2100, 0, 29_990)],
        })
      )
    ).toContain(`Sýr
  0,333 x 299,90  DPH 21 % 99,87`)
  })

  test("prints a quantity with the unit it was sold in, and pieces without one", () => {
    const rows = printed(
      testDocumentContent({
        lines: [
          {
            ...line("Kamenivo 4/8", 2.35, 122_200, 2100, 0, 52_000),
            unit: "TNE",
          },
          line("Pytel", 3, 3_000, 2100),
        ],
      })
    )

    expect(rows).toContain(`Kamenivo 4/8
  2,35 t x 520,00  DPH 21 %
                        1 222,00
Pytel
  3 x 10,00  DPH 21 %      30,00`)
  })

  test("prints no table head above a recap that holds exempt lines alone", () => {
    const rows = printed(
      testDocumentContent({
        lines: [line("Kniha", 1, 30_000, 0)],
        recap: [recapRow(0, 30_000, 0, 30_000)],
      })
    )

    expect(rows).toContain("Osvobozeno od DPH         300,00")
    expect(rows).not.toContain("Sazba")
  })

  test("lays a recap with a figure of 10 000,00 or more out as labeled rows, one figure per row", () => {
    expect(
      printed(
        testDocumentContent({
          recap: [
            recapRow(2100, 1_024_793, 215_207, 1_240_000),
            recapRow(1200, 8_036, 964, 9_000),
            recapRow(0, 30_000, 0, 30_000),
          ],
        })
      )
    ).toContain(`--------------------------------
DPH 21 %
  Základ               10 247,93
  DPH                   2 152,07
  Celkem               12 400,00
DPH 12 %
  Základ                   80,36
  DPH                       9,64
  Celkem                   90,00
Osvobozeno od DPH         300,00
--------------------------------`)
  })

  test("lays a recap with the figure -1 000,00 out as labeled rows", () => {
    expect(
      printed(
        testDocumentContent({
          recap: [recapRow(2100, -82_645, -17_355, -100_000)],
        })
      )
    ).toContain(`DPH 21 %
  Základ                 -826,45
  DPH                    -173,55
  Celkem               -1 000,00`)
  })

  test("shows money above the goods as Přeplatek between the total and Zaplaceno", () => {
    expect(
      printed(
        testDocumentContent({
          overpayment: 4_500,
          paid: 20_000,
          paymentMethod: "transfer",
        })
      )
    ).toContain(`Celkem                 155,00 Kč
Přeplatek               45,00 Kč
Zaplaceno              200,00 Kč
Platba: převodem`)
  })

  test("prints a keypad sale as one line of goods and services", () => {
    expect(
      printed(
        testDocumentContent({
          lines: [{ ...line("Zboží a služby", 1, 12_000, 2100), itemId: null }],
          recap: [recapRow(2100, 9_917, 2_083, 12_000)],
          goodsTotal: 12_000,
          paid: 12_000,
        })
      )
    ).toContain(`Zboží a služby
  1 x 120,00  DPH 21 %    120,00
--------------------------------
Sazba   Základ      DPH   Celkem
21 %     99,17    20,83   120,00`)
  })

  test("a part of a line on a full tax document names its buyer and keeps the line's unit price without VAT under the part", () => {
    expect(printed(partOfTheDinnerWithItsBuyer)).toBe(`         Kavárna U Lípy
       Lípa Gastro s.r.o.
   Dlouhá 12, 110 00 Praha 1
         IČO: 25596641
        DIČ: CZ25596641
  C 123456 vedená u Městského
         soudu v Praze
--------------------------------
       Doklad o zaplacení
         Daňový doklad
Číslo: K7QM-2027-000050
Vystaveno: 14. 3. 2027 22:10
--------------------------------
Odběratel:
Firma a.s.
Dlouhá 1, 110 00 Praha 1
DIČ: CZ12345678
--------------------------------
Degustační menu
  část 11 000,00 z 12 400,00
  DPH 21 %             11 000,00
  bez DPH 1 280,99 za kus
--------------------------------
DPH 21 %
  Základ                9 090,91
  DPH                   1 909,09
  Celkem               11 000,00
--------------------------------
Celkem              11 000,00 Kč
Zaplaceno           11 000,00 Kč
Platba: převodem`)
  })

  test("a part of a line on a receipt without a buyer states no rate, with the amount on a row of its own", () => {
    expect(printed(partOfThePartyWithoutABuyer)).toBe(`         Kavárna U Lípy
       Lípa Gastro s.r.o.
   Dlouhá 12, 110 00 Praha 1
         IČO: 25596641
        DIČ: CZ25596641
  C 123456 vedená u Městského
         soudu v Praze
--------------------------------
       Doklad o zaplacení
     Není daňovým dokladem
Číslo: K7QM-2027-000051
Vystaveno: 14. 3. 2027 23:10
--------------------------------
Svatební menu
  část 11 000,00 z 25 000,00
                       11 000,00
--------------------------------
Celkem              11 000,00 Kč
Zaplaceno           11 000,00 Kč
Platba: převodem`)
  })

  test("a part wider than the row puts z and the line's whole amount on a row of its own, and never breaks an amount", () => {
    const rowsOf = (document: TaxDocumentContent) =>
      printed(document).split("\n")

    expect(rowsOf(partWiderThanTheRow)).toEqual(
      expect.arrayContaining([
        "  část 1 234 567,89",
        "  z 12 345 678,90",
        "  DPH 21 %          1 234 567,89",
      ])
    )
    expect(rowsOf(partOfTheBanquetCorrected)).toEqual(
      expect.arrayContaining(["  část -125 000,00", "  z 1 240 000,00"])
    )
  })

  test("a simplified document of short money lays a part of a line out as část, the amount paid, z and the line's whole amount, beside its rate", () => {
    expect(printed(pizzaAndPartOfTheTiramisu)).toBe(`         Kavárna U Lípy
       Lípa Gastro s.r.o.
   Dlouhá 12, 110 00 Praha 1
         IČO: 25596641
        DIČ: CZ25596641
  C 123456 vedená u Městského
         soudu v Praze
--------------------------------
       Doklad o zaplacení
   Zjednodušený daňový doklad
Číslo: K7QM-2027-000047
Vystaveno: 15. 3. 2027 20:40
--------------------------------
Pizza
  1 x 250,00  DPH 21 %    250,00
Tiramisu
  část 50,00 z 400,00  DPH 12 %
                           50,00
--------------------------------
Sazba   Základ      DPH   Celkem
21 %    206,61    43,39   250,00
12 %     44,64     5,36    50,00
--------------------------------
Celkem                 300,00 Kč
Zaplaceno              300,00 Kč
Platba: převodem`)
  })

  test("a part that leaves no room for its rate moves the rate to the next row, with the amount beside it", () => {
    expect(printed(partOfTheTastingMenu)).toBe(`         Kavárna U Lípy
       Lípa Gastro s.r.o.
   Dlouhá 12, 110 00 Praha 1
         IČO: 25596641
        DIČ: CZ25596641
  C 123456 vedená u Městského
         soudu v Praze
--------------------------------
       Doklad o zaplacení
   Zjednodušený daňový doklad
Číslo: K7QM-2027-000048
Vystaveno: 15. 3. 2027 22:15
--------------------------------
Degustační menu
  část 1 250,00 z 12 400,00
  DPH 21 %              1 250,00
--------------------------------
Sazba   Základ      DPH   Celkem
21 %  1 033,06   216,94 1 250,00
--------------------------------
Celkem               1 250,00 Kč
Zaplaceno            1 250,00 Kč
Platba: převodem`)
  })

  test("a refund of a line the document lists a part of prints the part back and the rest as Vrácení části platby", () => {
    expect(printed(tiramisuLineRefunded)).toBe(`         Kavárna U Lípy
       Lípa Gastro s.r.o.
   Dlouhá 12, 110 00 Praha 1
         IČO: 25596641
        DIČ: CZ25596641
  C 123456 vedená u Městského
         soudu v Praze
--------------------------------
    Doklad o vrácení platby
     Opravný daňový doklad
Číslo: K7QM-2027-000049
K dokladu: K7QM-2027-000047
Vystaveno: 16. 3. 2027 11:05
Den opravy: 16. 3. 2027
Důvod: Vrácení platby
--------------------------------
Tiramisu
  část -50,00 z 400,00  DPH 12 %
                          -50,00
Vrácení části platby
--------------------------------
Sazba   Základ      DPH   Celkem
21 %   -123,97   -26,03  -150,00
12 %    -44,64    -5,36   -50,00
--------------------------------
Rozdíl celkem         -200,00 Kč
Vráceno: jinak`)
  })

  test("holds all 40 lines of a long document, with its seller, recap and totals", () => {
    const fortyLines = Array.from({ length: 40 }, (_, index) =>
      line(`Položka ${index + 1}`, 1, 1_000, 2100)
    )
    const rows = printed(
      testDocumentContent({
        seller,
        lines: fortyLines,
        recap: [recapRow(2100, 33_058, 6_942, 40_000)],
        goodsTotal: 40_000,
        paid: 40_000,
      })
    ).split("\n")

    for (const { name } of fortyLines) expect(rows).toContain(name)
    expect(rows).toContain("       Lípa Gastro s.r.o.")
    expect(rows).toContain("21 %    330,58    69,42   400,00")
    expect(rows).toContain("Zaplaceno              400,00 Kč")
  })

  test("no row of any sample is longer than 32 characters", () => {
    for (const sample of samples) {
      for (const row of documentPrintRows(
        sample,
        confirmed("b3a09b52-7c87-4014-a496-4c7a53cf9125-03"),
        null
      )) {
        expect(asPrinted(row).length).toBeLessThanOrEqual(RECEIPT_LINE_WIDTH)
      }
    }
  })

  test("every row reads in all three printer characters options, with no question mark", () => {
    for (const charset of receiptPrinterCharsets) {
      for (const sample of samples) {
        for (const row of documentPrintRows(
          sample,
          confirmed("b3a09b52-7c87-4014-a496-4c7a53cf9125-03"),
          null
        )) {
          expect(toPrinterText(asPrinted(row), charset)).not.toContain("?")
        }
      }
    }
  })

  test("without diacritics the letters fold and every number prints as issued", () => {
    const rows = documentPrintRows(paidByTransferTheNextDay, noEet, null).map(
      (row) => toPrinterText(asPrinted(row), "plain")
    )

    expect(rows).toContain("   Zjednoduseny danovy doklad")
    expect(rows).toContain("        DIC: CZ25596641")
    expect(rows).toContain("Cislo: K7QM-2027-000042")
    expect(rows).toContain("Celkem                 155,00 Kc")
  })

  test("the EET code adds its separator, its label and its two rows, and changes nothing else", () => {
    const without = documentPrintRows(paidInCash, noEet, null)
    const withCode = documentPrintRows(
      paidInCash,
      confirmed("b3a09b52-7c87-4014-a496-4c7a53cf9125-03"),
      null
    )

    expect(withCode.slice(0, without.length)).toEqual(without)
    expect(withCode.slice(without.length).map(asPrinted)).toEqual([
      "--------------------------------",
      "EET POK:",
      "b3a09b52-7c87-4014-a496-",
      "4c7a53cf9125-03",
    ])
  })

  test("a document EET has not confirmed prints EET: čeká na potvrzení where the code goes, on one row, and a later copy prints the code", () => {
    const without = documentPrintRows(paidInCash, noEet, null)
    const waiting = documentPrintRows(paidInCash, { type: "waiting" }, null)
    const later = documentPrintRows(
      paidInCash,
      confirmed("b3a09b52-7c87-4014-a496-4c7a53cf9125-03"),
      null
    )

    expect(waiting.slice(0, without.length)).toEqual(without)
    expect(waiting.slice(without.length).map(asPrinted)).toEqual([
      "--------------------------------",
      "EET: čeká na potvrzení",
    ])
    expect(later.slice(without.length).map(asPrinted)).toEqual([
      "--------------------------------",
      "EET POK:",
      "b3a09b52-7c87-4014-a496-",
      "4c7a53cf9125-03",
    ])
  })

  test("the footer ends a sale and a corrective document after the EET code, centered under a separator and wrapped at a space", () => {
    const eetCode = "b3a09b52-7c87-4014-a496-4c7a53cf9125-03"
    for (const [without, withFooter] of [
      [paidInCash, paidInCashWithAFooter],
      [croissantRefunded, croissantRefundedWithAFooter],
    ] as const) {
      const rows = documentPrintRows(without, confirmed(eetCode), null)
      const withFooterRows = documentPrintRows(
        withFooter,
        confirmed(eetCode),
        null
      )

      expect(withFooterRows.slice(0, rows.length)).toEqual(rows)
      expect(withFooterRows.slice(rows.length).map(asPrinted)).toEqual([
        "--------------------------------",
        "Děkujeme za návštěvu a těšíme se",
        "       na vás zase brzy!",
        "  Wi-Fi: KavarnaULipy, heslo:",
        "          espresso2027",
      ])
    }
  })

  test("a refund of one croissant by items prints an Opravný daňový doklad with the original's number and each figure negative", () => {
    expect(printed(croissantRefunded)).toBe(`         Kavárna U Lípy
       Lípa Gastro s.r.o.
   Dlouhá 12, 110 00 Praha 1
         IČO: 25596641
        DIČ: CZ25596641
  C 123456 vedená u Městského
         soudu v Praze
--------------------------------
    Doklad o vrácení platby
     Opravný daňový doklad
Číslo: K7QM-2027-000045
K dokladu: K7QM-2027-000042
Vystaveno: 16. 3. 2027 10:12
Den opravy: 16. 3. 2027
Důvod: Vrácení platby
--------------------------------
Croissant
  -1 x 45,00  DPH 12 %    -45,00
--------------------------------
Sazba   Základ      DPH   Celkem
12 %    -40,18    -4,82   -45,00
--------------------------------
Rozdíl celkem          -45,00 Kč
Vráceno: hotově`)
  })

  test("a refund by amount of a full tax document prints its buyer, one row Vrácení části platby and the recap as labeled rows", () => {
    expect(printed(partOfTheDinnerRefunded)).toBe(`         Kavárna U Lípy
       Lípa Gastro s.r.o.
   Dlouhá 12, 110 00 Praha 1
         IČO: 25596641
        DIČ: CZ25596641
  C 123456 vedená u Městského
         soudu v Praze
--------------------------------
    Doklad o vrácení platby
     Opravný daňový doklad
Číslo: K7QM-2027-000046
K dokladu: K7QM-2027-000040
Vystaveno: 16. 3. 2027 11:40
Den opravy: 16. 3. 2027
Důvod: Vrácení platby
--------------------------------
Odběratel:
Firma a.s.
Dlouhá 1, 110 00 Praha 1
DIČ: CZ12345678
--------------------------------
Vrácení části platby
--------------------------------
DPH 21 %
  Základ               -1 000,00
  DPH                    -210,00
  Celkem               -1 210,00
--------------------------------
Rozdíl celkem       -1 210,00 Kč
Vráceno: kartou`)
  })

  test("a non-payer's refund prints a Doklad o vrácení platby with Den vrácení and Vráceno celkem, and no VAT", () => {
    expect(printed(nonPayersEspressoRefunded)).toBe(`         Kavárna U Lípy
          Jana Lípová
   Dlouhá 12, 110 00 Praha 1
         IČO: 25596641
          Neplátce DPH
     Fyzická osoba zapsaná
   v živnostenském rejstříku
--------------------------------
    Doklad o vrácení platby
Číslo: M3T8-2027-000019
K dokladu: M3T8-2027-000017
Vystaveno: 16. 3. 2027 9:15
Den vrácení: 16. 3. 2027
Důvod: Vrácení platby
--------------------------------
Espresso
  -1 x 65,00              -65,00
--------------------------------
Vráceno celkem         -65,00 Kč
Vráceno: hotově`)
  })

  test("a cancelled duplicate prints Důvod: Duplicitní doklad, the duplicate's day of supply, what it takes back beyond the goods and that no money went back", () => {
    const rows = printed(duplicateCancelled)

    expect(rows).toContain(`         Storno dokladu
     Opravný daňový doklad
Číslo: B2XR-2027-000008
K dokladu: B2XR-2027-000007
DUZP dokladu: 15. 3. 2027
Vystaveno: 16. 3. 2027 12:05
Den opravy: 16. 3. 2027
Důvod: Duplicitní doklad
--------------------------------
Espresso
  -1 x 65,00  DPH 21 %    -65,00
Croissant
  -2 x 45,00  DPH 12 %    -90,00`)
    expect(
      rows.endsWith(`Rozdíl celkem         -155,00 Kč
Spropitné              -20,00 Kč
Storno celkem         -175,00 Kč
Vráceno: nic`)
    ).toBe(true)
  })

  test("the business and the total of each corrective document print large, its heading strong, and every other row plain", () => {
    expect(rowsThatStandOut(croissantRefunded)).toEqual([
      { weight: "large", row: "         Kavárna U Lípy" },
      { weight: "strong", row: "    Doklad o vrácení platby" },
      { weight: "strong", row: "     Opravný daňový doklad" },
      { weight: "large", row: "Rozdíl celkem          -45,00 Kč" },
    ])
    expect(rowsThatStandOut(partOfTheDinnerRefunded)).toEqual([
      { weight: "large", row: "         Kavárna U Lípy" },
      { weight: "strong", row: "    Doklad o vrácení platby" },
      { weight: "strong", row: "     Opravný daňový doklad" },
      { weight: "large", row: "Rozdíl celkem       -1 210,00 Kč" },
    ])
    expect(rowsThatStandOut(nonPayersEspressoRefunded)).toEqual([
      { weight: "large", row: "         Kavárna U Lípy" },
      { weight: "strong", row: "    Doklad o vrácení platby" },
      { weight: "large", row: "Vráceno celkem         -65,00 Kč" },
    ])
  })

  test("every negative amount of a corrective document is written with the hyphen-minus", () => {
    for (const correction of corrections) {
      const rows = printed(correction)
      expect(rows).toMatch(/-\d/u)
      expect(rows).not.toMatch(/[\u2010-\u2015\u2212]/u)
    }
  })

  test("a difference of 45 Kč back prints as -45,00 in every printer characters option", () => {
    for (const charset of receiptPrinterCharsets) {
      const rows = documentPrintRows(croissantRefunded, noEet, null).map(
        (row) => toPrinterText(asPrinted(row), charset)
      )

      expect(rows).toContain("  -1 x 45,00  DPH 12 %    -45,00")
      expect(rows.join("\n")).toContain("-45,00 K")
    }
  })

  test("an account's image heads the print, and the whole seller follows it as text", () => {
    expect(documentPrintRows(paidByTransferTheNextDay, noEet, logo)).toEqual([
      { type: "image", raster: logo },
      ...documentPrintRows(paidByTransferTheNextDay, noEet, null),
    ])
    expect(
      printed(paidByTransferTheNextDay, noEet, logo).split("\n").slice(0, 5)
    ).toEqual([
      "[image 200 x 100]",
      "         Kavárna U Lípy",
      "       Lípa Gastro s.r.o.",
      "   Dlouhá 12, 110 00 Praha 1",
      "         IČO: 25596641",
    ])
  })

  test("a document printed again after the image was replaced starts with the new image, and every row stays as issued", () => {
    const eetCode = "b3a09b52-7c87-4014-a496-4c7a53cf9125-03"
    const firstPrint = documentPrintRows(paidInCash, confirmed(eetCode), logo)
    const printAfterTheReplacement = documentPrintRows(
      paidInCash,
      confirmed(eetCode),
      replacedLogo
    )

    expect(printAfterTheReplacement[0]).toEqual({
      type: "image",
      raster: replacedLogo,
    })
    expect(printAfterTheReplacement.slice(1)).toEqual(firstPrint.slice(1))
  })

  test("without an image the print starts with the first row of the seller", () => {
    expect(printed(nonPayersReceipt).split("\n")[0]).toBe(
      "         Kavárna U Lípy"
    )
  })
})
