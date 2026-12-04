import { format, parseISO } from "date-fns"

import {
  currencyFractionDigits,
  minorUnitsToDecimalString,
} from "../shared/money.ts"
import { Integer } from "../shared/schema.ts"
import type {
  DocumentBuyer,
  DocumentLine,
  DocumentPaymentMethod,
  DocumentRecapRow,
  DocumentSeller,
  TaxDocumentContent,
  TaxDocumentKind,
} from "./tax-document-types.ts"

const documentHeadings = {
  simplifiedTaxDocument: "Zjednodušený daňový doklad",
  receipt: "Doklad o zaplacení",
  fullTaxDocument: "Daňový doklad",
  receiptWithoutBuyer: "Doklad o zaplacení",
} satisfies Record<TaxDocumentKind, string>

const documentDisclaimers = {
  simplifiedTaxDocument: null,
  receipt: null,
  fullTaxDocument: null,
  receiptWithoutBuyer: "Není daňovým dokladem",
} satisfies Record<TaxDocumentKind, string | null>

const paymentMethodNames = {
  cash: "hotově",
  card: "kartou",
  transfer: "převodem",
  qerko: "Qerko",
  bitcoin: "bitcoinem",
} satisfies Record<DocumentPaymentMethod, string>

export const documentRecapColumns = {
  rate: "Sazba",
  base: "Základ",
  vat: "DPH",
  total: "Celkem",
} as const

const withPlainSpaces = (text: string): string => text.replace(/\s/gu, " ")

const halere = new Intl.NumberFormat("cs-CZ", {
  minimumFractionDigits: currencyFractionDigits.CZK,
  maximumFractionDigits: currencyFractionDigits.CZK,
})
const plainNumber = new Intl.NumberFormat("cs-CZ", {
  maximumFractionDigits: 3,
})

const amount = (minorUnits: number): string =>
  withPlainSpaces(
    halere.format(
      Number(
        minorUnitsToDecimalString({
          value: Integer(minorUnits),
          currency: "CZK",
        })
      )
    )
  )
const crowns = (minorUnits: number): string => `${amount(minorUnits)} Kč`
const number = (value: number): string =>
  withPlainSpaces(plainNumber.format(value))

export interface DocumentTextRow {
  readonly label: string
  readonly value: string
}

export interface DocumentTextLine {
  readonly id: string
  readonly name: string
  readonly quantity: string
  readonly unitPrice: string
  readonly unitPriceWithoutVat: string | null
  readonly amount: string
  readonly rate: string | null
  readonly exemption: string | null
  readonly discount: DocumentTextRow | null
}

export interface DocumentTextBuyer {
  readonly label: string
  readonly rows: ReadonlyArray<string>
}

export interface DocumentTextRecapRow {
  readonly rate: string
  readonly base: string | null
  readonly vat: string | null
  readonly total: string
}

export interface DocumentText {
  readonly heading: string
  readonly disclaimer: string | null
  readonly seller: ReadonlyArray<string>
  readonly facts: ReadonlyArray<DocumentTextRow>
  readonly buyer: DocumentTextBuyer | null
  readonly lines: ReadonlyArray<DocumentTextLine>
  readonly recap: ReadonlyArray<DocumentTextRecapRow>
  readonly totals: ReadonlyArray<DocumentTextRow>
  readonly paymentMethod: DocumentTextRow
  readonly eetCode: DocumentTextRow | null
}

const rateText = (ratePercentage: number): string =>
  `${number(ratePercentage / 100)} %`

const sellerText = (
  seller: DocumentSeller,
  kind: TaxDocumentKind
): ReadonlyArray<string> =>
  [
    seller.publicName,
    seller.legalNameAddition === null
      ? seller.legalName
      : `${seller.legalName}, ${seller.legalNameAddition}`,
    `${seller.seatStreet}, ${seller.seatPostalCode} ${seller.seatTown}`,
    `IČO: ${seller.ico}`,
    kind === "receipt" || seller.dic === null
      ? "Neplátce DPH"
      : `DIČ: ${seller.dic}`,
    seller.registerEntry,
    seller.establishmentAddress === null
      ? null
      : `Provozovna: ${seller.establishmentAddress}`,
  ].filter((line): line is string => line !== null)

const buyerText = (buyer: DocumentBuyer): DocumentTextBuyer => ({
  label: "Odběratel",
  rows: [
    buyer.name,
    buyer.seat,
    ...(buyer.dic === null ? [] : [`DIČ: ${buyer.dic}`]),
  ],
})

const lineText = (line: DocumentLine): DocumentTextLine => {
  const isExempt = line.ratePercentage === 0
  return {
    id: line.itemId ?? line.name,
    name: line.name,
    quantity: number(line.quantity),
    unitPrice: amount(line.unitAmount),
    unitPriceWithoutVat:
      line.unitAmountWithoutVat === undefined
        ? null
        : `bez DPH ${amount(line.unitAmountWithoutVat)} za kus`,
    amount: amount(line.amount),
    rate:
      line.ratePercentage === null || isExempt
        ? null
        : rateText(line.ratePercentage),
    exemption: isExempt ? "osvobozeno od DPH" : null,
    discount:
      line.discount === 0
        ? null
        : { label: "Sleva", value: amount(line.discount) },
  }
}

const recapRowText = (row: DocumentRecapRow): DocumentTextRecapRow => {
  const isExempt = row.ratePercentage === 0
  return {
    rate: isExempt ? "Osvobozeno od DPH" : rateText(row.ratePercentage),
    base: isExempt ? null : amount(row.base),
    vat: isExempt ? null : amount(row.tax),
    total: amount(row.total),
  }
}

const amountsAboveZero = (
  rows: ReadonlyArray<{ readonly label: string; readonly amount: number }>
): ReadonlyArray<DocumentTextRow> =>
  rows
    .filter((row) => row.amount !== 0)
    .map((row) => ({ label: row.label, value: crowns(row.amount) }))

export const documentText = (
  document: TaxDocumentContent,
  eetCode: string | null
): DocumentText => ({
  heading: documentHeadings[document.kind],
  disclaimer: documentDisclaimers[document.kind],
  seller: sellerText(document.seller, document.kind),
  facts: [
    { label: "Číslo", value: document.number },
    {
      label: "Vystaveno",
      value: format(
        parseISO(`${document.issuedOn}T${document.issuedAtTime}`),
        "d. M. yyyy H:mm"
      ),
    },
    ...(document.suppliedOn === null
      ? []
      : [
          {
            label: "DUZP",
            value: format(parseISO(document.suppliedOn), "d. M. yyyy"),
          },
        ]),
  ],
  buyer: document.buyer === undefined ? null : buyerText(document.buyer),
  lines: document.lines.map(lineText),
  recap: document.recap.map(recapRowText),
  totals: [
    { label: "Celkem", value: crowns(document.goodsTotal) },
    ...amountsAboveZero([
      { label: "Zaokrouhlení", amount: document.rounding },
      { label: "Spropitné", amount: document.tip },
      { label: "Přeplatek", amount: document.overpayment },
    ]),
    { label: "Zaplaceno", value: crowns(document.paid) },
  ],
  paymentMethod: {
    label: "Platba",
    value: paymentMethodNames[document.paymentMethod],
  },
  eetCode: eetCode === null ? null : { label: "EET POK", value: eetCode },
})
