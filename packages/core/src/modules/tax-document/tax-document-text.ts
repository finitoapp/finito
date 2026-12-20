import { format, parseISO } from "date-fns"

import { czechUnitName } from "../catalog-item/unit-names.ts"
import {
  currencyFractionDigits,
  minorUnitsToDecimalString,
} from "../shared/money.ts"
import { formatPostalAddress } from "../shared/postal-address.ts"
import { Integer } from "../shared/schema.ts"
import type {
  CorrectionReason,
  CorrectiveDocumentContent,
  CorrectiveDocumentKind,
  DocumentBuyer,
  DocumentLine,
  DocumentPaymentMethod,
  DocumentRecapRow,
  DocumentRefundMethod,
  DocumentSeller,
  SaleDocumentContent,
  SaleDocumentKind,
  TaxDocumentContent,
  TaxDocumentKind,
} from "./tax-document-types.ts"
import { type DocumentEet, isCorrectiveDocument } from "./tax-document-utils.ts"

const saleHeading = "Doklad o zaplacení"

/**
 * A sale document's one heading row (tax-document/0037): a tax document's
 * kind, which says what the paper is, and "Doklad o zaplacení" on a
 * document that is none.
 */
const saleHeadings = {
  simplifiedTaxDocument: "Zjednodušený daňový doklad",
  fullTaxDocument: "Daňový doklad",
  receipt: saleHeading,
  receiptWithoutBuyer: saleHeading,
} satisfies Record<SaleDocumentKind, string>

const correctionHeadings = {
  refund: "Doklad o vrácení platby",
  duplicate: "Storno dokladu",
} satisfies Record<CorrectionReason, string>

/**
 * The second heading row: the kind below a corrective document's heading,
 * and the warning that a VAT payer's receipt without a buyer is no tax
 * document. A sale tax document says its kind in its heading instead
 * (tax-document/0037).
 */
const taxStatuses = {
  simplifiedTaxDocument: null,
  receipt: null,
  fullTaxDocument: null,
  receiptWithoutBuyer: "Není daňovým dokladem",
  correctiveTaxDocument: "Opravný daňový doklad",
  refundReceipt: "Není daňovým dokladem",
} satisfies Record<TaxDocumentKind, string | null>

/**
 * Whether a document states its rates, bases and VAT. A receipt that is not
 * a tax document keeps them for the merchant's records and the accountant's
 * export, but states none (tax-document/0016, tax-document/0033).
 */
const statesVat = {
  simplifiedTaxDocument: true,
  receipt: false,
  fullTaxDocument: true,
  receiptWithoutBuyer: false,
  correctiveTaxDocument: true,
  refundReceipt: false,
} satisfies Record<TaxDocumentKind, boolean>

/** How a document names the way it was paid, as the accountant CSV does too. */
export const paymentMethodNames = {
  cash: "hotově",
  card: "kartou",
  transfer: "převodem",
  qerko: "Qerko",
  bitcoin: "bitcoinem",
} satisfies Record<DocumentPaymentMethod, string>

/** How a document names the way money went back, as the accountant CSV does too. */
export const refundMethodNames = {
  cash: "hotově",
  card: "kartou",
  qerko: "Qerko",
  other: "jinak",
} satisfies Record<DocumentRefundMethod, string>

const correctionLabels = {
  correctiveTaxDocument: {
    refund: { day: "Den opravy", total: "Rozdíl celkem" },
    duplicate: { day: "Den opravy", total: "Rozdíl celkem" },
  },
  refundReceipt: {
    refund: { day: "Den vrácení", total: "Vráceno celkem" },
    duplicate: { day: "Den storna", total: "Rozdíl celkem" },
  },
} satisfies Record<
  CorrectiveDocumentKind,
  Record<CorrectionReason, { readonly day: string; readonly total: string }>
>

const correctionReasons = {
  refund: "Vrácení platby",
  duplicate: "Duplicitní doklad",
} satisfies Record<CorrectionReason, string>

const partOfPaymentLine = "Vrácení části platby"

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

export interface DocumentTextPart {
  readonly paid: string
  readonly ofTheLine: string
}

export interface DocumentTextLine {
  readonly id: string
  readonly name: string
  readonly nameWithQuantity: string
  readonly quantity: string
  readonly unitPrice: string
  readonly part: DocumentTextPart | null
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
  readonly taxStatus: string | null
  readonly seller: ReadonlyArray<string>
  readonly facts: ReadonlyArray<DocumentTextRow>
  readonly buyer: DocumentTextBuyer | null
  readonly lines: ReadonlyArray<DocumentTextLine>
  readonly partOfPayment: string | null
  readonly recap: ReadonlyArray<DocumentTextRecapRow>
  readonly total: DocumentTextRow
  readonly belowTotal: ReadonlyArray<DocumentTextRow>
  readonly method: DocumentTextRow | null
  /**
   * "EET POK" with the code once EET confirmed the document, "EET" with
   * "čeká na potvrzení" until then (tax-document/0036), `null` when EET does not
   * report it.
   */
  readonly eet: DocumentTextRow | null
  /** The merchant's own lines that end the document (tax-document/0025). */
  readonly footer: ReadonlyArray<string>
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
    formatPostalAddress(seller.address),
    `IČO: ${seller.registrationNumber}`,
    kind === "receipt" || seller.vatNumber === null
      ? "Neplátce DPH"
      : `DIČ: ${seller.vatNumber}`,
    seller.registerEntry,
    seller.establishmentAddress === null
      ? null
      : `Provozovna: ${formatPostalAddress(seller.establishmentAddress)}`,
  ].filter((line): line is string => line !== null)

const buyerText = (buyer: DocumentBuyer): DocumentTextBuyer => ({
  label: "Odběratel",
  rows: [
    buyer.name,
    buyer.address,
    ...(buyer.registrationNumber === undefined
      ? []
      : [`IČO: ${buyer.registrationNumber}`]),
    ...(buyer.vatNumber === null ? [] : [`DIČ: ${buyer.vatNumber}`]),
  ],
})

const lineText = (line: DocumentLine): DocumentTextLine => {
  const isExempt = line.ratePercentage === 0
  const unit = line.unit === undefined ? null : czechUnitName(line.unit)
  const quantity =
    unit === null ? number(line.quantity) : `${number(line.quantity)} ${unit}`
  return {
    id: line.itemId ?? line.name,
    name: line.name,
    nameWithQuantity: `${quantity}${unit === null ? "×" : ""} ${line.name}`,
    quantity,
    unitPrice: amount(line.unitAmount),
    part:
      line.partOf === undefined
        ? null
        : {
            paid: `část ${amount(line.amount)}`,
            ofTheLine: `z ${amount(line.partOf)}`,
          },
    unitPriceWithoutVat:
      line.unitAmountWithoutVat === undefined
        ? null
        : `bez DPH ${amount(line.unitAmountWithoutVat)} za ${unit ?? "kus"}`,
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

/** The rows whose amount is not zero: a rounding down is below it. */
const nonZeroAmounts = (
  rows: ReadonlyArray<{ readonly label: string; readonly amount: number }>
): ReadonlyArray<DocumentTextRow> =>
  rows
    .filter((row) => row.amount !== 0)
    .map((row) => ({ label: row.label, value: crowns(row.amount) }))

const day = (isoDay: string): string => format(parseISO(isoDay), "d. M. yyyy")

const issuedAt = (document: TaxDocumentContent): DocumentTextRow => ({
  label: "Vystaveno",
  value: format(
    parseISO(`${document.issuedOn}T${document.issuedAtTime}`),
    "d. M. yyyy H:mm"
  ),
})

type KindText = Pick<
  DocumentText,
  "heading" | "facts" | "partOfPayment" | "total" | "belowTotal" | "method"
>

const saleText = (document: SaleDocumentContent): KindText => ({
  heading:
    document.seller.vatNumber === null
      ? saleHeading
      : saleHeadings[document.kind],
  facts: [
    { label: "Číslo", value: document.number },
    ...(document.replacedNumber === undefined
      ? []
      : [{ label: "Nahrazuje", value: document.replacedNumber }]),
    issuedAt(document),
    ...(document.suppliedOn === null
      ? []
      : [{ label: "DUZP", value: day(document.suppliedOn) }]),
  ],
  partOfPayment: null,
  total: { label: "Celkem", value: crowns(document.goodsTotal) },
  belowTotal: [
    ...nonZeroAmounts([
      { label: "Zaokrouhlení", amount: document.rounding },
      { label: "Spropitné", amount: document.tip },
      { label: "Přeplatek", amount: document.overpayment },
    ]),
    { label: "Zaplaceno", value: crowns(document.paid) },
  ],
  method: {
    label: "Platba",
    value: paymentMethodNames[document.paymentMethod],
  },
})

/**
 * What a cancel takes back beyond the goods, and the whole of it when that
 * differs (tax-document/0034).
 */
const cancelledBeyondGoods = (
  document: CorrectiveDocumentContent
): ReadonlyArray<DocumentTextRow> => {
  const { cancelledDocument } = document
  if (cancelledDocument === undefined) return []
  const beyondGoods = nonZeroAmounts([
    { label: "Zaokrouhlení", amount: cancelledDocument.rounding },
    { label: "Spropitné", amount: cancelledDocument.tip },
    { label: "Přeplatek", amount: cancelledDocument.overpayment },
  ])
  return beyondGoods.length === 0
    ? []
    : [
        ...beyondGoods,
        {
          label: "Storno celkem",
          value: crowns(
            document.total +
              cancelledDocument.rounding +
              cancelledDocument.tip +
              cancelledDocument.overpayment
          ),
        },
      ]
}

const correctionText = (document: CorrectiveDocumentContent): KindText => {
  const labels = correctionLabels[document.kind][document.reason]
  return {
    heading: correctionHeadings[document.reason],
    facts: [
      { label: "Číslo", value: document.number },
      { label: "K dokladu", value: document.originalNumber },
      ...(document.cancelledDocument === undefined
        ? []
        : [
            {
              label: "DUZP dokladu",
              value: day(document.cancelledDocument.suppliedOn),
            },
          ]),
      issuedAt(document),
      { label: labels.day, value: day(document.correctedOn) },
      { label: "Důvod", value: correctionReasons[document.reason] },
    ],
    partOfPayment: document.corrects === "lines" ? null : partOfPaymentLine,
    total: { label: labels.total, value: crowns(document.total) },
    belowTotal: cancelledBeyondGoods(document),
    // A cancel says that no money went back, so nobody books it as money
    // paid out (tax-document/0034).
    method:
      document.refundMethod !== null
        ? {
            label: "Vráceno",
            value: refundMethodNames[document.refundMethod],
          }
        : document.reason === "duplicate"
          ? { label: "Vráceno", value: "nic" }
          : null,
  }
}

/** The EET row a document shows for its EET state (tax-document/0036). */
export const documentEetRow = (eet: DocumentEet): DocumentTextRow | null => {
  switch (eet.type) {
    case "none":
      return null
    case "confirmed":
      return { label: "EET POK", value: eet.pok }
    case "sending":
    case "waiting":
      return { label: "EET", value: "čeká na potvrzení" }
  }
}

export const documentText = (
  document: TaxDocumentContent,
  eet: DocumentEet
): DocumentText => ({
  taxStatus:
    document.seller.vatNumber === null ? null : taxStatuses[document.kind],
  seller: sellerText(document.seller, document.kind),
  buyer: document.buyer === undefined ? null : buyerText(document.buyer),
  lines: document.lines.map((line) =>
    lineText(
      statesVat[document.kind]
        ? line
        : { ...line, ratePercentage: null, rateName: null }
    )
  ),
  recap: statesVat[document.kind] ? document.recap.map(recapRowText) : [],
  ...(isCorrectiveDocument(document)
    ? correctionText(document)
    : saleText(document)),
  eet: documentEetRow(eet),
  footer:
    document.footer === undefined
      ? []
      : document.footer.split("\n").map((line) => line.trim()),
})
