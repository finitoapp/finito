import { describe, expect, test } from "vitest"

import type { PaymentId } from "../payment/payment-types.ts"
import type { RefundId } from "../refund/refund-types.ts"
import type {
  CorrectiveDocumentContent,
  DocumentLine,
  DocumentSeller,
  SaleDocumentContent,
} from "../tax-document/tax-document-types.ts"
import {
  type DocumentBusinessActivities,
  type ExportedClosing,
  type ExportedDocument,
  type ExportedEntry,
  formatBitcoinCsv,
  formatClosingSummaryCsv,
  formatClosingsCsv,
  formatDocumentsCsv,
  formatMovementsCsv,
  splitByWeights,
} from "./closing-csv.ts"
import type {
  ClosingContent,
  ClosingEntryContent,
  ClosingEntryPart,
  ClosingId,
} from "./closing-types.ts"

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

const part = (
  method: ClosingEntryPart["method"],
  amount: number,
  extra: Partial<ClosingEntryPart> = {}
): ClosingEntryPart => ({
  transactionId: `transaction-${method}`,
  method,
  amount,
  sats: null,
  exchangeRate: null,
  exchangeRateFetchedAt: null,
  cardAuthCode: null,
  cardSequenceNumber: null,
  ...extra,
})

const entryContent = (
  content: Partial<ClosingEntryContent>
): ClosingEntryContent => ({
  movedAt: Date.parse("2026-06-05T08:00:00Z"),
  suppliedOn: "2026-06-05",
  late: false,
  method: "cashRegister",
  currency: "CZK",
  amount: 0,
  goods: 0,
  tip: 0,
  rounding: 0,
  overpayment: 0,
  parts: [],
  vat: [],
  documents: [],
  paymentNumber: null,
  deviceId: "device-till",
  deviceName: "Pokladna",
  originalDocumentNumber: null,
  cashHanded: null,
  ...content,
})

const entry = (
  kind: ExportedEntry["kind"],
  key: string,
  content: Partial<ClosingEntryContent>,
  extra: Partial<ExportedEntry> = {}
): ExportedEntry => ({
  movementKey: `${kind}:${key}`,
  kind,
  paymentId: `payment-${key}` as PaymentId,
  refundId: null,
  correctsClosingId: null,
  content: entryContent(content),
  ...extra,
})

const cashSale = entry("sale", "cash", {
  method: "cashRegister",
  amount: 12_250,
  goods: 12_100,
  tip: 200,
  rounding: -50,
  parts: [part("cashRegister", 12_250)],
  vat: [
    {
      ratePercentage: 21,
      rateName: "Základní",
      base: 10_000,
      tax: 2_100,
      total: 12_100,
    },
  ],
  documents: [{ id: "document-1", number: "2026-000001" }],
  paymentNumber: 7,
})

const splitSale = entry("sale", "split", {
  method: "cardSwitchio",
  amount: 11_200,
  goods: 11_200,
  parts: [
    part("cashRegister", 5_600),
    part("cardSwitchio", 5_600, {
      cardAuthCode: "A1B2",
      cardSequenceNumber: "000042",
    }),
  ],
  vat: [
    {
      ratePercentage: 12,
      rateName: "Snížená",
      base: 10_000,
      tax: 1_200,
      total: 11_200,
    },
  ],
  documents: [{ id: "document-2", number: "2026-000002" }],
  paymentNumber: 8,
})

const cashRefund = entry(
  "refund",
  "cash",
  {
    amount: -2_420,
    goods: -2_420,
    parts: [part("cashRegister", -2_420)],
    vat: [
      {
        ratePercentage: 21,
        rateName: "Základní",
        base: -2_000,
        tax: -420,
        total: -2_420,
      },
    ],
    documents: [{ id: "document-3", number: "2026-000003" }],
    paymentNumber: 7,
    originalDocumentNumber: "2026-000001",
    cashHanded: 2_420,
  },
  { refundId: "refund-cash" as RefundId }
)

const lateBitcoinSale = entry("sale", "bitcoin", {
  movedAt: Date.parse("2026-06-03T10:00:00Z"),
  suppliedOn: "2026-06-03",
  late: true,
  method: "spark",
  amount: 25_000,
  goods: 25_000,
  parts: [
    part("spark", 25_000, {
      sats: 16_000,
      exchangeRate: 1_550_000,
      exchangeRateFetchedAt: Date.parse("2026-06-03T09:59:00Z"),
    }),
  ],
  vat: [
    {
      ratePercentage: null,
      rateName: null,
      base: 25_000,
      tax: 0,
      total: 25_000,
    },
  ],
})

const closingContent: ClosingContent = {
  number: "Z-2026-0002",
  periodFrom: Date.parse("2026-06-04T16:00:00Z"),
  previousNumber: "Z-2026-0001",
  deviceName: "Pokladna",
  takenOverFrom: null,
  tipOwner: "employees",
  bitcoinOwner: "owner",
  entryCount: 4,
  totals: [{ currency: "CZK", amount: 46_030 }],
  heldBack: [
    {
      movementKey: "sale:payment-waits",
      kind: "sale",
      paymentId: "payment-waits",
      refundId: null,
      reason: "documentWaits",
      movedAt: Date.parse("2026-06-05T09:00:00Z"),
      method: "cashRegister",
      currency: "CZK",
      amount: 6_500,
    },
  ],
  cashMovement: [{ currency: "CZK", amount: 41_430 }],
  ownerDeposits: [
    { currency: "CZK", bitcoin: 25_000, carried: 1_000, confirmed: true },
  ],
}

const closing: ExportedClosing = {
  id: "closing-2",
  number: "Z-2026-0002",
  deviceId: "device-till",
  cutoffAt: Date.parse("2026-06-05T18:30:00Z"),
  content: closingContent,
  entries: [lateBitcoinSale, cashSale, splitSale, cashRefund],
  whole: true,
  takenTwice: 0,
}

describe("formatClosingsCsv", () => {
  test("writes a row per closing with its totals, tips, refunds, cash, the owner's deposit and the held back", () => {
    expect(table(formatClosingsCsv([closing], "CZK"))).toEqual([
      expect.objectContaining({
        Uzávěrka: "Z-2026-0002",
        Provedena: "2026-06-05 20:30:00",
        "Období od": "2026-06-04 18:00:00",
        "Období do": "2026-06-05 20:30:00",
        Zařízení: "Pokladna",
        "Předchozí uzávěrka": "Z-2026-0001",
        Úplná: "ano",
        Měna: "CZK",
        "Prodeje (počet)": "3",
        "Vrácení (počet)": "1",
        Tržby: "484,50",
        "Z toho spropitné": "2,00",
        "Spropitné patří": "zaměstnancům",
        Vráceno: "-24,20",
        Celkem: "460,30",
        "Pohyb hotovosti": "414,30",
        "Bitcoin patří": "majiteli",
        "Vklad majitele za bitcoin": "250,00",
        "Vklad převedený z dřívějška": "10,00",
        "Vklad potvrzen": "ano",
        "Zadrženo (počet)": "1",
        "Zadrženo (částka)": "65,00",
        "Doklady od": "2026-000001",
        "Doklady do": "2026-000003",
        "Pozdě (počet)": "1",
        "ID uzávěrky": "closing-2",
      }),
    ])
  })
})

describe("formatClosingSummaryCsv", () => {
  test("books each closing, day, kind, method and rate signed, with tips, rounding and the owner's deposit outside the base", () => {
    const rows = table(formatClosingSummaryCsv([closing]))
    const pick = (row: Record<string, string>) => [
      row["Den plnění"],
      row.Pozdě,
      row.Pohyb,
      row["Způsob platby"],
      row["Druh dokladu"],
      row.Řádek,
      row["Sazba DPH"],
      row.Základ,
      row.DPH,
      row.Celkem,
      row["Spropitné patří"],
    ]

    expect(rows.map(pick)).toEqual([
      [
        "2026-06-03",
        "ano",
        "prodej",
        "bitcoin (Spark)",
        "interní doklad",
        "zboží",
        "bez sazby",
        "250,00",
        "0,00",
        "250,00",
        "",
      ],
      [
        "2026-06-05",
        "ne",
        "prodej",
        "hotovost",
        "pokladní doklad",
        "zboží",
        "21",
        "100,00",
        "21,00",
        "121,00",
        "",
      ],
      [
        "2026-06-05",
        "ne",
        "prodej",
        "hotovost",
        "pokladní doklad",
        "spropitné",
        "mimo základ",
        "",
        "",
        "2,00",
        "zaměstnancům",
      ],
      [
        "2026-06-05",
        "ne",
        "prodej",
        "hotovost",
        "pokladní doklad",
        "zaokrouhlení",
        "mimo základ",
        "",
        "",
        "-0,50",
        "",
      ],
      [
        "2026-06-05",
        "ne",
        "prodej",
        "hotovost",
        "pokladní doklad",
        "zboží",
        "12",
        "50,00",
        "6,00",
        "56,00",
        "",
      ],
      [
        "2026-06-05",
        "ne",
        "prodej",
        "karta (SwitchioPay)",
        "interní doklad",
        "zboží",
        "12",
        "50,00",
        "6,00",
        "56,00",
        "",
      ],
      [
        "2026-06-05",
        "ne",
        "vrácení",
        "hotovost",
        "pokladní doklad",
        "zboží",
        "21",
        "-20,00",
        "-4,20",
        "-24,20",
        "",
      ],
      [
        "2026-06-05",
        "ne",
        "vklad majitele",
        "hotovost",
        "pokladní doklad",
        "vklad majitele za bitcoin",
        "mimo základ",
        "",
        "",
        "250,00",
        "",
      ],
      [
        "2026-06-05",
        "ne",
        "vklad majitele",
        "hotovost",
        "pokladní doklad",
        "úhrada dluhu majitele za bitcoin",
        "mimo základ",
        "",
        "",
        "10,00",
        "",
      ],
    ])
  })

  test("books an unconfirmed deposit as owed by the owner, not as cash", () => {
    const owed: ExportedClosing = {
      ...closing,
      entries: [],
      content: {
        ...closingContent,
        ownerDeposits: [
          {
            currency: "CZK",
            bitcoin: 25_000,
            carried: 1_000,
            confirmed: false,
          },
        ],
      },
    }

    expect(table(formatClosingSummaryCsv([owed]))).toEqual([
      expect.objectContaining({
        "Způsob platby": "pohledávka za majitelem",
        "Druh dokladu": "interní doklad",
        Řádek: "dluh majitele za bitcoin",
        Celkem: "250,00",
      }),
    ])
  })
})

describe("splitByWeights", () => {
  test("splits in proportion, the shares adding up exactly, a half away from zero", () => {
    expect(splitByWeights(100, [1, 1, 1])).toEqual([33, 34, 33])
    expect(splitByWeights(-5, [1, 1])).toEqual([-3, -2])
    expect(splitByWeights(7, [0, 0])).toEqual([7, 0])
  })
})

describe("formatMovementsCsv", () => {
  test("prints a payment's number as its entry froze it, with its device's code, and an older entry's bare serial", () => {
    const closed = (content: Partial<ClosingEntryContent>, key: string) => ({
      entry: entry("sale", key, content),
      closing: { id: closing.id, number: closing.number },
      reason: null,
    })
    const rows = table(
      formatMovementsCsv(
        [
          closed({ paymentNumber: 17, formattedPaymentNumber: "B-17" }, "b"),
          closed({ paymentNumber: 17 }, "before-codes"),
        ],
        new Map()
      )
    )

    expect(rows.map((row) => row["Číslo platby"])).toEqual(["B-17", "17"])
  })

  test("lists closed movements as frozen and unclosed ones with why, with refund, card and bitcoin details", () => {
    const correction = entry(
      "correction",
      "cash",
      { amount: -12_250, parts: [part("cashRegister", -12_250)] },
      {
        movementKey: "correction:sale:payment-cash@closing-1",
        correctsClosingId: "closing-1" as ClosingId,
      }
    )
    const rows = table(
      formatMovementsCsv(
        [
          ...[lateBitcoinSale, splitSale, cashRefund, correction].map(
            (closed) => ({
              entry: closed,
              closing: { id: closing.id, number: closing.number },
              reason: null,
            })
          ),
          {
            entry: entry("sale", "waits", { amount: 6_500, goods: 6_500 }),
            closing: null,
            reason: "documentWaits",
          },
        ],
        new Map([["closing-1", "Z-2026-0001"]])
      )
    )

    expect(rows).toEqual([
      expect.objectContaining({
        Stav: "v uzávěrce",
        Uzávěrka: "Z-2026-0002",
        Pohyb: "prodej",
        Okamžik: "2026-06-03 12:00:00",
        "Den plnění": "2026-06-03",
        Pozdě: "ano",
        "Způsob platby": "bitcoin (Spark)",
        Sats: "16000",
        Kurz: "1550000",
        "Kurz zjištěn": "2026-06-03 11:59:00",
      }),
      expect.objectContaining({
        "Způsob platby": "karta (SwitchioPay)",
        "Části platby": "hotovost 56,00 + karta (SwitchioPay) 56,00",
        "Autorizační kód": "A1B2",
        "Pořadové číslo transakce": "000042",
        Doklady: "2026-000002",
      }),
      expect.objectContaining({
        Pohyb: "vrácení",
        Celkem: "-24,20",
        "Číslo platby": "7",
        "Původní doklad": "2026-000001",
        "Vydaná hotovost": "24,20",
        "ID vrácení": "refund-cash",
        Zařízení: "Pokladna",
      }),
      expect.objectContaining({
        Pohyb: "oprava",
        Celkem: "-122,50",
        "Opravuje uzávěrku": "Z-2026-0001",
      }),
      expect.objectContaining({
        Stav: "neuzavřeno",
        Důvod: "čeká na doklad",
        Uzávěrka: "",
        Celkem: "65,00",
        "Klíč pohybu": "sale:waits",
      }),
    ])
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
  content: ExportedDocument["content"],
  closingNumbers: ReadonlyArray<string> = []
): ExportedDocument => ({
  id,
  content,
  paymentNumber: "A-12",
  deviceId: "device-till",
  deviceName: "Pokladna",
  closingNumbers,
})

describe("formatDocumentsCsv", () => {
  test("writes a row per document and rate, the document's own amounts on its first row only", () => {
    const rows = table(
      formatDocumentsCsv(
        [
          exported("document-10", saleDocument, ["Z-2026-0002"]),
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
        Uzávěrka: "Z-2026-0002",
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
        Uzávěrka: "",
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

describe("formatBitcoinCsv", () => {
  test("states a Spark wallet's balances and movements, and coins held outside Finito as receipts only", () => {
    const receipt = {
      id: "payment-bitcoin",
      number: "A-9",
      currency: "CZK" as const,
      amount: 25_000,
      exchangeRate: 1_550_000,
      exchangeRateFetchedAt: Date.parse("2026-06-10T07:59:00Z"),
    }
    const rows = table(
      formatBitcoinCsv({
        from: Date.parse("2026-05-31T22:00:00Z"),
        to: Date.parse("2026-06-30T22:00:00Z"),
        bitcoinOwner: "owner",
        accounts: [
          {
            accountId: "account-spark",
            name: "Spark",
            wallet: "spark",
            openingSats: 10_000,
            movements: [
              {
                transactionId: "transaction-in",
                occurredAt: Date.parse("2026-06-10T08:00:00Z"),
                sats: 16_000,
                payment: receipt,
                withdrawnSats: null,
              },
              {
                transactionId: "transaction-out",
                occurredAt: Date.parse("2026-06-20T08:00:00Z"),
                sats: -5_120,
                payment: null,
                withdrawnSats: 5_000,
              },
            ],
          },
          {
            accountId: "account-cashu",
            name: "Cashu",
            wallet: "cashu",
            openingSats: null,
            movements: [
              {
                transactionId: "transaction-cashu-in",
                occurredAt: Date.parse("2026-06-11T08:00:00Z"),
                sats: 800,
                payment: null,
                withdrawnSats: null,
              },
              {
                transactionId: "transaction-cashu-out",
                occurredAt: Date.parse("2026-06-12T08:00:00Z"),
                sats: -500,
                payment: null,
                withdrawnSats: 480,
              },
            ],
          },
        ],
      })
    )

    expect(
      rows.map((row) => [
        row["Mince drží"],
        row["Bitcoin patří"],
        row.Řádek,
        row.Okamžik,
        row.Sats,
        row["Číslo platby"],
        row.Částka,
        row.Kurz,
      ])
    ).toEqual([
      [
        "Finito",
        "majiteli",
        "počáteční stav",
        "2026-06-01 00:00:00",
        "10000",
        "",
        "",
        "",
      ],
      [
        "Finito",
        "majiteli",
        "příjem za platbu",
        "2026-06-10 10:00:00",
        "16000",
        "A-9",
        "250,00",
        "1550000",
      ],
      [
        "Finito",
        "majiteli",
        "výběr",
        "2026-06-20 10:00:00",
        "-5000",
        "",
        "",
        "",
      ],
      [
        "Finito",
        "majiteli",
        "poplatek za výběr",
        "2026-06-20 10:00:00",
        "-120",
        "",
        "",
        "",
      ],
      [
        "Finito",
        "majiteli",
        "konečný stav",
        "2026-07-01 00:00:00",
        "20880",
        "",
        "",
        "1550000",
      ],
      [
        "mimo Finito",
        "majiteli",
        "jiný příjem",
        "2026-06-11 10:00:00",
        "800",
        "",
        "",
        "",
      ],
    ])
    expect(rows.at(4)?.Poznámka).toBe(
      "kurz informativní: poslední kurz platby bitcoinem v období"
    )
  })
})
