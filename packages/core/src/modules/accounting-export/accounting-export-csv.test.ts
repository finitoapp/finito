import { describe, expect, test } from "vitest"

import type {
  CorrectiveDocumentContent,
  DocumentLine,
  DocumentSeller,
  SaleDocumentContent,
} from "../tax-document/tax-document-types.ts"
import {
  type DocumentBusinessActivities,
  describeSummaryRow,
  type ExportedDocument,
  formatDocumentsCsv,
  splitByWeights,
  summarizeDocuments,
} from "./accounting-export-csv.ts"
import {
  daySummaryColumns,
  summarizeByDay,
  summarizeMonth,
} from "./accounting-export-day-summary.ts"

/** The rows of a CSV whose fields hold no `;`, by header. */
const table = (csv: string): ReadonlyArray<Record<string, string>> => {
  expect(csv.startsWith("﻿")).toBe(true)
  const [header = "", ...lines] = csv.slice(1).split("\r\n").slice(0, -1)
  const names = header.split(";")
  return lines.map((line) =>
    Object.fromEntries(
      line.split(";").map((value, index) => [names[index] ?? "", value])
    )
  )
}

describe("splitByWeights", () => {
  test("splits in proportion, the shares adding up exactly, a half away from zero", () => {
    expect(splitByWeights(100, [1, 1, 1])).toEqual([33, 34, 33])
    expect(splitByWeights(-5, [1, 1])).toEqual([-3, -2])
    expect(splitByWeights(7, [0, 0])).toEqual([7, 0])
  })
})

const seller: DocumentSeller = {
  publicName: null,
  legalName: "Lípa Gastro s.r.o.",
  legalNameAddition: null,
  address: { addressLine: "Lipová 12", city: "Brno", postalCode: "602 00" },
  registrationNumber: "25596641",
  vatNumber: "CZ25596641",
  registerEntry: "C 123456",
  establishmentAddress: null,
}

const saleDocument: SaleDocumentContent = {
  kind: "fullTaxDocument",
  number: "2026-000010",
  issuedOn: "2026-06-05",
  issuedAtTime: "10:15",
  suppliedOn: null,
  currency: "CZK",
  seller,
  buyer: {
    name: "Odběratel a.s.",
    address: "Hlavní 1, 110 00 Praha",
    vatNumber: "CZ12345678",
    registrationNumber: "12345679",
  },
  lines: [],
  tipLines: [],
  recap: [
    {
      ratePercentage: 2100,
      rateName: "Základní",
      base: 1_000_000,
      tax: 210_000,
      total: 1_210_000,
    },
    {
      ratePercentage: 1200,
      rateName: "Snížená",
      base: 100_000,
      tax: 12_000,
      total: 112_000,
    },
  ],
  goodsTotal: 1_322_000,
  rounding: 0,
  tip: 5_000,
  overpayment: 0,
  paid: 1_327_000,
  paymentMethod: "transfer",
  settlement: {
    accountTransactionId: "transaction-1",
    coveredTransactionIds: ["transaction-1"],
  },
}

const correctiveDocument: CorrectiveDocumentContent = {
  kind: "correctiveTaxDocument",
  number: "2026-000011",
  originalNumber: "2026-000010",
  issuedOn: "2026-06-06",
  issuedAtTime: "09:00",
  correctedOn: "2026-06-06",
  reason: "refund",
  currency: "CZK",
  seller,
  corrects: "partOfPayment",
  lines: [],
  recap: [
    {
      ratePercentage: 2100,
      rateName: "Základní",
      base: -10_000,
      tax: -2_100,
      total: -12_100,
    },
  ],
  total: -12_100,
  refundMethod: "cash",
}

const exported = (
  id: string,
  content: ExportedDocument["content"]
): ExportedDocument => ({
  id,
  content,
  deviceId: "device-till",
  deviceName: "Pokladna",
})

describe("formatDocumentsCsv", () => {
  test("writes a row per document and rate, the document's own amounts on its first row only", () => {
    const rows = table(
      formatDocumentsCsv(
        [
          exported("document-10", saleDocument),
          exported("document-11", correctiveDocument),
          exported("document-12", {
            ...correctiveDocument,
            kind: "refundReceipt",
            number: "2026-000012",
            reason: "duplicate",
            recap: [],
            refundMethod: null,
          }),
          exported("document-13", {
            ...saleDocument,
            kind: "receipt",
            number: "2026-000013",
            buyer: undefined,
            recap: [],
            goodsTotal: 6_500,
            tip: 0,
            paid: 6_500,
            paymentMethod: "cash",
          }),
        ],
        null,
        "records",
        []
      )
    )

    expect(rows).toEqual([
      expect.objectContaining({
        "Číslo dokladu": "2026-000010",
        Druh: "daňový doklad",
        "Vystaveno dne": "2026-06-05",
        "Vystaveno v": "10:15",
        "Den plnění": "2026-06-05",
        Odběratel: "Odběratel a.s.",
        "IČO odběratele": "12345679",
        "DIČ odběratele": "CZ12345678",
        "Sazba DPH": "21",
        "Název sazby": "Základní",
        Základ: "10000,00",
        DPH: "2100,00",
        "Celkem za sazbu": "12100,00",
        Spropitné: "50,00",
        "Celkem dokladu": "13270,00",
        "Způsob platby": "převodem",
        Zařízení: "Pokladna",
      }),
      expect.objectContaining({
        "Číslo dokladu": "2026-000010",
        "Sazba DPH": "12",
        "Celkem za sazbu": "1120,00",
        Spropitné: "",
        "Celkem dokladu": "",
      }),
      expect.objectContaining({
        Druh: "opravný daňový doklad",
        "Den plnění": "2026-06-06",
        "Opravuje doklad": "2026-000010",
        "Důvod opravy": "vrácení platby",
        DPH: "-21,00",
        "Celkem dokladu": "-121,00",
        "Způsob platby": "hotově",
      }),
      expect.objectContaining({
        Druh: "storno dokladu",
        "Důvod opravy": "duplicitní doklad",
        "Sazba DPH": "",
        "Název sazby": "bez sazby",
        "Celkem za sazbu": "-121,00",
        "Způsob platby": "",
      }),
      expect.objectContaining({
        Druh: "doklad o zaplacení",
        "Sazba DPH": "",
        Základ: "65,00",
        DPH: "0,00",
        "Celkem dokladu": "65,00",
        "Způsob platby": "hotově",
      }),
    ])
  })
})

const line = (
  itemId: string | null,
  ratePercentage: number | null,
  amount: number
): DocumentLine => ({
  itemId,
  catalogItemId: null,
  name: itemId ?? "Položka",
  quantity: amount < 0 ? -1 : 1,
  unitAmount: Math.abs(amount),
  amount,
  discount: 0,
  ratePercentage,
  rateName: ratePercentage === null ? null : `${ratePercentage / 100} %`,
})

const espressoMugAndKeypad = [
  line("item-espresso", 2100, 10_000),
  line("item-mug", 2100, 20_000),
  line("item-keypad", 1200, 5_000),
]

const businessActivities = (
  heldLines: DocumentBusinessActivities["heldLines"] = new Map()
): DocumentBusinessActivities => ({
  defaultName: "Hlavní činnost",
  nameOfItem: new Map([
    ["item-espresso", "Kavárna"],
    ["item-mug", "Obchod"],
  ]),
  heldLines,
})

/** Each row's business activity, rate, base, tax and total. */
const activityRows = (csv: string) =>
  table(csv).map((row) => [
    row.Činnost,
    row["Sazba DPH"],
    row.Základ,
    row.DPH,
    row["Celkem za sazbu"],
  ])

const receiptOf = (
  lines: ReadonlyArray<DocumentLine>,
  tip = 0
): SaleDocumentContent => {
  const goodsTotal = lines.reduce((total, { amount }) => total + amount, 0)
  return {
    ...saleDocument,
    kind: "receipt",
    buyer: undefined,
    lines: [...lines],
    recap: [],
    goodsTotal,
    tip,
    paid: goodsTotal + tip,
    paymentMethod: "cash",
  }
}

describe("formatDocumentsCsv by business activity (closing/0012)", () => {
  test("divides a rate over the business activities of its lines, the shares adding up exactly, named in the last column", () => {
    const csv = formatDocumentsCsv(
      [
        exported("document-10", {
          ...saleDocument,
          lines: espressoMugAndKeypad,
          recap: [
            {
              ratePercentage: 2100,
              rateName: "Základní",
              base: 24_793,
              tax: 5_207,
              total: 30_000,
            },
            {
              ratePercentage: 1200,
              rateName: "Snížená",
              base: 4_464,
              tax: 536,
              total: 5_000,
            },
          ],
          goodsTotal: 35_000,
          tip: 2_000,
          paid: 37_000,
        }),
      ],
      businessActivities(),
      "records",
      []
    )

    expect(Object.keys(table(csv)[0] ?? {}).at(-1)).toBe("Činnost")
    // The default first, carrying the document's own amounts.
    expect(
      table(csv).map((row) => [
        row.Činnost,
        row["Sazba DPH"],
        row.Základ,
        row.DPH,
        row["Celkem za sazbu"],
        row.Spropitné,
        row["Celkem dokladu"],
      ])
    ).toEqual([
      ["Hlavní činnost", "12", "44,64", "5,36", "50,00", "20,00", "370,00"],
      ["Kavárna", "21", "82,64", "17,36", "100,00", "", ""],
      ["Obchod", "21", "165,29", "34,71", "200,00", "", ""],
    ])
  })

  test("makes every row's base and tax add up to its total", () => {
    const csv = formatDocumentsCsv(
      [
        exported("document-15", {
          ...saleDocument,
          lines: [line("item-espresso", 2100, 61), line("item-mug", 2100, 61)],
          recap: [
            {
              ratePercentage: 2100,
              rateName: "Základní",
              base: 101,
              tax: 21,
              total: 122,
            },
          ],
          goodsTotal: 122,
          tip: 0,
          paid: 122,
        }),
      ],
      businessActivities(),
      "records",
      []
    )

    expect(activityRows(csv)).toEqual([
      ["Kavárna", "21", "0,50", "0,11", "0,61"],
      ["Obchod", "21", "0,51", "0,10", "0,61"],
    ])
  })

  test("divides a non-payer's rate-less rest over its lines without a rate", () => {
    expect(
      activityRows(
        formatDocumentsCsv(
          [
            exported(
              "document-13",
              receiptOf([
                line("item-espresso", null, 10_000),
                line("item-mug", null, 20_000),
              ])
            ),
          ],
          businessActivities(),
          "records",
          []
        )
      )
    ).toEqual([
      ["Kavárna", "", "100,00", "0,00", "100,00"],
      ["Obchod", "", "200,00", "0,00", "200,00"],
    ])
  })

  test("weighs a correction of goods by its own lines, and the money of part of a payment by what its document still held", () => {
    const returnedMug: CorrectiveDocumentContent = {
      ...correctiveDocument,
      corrects: "lines",
      lines: [line("item-mug", 2100, -20_000)],
      recap: [
        {
          ratePercentage: 2100,
          rateName: "Základní",
          base: -16_529,
          tax: -3_471,
          total: -20_000,
        },
      ],
      total: -20_000,
    }
    const byLines = exported("document-11", returnedMug)
    const partOfPayment = exported("document-12", correctiveDocument)
    // Goods and part of a payment at the same rate: the money beyond the
    // mug goes by what the document still holds once the mug is back, the
    // espresso at 21 %, the keypad at 12 %.
    const both = exported("document-14", {
      ...returnedMug,
      corrects: "linesAndPartOfPayment",
      recap: [
        {
          ratePercentage: 2100,
          rateName: "Základní",
          base: -20_661,
          tax: -4_339,
          total: -25_000,
        },
        {
          ratePercentage: 1200,
          rateName: "Snížená",
          base: -4_464,
          tax: -536,
          total: -5_000,
        },
      ],
      total: -30_000,
    })

    expect(
      activityRows(
        formatDocumentsCsv(
          [byLines, partOfPayment, both],
          businessActivities(
            new Map([
              ["document-12", espressoMugAndKeypad],
              ["document-14", espressoMugAndKeypad],
            ])
          ),
          "records",
          []
        )
      )
    ).toEqual([
      ["Obchod", "21", "-165,29", "-34,71", "-200,00"],
      ["Kavárna", "21", "-33,33", "-7,00", "-40,33"],
      ["Obchod", "21", "-66,67", "-14,00", "-80,67"],
      ["Hlavní činnost", "12", "-44,64", "-5,36", "-50,00"],
      ["Kavárna", "21", "-41,32", "-8,68", "-50,00"],
      ["Obchod", "21", "-165,29", "-34,71", "-200,00"],
    ])
  })

  test("keypad lines and tips are the default's, and a surplus document and its cancel cancel out per business activity", () => {
    const surplus = receiptOf([
      line("item-espresso", null, 10_000),
      line("item-mug", null, 20_000),
    ])
    const rows = table(
      formatDocumentsCsv(
        [
          exported(
            "document-20",
            receiptOf([line("item-mug", null, 20_000)], 3_000)
          ),
          exported(
            "document-21",
            receiptOf([
              line("item-keypad", null, 5_000),
              line(null, null, 1_000),
            ])
          ),
          exported("document-22", surplus),
          exported("document-23", {
            ...correctiveDocument,
            kind: "refundReceipt",
            reason: "duplicate",
            corrects: "lines",
            lines: surplus.lines.map((sold) => ({
              ...sold,
              quantity: -sold.quantity,
              amount: -sold.amount,
            })),
            recap: [],
            total: -30_000,
            refundMethod: null,
          }),
        ],
        businessActivities(),
        "records",
        []
      )
    )

    expect(
      rows.map((row) => [
        row["Číslo dokladu"],
        row.Činnost,
        row["Celkem za sazbu"],
        row.Spropitné,
      ])
    ).toEqual([
      // A tip belongs to no item: the default's row, empty of goods.
      ["2026-000010", "Hlavní činnost", "0,00", "30,00"],
      ["2026-000010", "Obchod", "200,00", ""],
      ["2026-000010", "Hlavní činnost", "60,00", "0,00"],
      ["2026-000010", "Kavárna", "100,00", "0,00"],
      ["2026-000010", "Obchod", "200,00", ""],
      ["2026-000011", "Kavárna", "-100,00", ""],
      ["2026-000011", "Obchod", "-200,00", ""],
    ])
  })
})

const simplified = ({
  number,
  issuedOn = "2026-06-05",
  paymentMethod = "cash",
  recap,
  tip = 0,
}: {
  readonly number: string
  readonly issuedOn?: string
  readonly paymentMethod?: SaleDocumentContent["paymentMethod"]
  readonly recap: SaleDocumentContent["recap"]
  readonly tip?: number
}): SaleDocumentContent => {
  const goodsTotal = recap.reduce((total, rate) => total + rate.total, 0)
  return {
    ...saleDocument,
    kind: "simplifiedTaxDocument",
    number,
    issuedOn,
    buyer: undefined,
    recap,
    goodsTotal,
    tip,
    paid: goodsTotal + tip,
    paymentMethod,
  }
}

const rate21 = (total: number, base: number) => ({
  ratePercentage: 2100,
  rateName: "Základní",
  base,
  tax: total - base,
  total,
})

const rate12 = (total: number, base: number) => ({
  ratePercentage: 1200,
  rateName: "Snížená",
  base,
  tax: total - base,
  total,
})

describe("formatDocumentsCsv summed by day (closing/0017)", () => {
  test("sums the documents of a day of supply by kind and way of payment, their goods by rate across the row, a correction too, and lists a document naming its buyer and its correction on their own", () => {
    const csv = formatDocumentsCsv(
      [
        exported(
          "document-1",
          simplified({
            number: "2026-A-000001",
            recap: [rate21(10_000, 8_264)],
            tip: 1_000,
          })
        ),
        exported(
          "document-2",
          simplified({
            number: "2026-A-000002",
            recap: [rate21(5_000, 4_132), rate12(5_000, 4_464)],
          })
        ),
        exported(
          "document-3",
          simplified({
            number: "2026-A-000003",
            paymentMethod: "card",
            recap: [rate21(10_000, 8_264)],
          })
        ),
        {
          ...exported(
            "document-4",
            simplified({
              number: "2026-B-000001",
              recap: [rate12(5_000, 4_464)],
            })
          ),
          deviceId: "device-bar",
        },
        // Issued a day after the payment it was asked for.
        exported("document-10", { ...saleDocument, suppliedOn: "2026-06-04" }),
        exported(
          "document-5",
          simplified({
            number: "2026-A-000004",
            issuedOn: "2026-06-06",
            recap: [rate21(10_000, 8_264)],
          })
        ),
        // The correction of a simplified document is the till's.
        exported("document-11", correctiveDocument),
        // The correction of the invoice carries its buyer over.
        exported("document-12", {
          ...correctiveDocument,
          number: "2026-000012",
          buyer: saleDocument.buyer,
        }),
      ],
      null,
      "summary",
      []
    )
    const [header = "", ...lines] = csv.slice(1).split("\r\n").slice(0, -1)

    expect(header.split(";")).toEqual([
      "Den plnění",
      "Vystaveno dne",
      "Druh",
      "Způsob platby",
      "Doklady",
      "Počet dokladů",
      "Opravuje doklad",
      "Odběratel",
      "Sídlo odběratele",
      "IČO odběratele",
      "DIČ odběratele",
      "Měna",
      "Základ 21 %",
      "DPH 21 %",
      "Základ 12 %",
      "DPH 12 %",
      "Bez DPH",
      "Spropitné",
      "Zaokrouhlení",
      "Přeplatek",
      "Celkem",
    ])
    expect(lines).toEqual([
      "2026-06-04;2026-06-05;daňový doklad;převodem;2026-000010;1;;Odběratel a.s.;Hlavní 1, 110 00 Praha;12345679;CZ12345678;CZK;10000,00;2100,00;1000,00;120,00;0,00;50,00;0,00;0,00;13270,00",
      "2026-06-05;;zjednodušený daňový doklad;hotově;2026-A-000001 až 2026-A-000002, 2026-B-000001;3;;;;;;CZK;123,96;26,04;89,28;10,72;0,00;10,00;0,00;0,00;260,00",
      "2026-06-05;;zjednodušený daňový doklad;kartou;2026-A-000003;1;;;;;;CZK;82,64;17,36;0,00;0,00;0,00;0,00;0,00;0,00;100,00",
      "2026-06-06;;opravný daňový doklad;hotově;2026-000011;1;;;;;;CZK;-100,00;-21,00;0,00;0,00;0,00;0,00;0,00;0,00;-121,00",
      "2026-06-06;;zjednodušený daňový doklad;hotově;2026-A-000004;1;;;;;;CZK;82,64;17,36;0,00;0,00;0,00;0,00;0,00;0,00;100,00",
      "2026-06-06;2026-06-06;opravný daňový doklad;hotově;2026-000012;1;2026-000010;Odběratel a.s.;Hlavní 1, 110 00 Praha;12345679;CZ12345678;CZK;-100,00;-21,00;0,00;0,00;0,00;0,00;0,00;0,00;-121,00",
    ])
  })

  test("writes a row per business activity, the default's first holding the group's own amounts, and the goods no rate covers under Bez DPH", () => {
    const rows = table(
      formatDocumentsCsv(
        [
          exported(
            "document-20",
            receiptOf([line("item-mug", null, 20_000)], 3_000)
          ),
          exported(
            "document-21",
            receiptOf([
              line("item-espresso", null, 5_000),
              line("item-mug", null, 1_000),
            ])
          ),
        ],
        businessActivities(),
        "summary",
        []
      )
    )

    expect(
      rows.map((row) => [
        row.Činnost,
        row["Počet dokladů"],
        row["Bez DPH"],
        row.Spropitné,
        row.Celkem,
      ])
    ).toEqual([
      ["Hlavní činnost", "2", "0,00", "30,00", "290,00"],
      ["Kavárna", "", "50,00", "", ""],
      ["Obchod", "", "210,00", "", ""],
    ])
  })
})

describe("formatDocumentsCsv over a receipt a tax document replaced (closing/0018)", () => {
  const receipt = exported("document-30", {
    ...simplified({
      number: "2026-A-000041",
      issuedOn: "2026-12-28",
      paymentMethod: "card",
      recap: [rate21(2_500_000, 2_066_116)],
    }),
    kind: "receiptWithoutBuyer",
  })
  const taxDocument: ExportedDocument = {
    ...exported("document-31", {
      ...saleDocument,
      number: "2027-A-000001",
      issuedOn: "2027-01-03",
      suppliedOn: "2026-12-28",
      replacedNumber: "2026-A-000041",
      recap: [rate21(2_500_000, 2_066_116)],
      goodsTotal: 2_500_000,
      tip: 0,
      paid: 2_500_000,
      paymentMethod: "card",
    }),
    replaced: receipt,
  }
  const summed = (documents: ReadonlyArray<ExportedDocument>) =>
    table(formatDocumentsCsv(documents, null, "summary", [])).map((row) => [
      row["Den plnění"],
      row["Vystaveno dne"],
      row.Druh,
      row.Doklady,
      row["Počet dokladů"],
      row["DPH 21 %"],
      row.Celkem,
    ])

  test("keeps the receipt in its own day's takings and takes it back, dated by its day of supply, in the export of the tax document, so two periods count the supply once", () => {
    expect(summed([{ ...receipt, replacedBy: "2027-A-000001" }])).toEqual([
      [
        "2026-12-28",
        "",
        "doklad o zaplacení (není daňovým dokladem)",
        "2026-A-000041",
        "1",
        "4338,84",
        "25000,00",
      ],
    ])
    expect(summed([taxDocument])).toEqual([
      [
        "2026-12-28",
        "2027-01-03",
        "oprava tržby – nahrazeno daňovým dokladem",
        "2026-A-000041 nahrazen 2027-A-000001",
        "",
        "-4338,84",
        "-25000,00",
      ],
      [
        "2026-12-28",
        "2027-01-03",
        "daňový doklad",
        "2027-A-000001",
        "1",
        "4338,84",
        "25000,00",
      ],
    ])
    expect(
      formatDocumentsCsv([taxDocument], null, "summary", [])
    ).not.toContain("-0,00")
  })

  test("counts the supply once when the receipt and its tax document fall in one export", () => {
    const rows = summed([
      { ...receipt, replacedBy: "2027-A-000001" },
      taxDocument,
    ])

    expect(rows.map((row) => row[2])).toEqual([
      "doklad o zaplacení (není daňovým dokladem)",
      "oprava tržby – nahrazeno daňovým dokladem",
      "daňový doklad",
    ])
    expect(rows.map((row) => row[6])).toEqual([
      "25000,00",
      "-25000,00",
      "25000,00",
    ])
  })

  test("lists each document once by records, the receipt naming the document that replaced it and the tax document the receipt", () => {
    const rows = table(
      formatDocumentsCsv(
        [{ ...receipt, replacedBy: "2027-A-000001" }, taxDocument],
        null,
        "records",
        []
      )
    )

    expect(
      rows.map((row) => [
        row["Číslo dokladu"],
        row["Nahrazuje doklad"],
        row["Nahrazen dokladem"],
        row["Celkem dokladu"],
      ])
    ).toEqual([
      ["2026-A-000041", "", "2027-A-000001", "25000,00"],
      ["2027-A-000001", "2026-A-000041", "", "25000,00"],
    ])
  })
})

describe("formatDocumentsCsv over a cancelled duplicate (tax-document/0034)", () => {
  const sold = (number: string) => ({
    ...simplified({ number, recap: [rate21(100_000, 82_645)], tip: 5_000 }),
    rounding: 40,
    paid: 105_040,
  })
  const cancel = exported("document-42", {
    ...correctiveDocument,
    number: "2026-A-000043",
    originalNumber: "2026-A-000042",
    issuedOn: "2026-07-02",
    correctedOn: "2026-07-02",
    reason: "duplicate",
    corrects: "lines",
    recap: [rate21(-100_000, -82_645)],
    total: -100_000,
    refundMethod: null,
    cancelledDocument: {
      suppliedOn: "2026-06-05",
      rounding: -40,
      tip: -5_000,
      overpayment: 0,
    },
  })

  test("takes back the duplicate's tip and rounding too, under the duplicate's day of supply", () => {
    const rows = table(formatDocumentsCsv([cancel], null, "records", []))

    expect(
      rows.map((row) => [
        row["Vystaveno dne"],
        row["Den plnění"],
        row.DPH,
        row.Spropitné,
        row.Zaokrouhlení,
        row["Celkem dokladu"],
      ])
    ).toEqual([
      ["2026-07-02", "2026-06-05", "-173,55", "-50,00", "-0,40", "-1050,40"],
    ])
  })

  test("counts the money of one payment once in the summary of its document, its duplicate and the cancel", () => {
    const rows = table(
      formatDocumentsCsv(
        [
          exported("document-40", sold("2026-A-000041")),
          exported("document-41", sold("2026-A-000042")),
          cancel,
        ],
        null,
        "summary",
        []
      )
    )

    expect(
      rows.map((row) => [
        row["Den plnění"],
        row.Druh,
        row["DPH 21 %"],
        row.Spropitné,
        row.Zaokrouhlení,
        row.Celkem,
      ])
    ).toEqual([
      [
        "2026-06-05",
        "opravný daňový doklad",
        "-173,55",
        "-50,00",
        "-0,40",
        "-1050,40",
      ],
      [
        "2026-06-05",
        "zjednodušený daňový doklad",
        "347,10",
        "100,00",
        "0,80",
        "2100,80",
      ],
    ])
  })
})

describe("formatDocumentsCsv summed for booking (closing/0019)", () => {
  test("names the buyer of a document listed alone and the document a correction corrects, and nothing on a day's sums or a taking back", () => {
    const receipt = exported("document-40", {
      ...simplified({
        number: "2026-A-000050",
        recap: [rate21(10_000, 8_264)],
      }),
      kind: "receiptWithoutBuyer",
    })
    const rows = table(
      formatDocumentsCsv(
        [
          exported(
            "document-41",
            simplified({
              number: "2026-A-000051",
              recap: [rate21(10_000, 8_264)],
            })
          ),
          { ...exported("document-42", saleDocument), replaced: receipt },
          exported("document-43", {
            ...correctiveDocument,
            buyer: saleDocument.buyer,
          }),
        ],
        null,
        "summary",
        []
      )
    )

    expect(
      rows.map((row) => [
        row.Doklady,
        row["Opravuje doklad"],
        row.Odběratel,
        row["Sídlo odběratele"],
        row["IČO odběratele"],
        row["DIČ odběratele"],
      ])
    ).toEqual([
      ["2026-A-000051", "", "", "", "", ""],
      ["2026-A-000050 nahrazen 2026-000010", "", "", "", "", ""],
      [
        "2026-000010",
        "",
        "Odběratel a.s.",
        "Hlavní 1, 110 00 Praha",
        "12345679",
        "CZ12345678",
      ],
      [
        "2026-000011",
        "2026-000010",
        "Odběratel a.s.",
        "Hlavní 1, 110 00 Praha",
        "12345679",
        "CZ12345678",
      ],
    ])
  })

  test("holds a column for each rate of the account, the higher first, then the other rates of the file, the goods at 0 % as Osvobozeno, and the goods no rate covers as Bez DPH", () => {
    const rate = (ratePercentage: number, total: number, base: number) => ({
      ratePercentage,
      rateName: "Sazba",
      base,
      tax: total - base,
      total,
    })
    const csv = formatDocumentsCsv(
      [
        exported(
          "document-50",
          simplified({
            number: "2026-A-000060",
            recap: [rate(1500, 11_500, 10_000), rate(0, 4_000, 4_000)],
          })
        ),
      ],
      null,
      "summary",
      [1200, 2100, 0]
    )
    const [row = {}] = table(csv)
    const rateColumns = Object.entries(row).filter(([name]) =>
      /^(Základ|DPH |Osvobozeno|Bez DPH)/.test(name)
    )

    expect(rateColumns).toEqual([
      ["Základ 21 %", "0,00"],
      ["DPH 21 %", "0,00"],
      ["Základ 12 %", "0,00"],
      ["DPH 12 %", "0,00"],
      ["Základ 15 %", "100,00"],
      ["DPH 15 %", "15,00"],
      ["Osvobozeno", "40,00"],
      ["Bez DPH", "0,00"],
    ])
    expect(
      Object.keys(
        table(
          formatDocumentsCsv(
            [
              exported(
                "document-51",
                simplified({ number: "2026-A-000061", recap: [] })
              ),
            ],
            null,
            "summary",
            []
          )
        )[0] ?? {}
      ).filter((name) => /^(Základ|DPH |Osvobozeno)/.test(name))
    ).toEqual([])
  })
})

describe("summarizeByDay (closing/0020)", () => {
  const replacedReceipt = exported("document-50", {
    ...simplified({
      number: "2026-A-000051",
      issuedOn: "2026-06-04",
      paymentMethod: "card",
      recap: [rate21(20_000, 16_529)],
    }),
    kind: "receiptWithoutBuyer",
    suppliedOn: "2026-05-31",
  })
  const documents: ReadonlyArray<ExportedDocument> = [
    exported(
      "document-51",
      simplified({
        number: "2026-A-000052",
        recap: [rate21(10_000, 8_264), rate12(5_000, 4_464)],
        tip: 1_000,
      })
    ),
    exported(
      "document-52",
      simplified({
        number: "2026-A-000053",
        paymentMethod: "card",
        recap: [
          rate21(10_000, 8_264),
          // An exempt supply (closing/0019).
          {
            ratePercentage: 0,
            rateName: "Osvobozeno",
            base: 2_000,
            tax: 0,
            total: 2_000,
          },
        ],
      })
    ),
    exported("document-53", receiptOf([line("item-espresso", null, 4_000)])),
    // The same day in another currency: a document is in CZK only today,
    // but the summary must never sum two currencies (closing/0020).
    exported("document-58", {
      ...simplified({
        number: "2026-A-000054",
        paymentMethod: "card",
        recap: [rate21(1_000, 826)],
      }),
      currency: "EUR" as SaleDocumentContent["currency"],
    }),
    // An invoice, issued a day after its supply.
    exported("document-54", { ...saleDocument, suppliedOn: "2026-06-04" }),
    exported("document-55", correctiveDocument),
    exported("document-56", {
      ...correctiveDocument,
      number: "2026-000057",
      buyer: saleDocument.buyer,
    }),
    // A receipt of the month before, replaced by a tax document now.
    {
      ...exported("document-57", {
        ...saleDocument,
        buyer: saleDocument.buyer,
        number: "2026-000058",
        issuedOn: "2026-06-05",
        suppliedOn: "2026-05-31",
        replacedNumber: "2026-A-000051",
        recap: [rate21(20_000, 16_529)],
        goodsTotal: 20_000,
        tip: 0,
        paid: 20_000,
        paymentMethod: "card",
      }),
      replaced: replacedReceipt,
    },
  ]
  const accountRates = [2100, 1500, 1200, 0]
  const minor = (value: string) =>
    value === "" ? 0 : Math.round(Number(value.replace(",", ".")) * 100)

  test.each([
    ["without business activities", null],
    ["by business activity", businessActivities()],
  ])(
    "adds up, day by day, to the export's summary %s, which is written from the same rows",
    (_, activities) => {
      const csv = table(
        formatDocumentsCsv(documents, activities, "summary", accountRates)
      )
      const days = summarizeByDay(
        summarizeDocuments(documents, activities).map(describeSummaryRow),
        "2026-06-01"
      )
      const columns = daySummaryColumns(days, accountRates)

      expect(columns.rates).toEqual([2100, 1500, 1200])
      expect(columns.exempt).toBe(true)
      const percent = (rate: number) => `${rate / 100} %`

      expect(
        days.map(({ day, currency }) => `${day} ${currency}`).toSorted()
      ).toEqual(
        [
          ...new Set(csv.map((row) => `${row["Den plnění"]} ${row.Měna}`)),
        ].toSorted()
      )
      for (const day of days) {
        const rows = csv.filter(
          (row) => row["Den plnění"] === day.day && row.Měna === day.currency
        )
        const csvSum = (column: string) =>
          rows.reduce((total, row) => total + minor(row[column] ?? ""), 0)
        const facts = [...day.takings, ...day.invoices]
        const factSum = (amount: (fact: (typeof facts)[number]) => number) =>
          facts.reduce((total, fact) => total + amount(fact), 0)

        expect(facts).toHaveLength(rows.length)
        expect(day.takingsCount + day.invoiceCount).toBe(
          csvSum("Počet dokladů") / 100
        )
        for (const rate of columns.rates) {
          expect(factSum((fact) => fact.rates.get(rate)?.base ?? 0)).toBe(
            csvSum(`Základ ${percent(rate)}`)
          )
          expect(factSum((fact) => fact.rates.get(rate)?.tax ?? 0)).toBe(
            csvSum(`DPH ${percent(rate)}`)
          )
        }
        expect(factSum((fact) => fact.rates.get(0)?.total ?? 0)).toBe(
          csvSum("Osvobozeno")
        )
        expect(factSum((fact) => fact.rates.get(null)?.total ?? 0)).toBe(
          csvSum("Bez DPH")
        )
        expect(factSum(({ tip }) => tip)).toBe(csvSum("Spropitné"))
        expect(factSum(({ rounding }) => rounding)).toBe(csvSum("Zaokrouhlení"))
        expect(factSum(({ overpayment }) => overpayment)).toBe(
          csvSum("Přeplatek")
        )
        expect(factSum(({ total }) => total)).toBe(csvSum("Celkem"))
        expect(
          day.byMethod.reduce(
            (total, { total: methodTotal }) => total + methodTotal,
            0
          )
        ).toBe(csvSum("Celkem"))
      }
    }
  )

  test("splits a day into its takings and the documents naming a buyer, each currency apart, the newest day first, a supply before the period earlier", () => {
    const days = summarizeByDay(
      summarizeDocuments(documents, null).map(describeSummaryRow),
      "2026-06-01"
    )

    expect(
      days.map((day) => [
        day.day,
        day.currency,
        day.earlier,
        day.takings.map(({ kind, numbers }) => `${kind} ${numbers}`),
        day.invoices.map(({ kind, numbers }) => `${kind} ${numbers}`),
        day.takingsSums.total,
        day.byMethod,
      ])
    ).toEqual([
      [
        "2026-06-06",
        "CZK",
        false,
        ["correctiveTaxDocument 2026-000011"],
        ["correctiveTaxDocument 2026-000057"],
        -12_100,
        [{ method: "cash", total: -24_200 }],
      ],
      [
        "2026-06-05",
        "CZK",
        false,
        [
          "receipt 2026-000010",
          "simplifiedTaxDocument 2026-A-000052",
          "simplifiedTaxDocument 2026-A-000053",
        ],
        [],
        32_000,
        [
          { method: "cash", total: 20_000 },
          { method: "card", total: 12_000 },
        ],
      ],
      [
        "2026-06-05",
        "EUR",
        false,
        ["simplifiedTaxDocument 2026-A-000054"],
        [],
        1_000,
        [{ method: "card", total: 1_000 }],
      ],
      [
        "2026-06-04",
        "CZK",
        false,
        [],
        ["fullTaxDocument 2026-000010"],
        0,
        [{ method: "transfer", total: 1_327_000 }],
      ],
      [
        "2026-05-31",
        "CZK",
        true,
        ["takenBack 2026-A-000051 nahrazen 2026-000058"],
        ["fullTaxDocument 2026-000058"],
        -20_000,
        [{ method: "card", total: 0 }],
      ],
    ])
  })

  test("sums the month to the export's summary of its days of supply, each currency apart, the days before it apart (closing/0022)", () => {
    const csv = table(
      formatDocumentsCsv(documents, null, "summary", accountRates)
    )
    const { month, earlier } = summarizeMonth(
      summarizeByDay(
        summarizeDocuments(documents, null).map(describeSummaryRow),
        "2026-06-01"
      )
    )
    const csvSums = (rows: ReadonlyArray<Record<string, string>>) => {
      const csvSum = (column: string) =>
        rows.reduce((total, row) => total + minor(row[column] ?? ""), 0)
      return {
        base21: csvSum("Základ 21 %"),
        tax21: csvSum("DPH 21 %"),
        base12: csvSum("Základ 12 %"),
        tax12: csvSum("DPH 12 %"),
        exempt: csvSum("Osvobozeno"),
        outside: csvSum("Bez DPH"),
        tip: csvSum("Spropitné"),
        rounding: csvSum("Zaokrouhlení"),
        overpayment: csvSum("Přeplatek"),
        total: csvSum("Celkem"),
        count: csvSum("Počet dokladů") / 100,
      }
    }
    const periodOf = ({ sums, documentCount }: (typeof month)[number]) => ({
      base21: sums.rates.get(2100)?.base ?? 0,
      tax21: sums.rates.get(2100)?.tax ?? 0,
      base12: sums.rates.get(1200)?.base ?? 0,
      tax12: sums.rates.get(1200)?.tax ?? 0,
      exempt: sums.rates.get(0)?.total ?? 0,
      outside: sums.rates.get(null)?.total ?? 0,
      tip: sums.tip,
      rounding: sums.rounding,
      overpayment: sums.overpayment,
      total: sums.total,
      count: documentCount,
    })

    expect(month.map(({ currency }) => currency).toSorted()).toEqual([
      "CZK",
      "EUR",
    ])
    for (const period of month)
      expect(periodOf(period)).toEqual(
        csvSums(
          csv.filter(
            (row) =>
              (row["Den plnění"] ?? "") >= "2026-06-01" &&
              row.Měna === period.currency
          )
        )
      )
    expect(earlier.map(periodOf)).toEqual([
      csvSums(csv.filter((row) => (row["Den plnění"] ?? "") < "2026-06-01")),
    ])
    for (const { sums, byMethod } of [...month, ...earlier])
      expect(byMethod.reduce((total, part) => total + part.total, 0)).toBe(
        sums.total
      )
  })
})
