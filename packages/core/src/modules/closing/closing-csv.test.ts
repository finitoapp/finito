import { describe, expect, test } from "vitest"

import type {
  CorrectiveDocumentContent,
  DocumentLine,
  DocumentSeller,
  SaleDocumentContent,
} from "../tax-document/tax-document-types.ts"
import {
  type DocumentBusinessActivities,
  type ExportedDocument,
  formatDocumentsCsv,
  splitByWeights,
} from "./closing-csv.ts"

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
  },
  lines: [],
  tipLines: [],
  recap: [
    {
      ratePercentage: 21,
      rateName: "Základní",
      base: 1_000_000,
      tax: 210_000,
      total: 1_210_000,
    },
    {
      ratePercentage: 12,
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
      ratePercentage: 21,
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
  paymentNumber: "A-12",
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
        null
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
        "DIČ odběratele": "CZ12345678",
        "Sazba DPH": "21",
        Základ: "10000,00",
        DPH: "2100,00",
        "Celkem za sazbu": "12100,00",
        Spropitné: "50,00",
        "Celkem dokladu": "13270,00",
        "Způsob platby": "převodem",
        "Číslo platby": "A-12",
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
        "Sazba DPH": "bez sazby",
        "Celkem za sazbu": "-121,00",
        "Způsob platby": "",
      }),
      expect.objectContaining({
        Druh: "doklad o zaplacení",
        "Sazba DPH": "bez sazby",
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
  rateName: ratePercentage === null ? null : `${ratePercentage} %`,
})

const espressoMugAndKeypad = [
  line("item-espresso", 21, 10_000),
  line("item-mug", 21, 20_000),
  line("item-keypad", 12, 5_000),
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
              ratePercentage: 21,
              rateName: "Základní",
              base: 24_793,
              tax: 5_207,
              total: 30_000,
            },
            {
              ratePercentage: 12,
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
      businessActivities()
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
          lines: [line("item-espresso", 21, 61), line("item-mug", 21, 61)],
          recap: [
            {
              ratePercentage: 21,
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
      businessActivities()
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
          businessActivities()
        )
      )
    ).toEqual([
      ["Kavárna", "bez sazby", "100,00", "0,00", "100,00"],
      ["Obchod", "bez sazby", "200,00", "0,00", "200,00"],
    ])
  })

  test("weighs a correction of goods by its own lines, and the money of part of a payment by what its document still held", () => {
    const returnedMug: CorrectiveDocumentContent = {
      ...correctiveDocument,
      corrects: "lines",
      lines: [line("item-mug", 21, -20_000)],
      recap: [
        {
          ratePercentage: 21,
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
          ratePercentage: 21,
          rateName: "Základní",
          base: -20_661,
          tax: -4_339,
          total: -25_000,
        },
        {
          ratePercentage: 12,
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
          )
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
        businessActivities()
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
