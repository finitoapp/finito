import {
  type CsvColumns,
  csvAmount,
  csvTime,
  formatCsv,
} from "../shared/csv-utils.ts"
import { roundMinorUnits, sum } from "../shared/money.ts"
import {
  paymentMethodNames,
  refundMethodNames,
} from "../tax-document/tax-document-text.ts"
import type {
  CorrectionReason,
  CorrectiveDocumentContent,
  DocumentLine,
  SaleDocumentContent,
  TaxDocumentContent,
} from "../tax-document/tax-document-types.ts"
import { isCorrectiveDocument } from "../tax-document/tax-document-utils.ts"
import type {
  ClosingEntryContent,
  ClosingMethod,
  MovementKind,
} from "./closing-types.ts"

/*
 * The accountant's list of documents (closing/0014) and the list of sales
 * (closing/0015). Headers and values are
 * Czech in every language of the app, as a document's own wording is
 * (tax-document/0006): these are records, not screens, so no translation
 * keys.
 */

/**
 * `amount` split in proportion to `weights`, each share rounded so the
 * shares add up to it exactly; all of it to the first when the weights add
 * up to zero.
 */
export const splitByWeights = (
  amount: number,
  weights: ReadonlyArray<number>
): ReadonlyArray<number> => {
  const whole = sum(weights)
  if (whole === 0) return weights.map((_, index) => (index === 0 ? amount : 0))
  let running = 0
  let before = 0
  return weights.map((weight) => {
    running += weight
    const upTo = roundMinorUnits((amount * running) / whole)
    const share = upTo - before
    before = upTo
    return share
  })
}

/** A document issued in the period. */
export interface ExportedDocument {
  readonly id: string
  readonly content: TaxDocumentContent
  readonly deviceId: string
  readonly deviceName: string | null
}

/**
 * What splits `doklady.csv` by business activity (closing/0012), read while
 * the account has business activities on.
 */
export interface DocumentBusinessActivities {
  /** The default's name, which takes a line naming no other one and a row no line weighs. */
  readonly defaultName: string
  /** The name of each item's business activity, by item id; an item not here is the default's. */
  readonly nameOfItem: ReadonlyMap<string, string>
  /**
   * By the id of a correction taking back part of a payment, what the
   * document it corrects still held when it was issued: its lines and those
   * its earlier corrections took back, which weigh the money no line of the
   * correction names.
   */
  readonly heldLines: ReadonlyMap<string, ReadonlyArray<DocumentLine>>
}

interface DocumentRow {
  readonly document: ExportedDocument
  readonly sale: SaleDocumentContent | null
  readonly correction: CorrectiveDocumentContent | null
  /** Amounts of the whole document stand on its first row only, so a column sums. */
  readonly first: boolean
  readonly ratePercentage: number | null
  readonly rateName: string | null
  readonly base: number
  readonly tax: number
  readonly total: number
  /** Its business activity's name; `null` while business activities are off. */
  readonly businessActivity: string | null
}

export type RateAmounts = Pick<
  DocumentRow,
  "ratePercentage" | "rateName" | "base" | "tax" | "total"
>

export type ActivityAmounts = RateAmounts & {
  readonly businessActivity: string
}

const saleKindLabels = {
  simplifiedTaxDocument: "zjednodušený daňový doklad",
  fullTaxDocument: "daňový doklad",
  receipt: "doklad o zaplacení",
  receiptWithoutBuyer: "doklad o zaplacení (není daňovým dokladem)",
} satisfies Record<SaleDocumentContent["kind"], string>

const correctionReasonLabels = {
  refund: "vrácení platby",
  duplicate: "duplicitní doklad",
} satisfies Record<CorrectionReason, string>

const documentKindLabel = ({ sale, correction }: DocumentRow): string =>
  sale !== null
    ? saleKindLabels[sale.kind]
    : correction?.kind === "correctiveTaxDocument"
      ? "opravný daňový doklad"
      : correction?.reason === "duplicate"
        ? "storno dokladu"
        : "doklad o vrácení platby"

/** A correction that takes back money no line of its own names. */
const correctsPartOfPayment = (content: ExportedDocument["content"]): boolean =>
  isCorrectiveDocument(content) && content.corrects !== "lines"

/** A line's money at its rate, under the name of its item's business activity. */
export interface ActivityLine {
  readonly businessActivity: string
  readonly ratePercentage: number | null
  readonly amount: number
}

/** Each business activity's money among `lines` at `ratePercentage`. */
const weighLines = (
  lines: ReadonlyArray<ActivityLine>,
  ratePercentage: number | null
): ReadonlyMap<string, number> => {
  const weights = new Map<string, number>()
  for (const line of lines) {
    if (line.ratePercentage !== ratePercentage) continue
    weights.set(
      line.businessActivity,
      (weights.get(line.businessActivity) ?? 0) + line.amount
    )
  }
  return weights
}

/**
 * Each business activity's money in one rate's row (closing/0012), adding
 * up to the row's total: the row's own lines at that rate (`own`), and what
 * they leave over the lines that weigh it (`rest`), in proportion, as the
 * issuer reckons it.
 */
const rateWeights = (
  rate: RateAmounts,
  own: ReadonlyArray<ActivityLine>,
  rest: ReadonlyArray<ActivityLine>
): ReadonlyArray<readonly [string, number]> => {
  const ownWeights = weighLines(own, rate.ratePercentage)
  const left = rate.total - sum([...ownWeights.values()])
  const held = [...weighLines(rest, rate.ratePercentage)].filter(
    ([, weight]) => weight > 0
  )
  const restShares = splitByWeights(
    left,
    held.map(([, weight]) => weight)
  )
  const weights = new Map(ownWeights)
  for (const [index, [activity]] of held.entries())
    weights.set(
      activity,
      (weights.get(activity) ?? 0) + (restShares[index] ?? 0)
    )
  return [...weights].filter(([, weight]) => weight !== 0)
}

/**
 * Each rate's row divided over the business activities of its money
 * (`rateWeights`), its total and tax each so the shares add up exactly and
 * its base as the rest, so every row's base and tax make its total; the
 * rate-less row likewise. A row no money weighs is the default's. Rows go
 * by business activity, the default first, so the own amounts on the first
 * row are the default's: a tip, rounding or money above the goods
 * (`outsideGoods`) belongs to no item, and gets an empty row of the default
 * when no goods of it give one.
 */
export const splitByBusinessActivity = ({
  rates,
  own,
  rest,
  outsideGoods,
  defaultName,
}: {
  readonly rates: ReadonlyArray<RateAmounts>
  readonly own: ReadonlyArray<ActivityLine>
  readonly rest: ReadonlyArray<ActivityLine>
  readonly outsideGoods: boolean
  readonly defaultName: string
}): ReadonlyArray<ActivityAmounts> => {
  const split = rates.flatMap((rate): ReadonlyArray<ActivityAmounts> => {
    const shares = rateWeights(rate, own, rest)
    const amounts = shares.map(([, weight]) => weight)
    if (sum(amounts) === 0) return [{ ...rate, businessActivity: defaultName }]
    const taxes = splitByWeights(rate.tax, amounts)
    const totals = splitByWeights(rate.total, amounts)
    return shares.map(([businessActivity], index) => {
      const tax = taxes[index] ?? 0
      const total = totals[index] ?? 0
      return { ...rate, businessActivity, base: total - tax, tax, total }
    })
  })
  const rank = ({ businessActivity }: ActivityAmounts) =>
    businessActivity === defaultName ? 0 : 1
  const rows = split.toSorted(
    (one, other) =>
      rank(one) - rank(other) ||
      one.businessActivity.localeCompare(other.businessActivity, "cs")
  )
  return outsideGoods && rows[0]?.businessActivity !== defaultName
    ? [
        {
          ratePercentage: null,
          rateName: null,
          base: 0,
          tax: 0,
          total: 0,
          businessActivity: defaultName,
        },
        ...rows,
      ]
    : rows
}

/** A document's lines under their items' business activities. */
const activityLinesOf = (
  lines: ReadonlyArray<DocumentLine>,
  { defaultName, nameOfItem }: DocumentBusinessActivities
): ReadonlyArray<ActivityLine> =>
  lines.map((line) => ({
    businessActivity:
      (line.itemId === null ? undefined : nameOfItem.get(line.itemId)) ??
      defaultName,
    ratePercentage: line.ratePercentage,
    amount: line.amount + line.discount,
  }))

/**
 * A row per VAT rate, and one without a rate for the goods no rate covers;
 * with business activities on, each split by them (closing/0012).
 */
const documentRows = (
  document: ExportedDocument,
  activities: DocumentBusinessActivities | null
): ReadonlyArray<DocumentRow> => {
  const { content } = document
  const correction = isCorrectiveDocument(content) ? content : null
  const sale = isCorrectiveDocument(content) ? null : content
  const goods = sale?.goodsTotal ?? correction?.total ?? 0
  const rest = goods - sum(content.recap.map(({ total }) => total))
  const rates = [
    ...content.recap,
    ...(rest !== 0 || content.recap.length === 0
      ? [
          {
            ratePercentage: null,
            rateName: null,
            base: rest,
            tax: 0,
            total: rest,
          },
        ]
      : []),
  ]
  const rows: ReadonlyArray<
    RateAmounts & Pick<DocumentRow, "businessActivity">
  > =
    activities === null
      ? rates.map((rate) => ({ ...rate, businessActivity: null }))
      : splitByBusinessActivity({
          rates,
          own: activityLinesOf(content.lines, activities),
          // A correction of part of a payment weighs the money no line of
          // its own names by what the original still held (`heldLines`).
          rest: activityLinesOf(
            correctsPartOfPayment(content)
              ? [
                  ...(activities.heldLines.get(document.id) ?? []),
                  ...content.lines,
                ]
              : content.lines,
            activities
          ),
          outsideGoods:
            sale !== null &&
            (sale.tip !== 0 || sale.rounding !== 0 || sale.overpayment !== 0),
          defaultName: activities.defaultName,
        })
  return rows.map((row, index) => ({
    document,
    sale,
    correction,
    first: index === 0,
    ...row,
  }))
}

const ofFirst = (
  row: DocumentRow,
  amount: number | undefined
): string | null =>
  row.first && amount !== undefined
    ? csvAmount(amount, row.document.content.currency)
    : null

const documentColumns: CsvColumns<DocumentRow> = [
  ["Číslo dokladu", (row) => row.document.content.number],
  ["Druh", documentKindLabel],
  ["Vystaveno dne", (row) => row.document.content.issuedOn],
  ["Vystaveno v", (row) => row.document.content.issuedAtTime],
  [
    "Den plnění",
    ({ sale, correction }) =>
      sale === null
        ? (correction?.correctedOn ?? null)
        : (sale.suppliedOn ?? sale.issuedOn),
  ],
  ["Opravuje doklad", (row) => row.correction?.originalNumber ?? null],
  ["Nahrazuje doklad", (row) => row.sale?.replacedNumber ?? null],
  [
    "Důvod opravy",
    ({ correction }) =>
      correction === null ? null : correctionReasonLabels[correction.reason],
  ],
  ["Odběratel", (row) => row.document.content.buyer?.name ?? null],
  ["Sídlo odběratele", (row) => row.document.content.buyer?.address ?? null],
  ["DIČ odběratele", (row) => row.document.content.buyer?.vatNumber ?? null],
  ["Sazba DPH", (row) => row.ratePercentage ?? "bez sazby"],
  ["Název sazby", (row) => row.rateName],
  ["Měna", (row) => row.document.content.currency],
  ["Základ", (row) => csvAmount(row.base, row.document.content.currency)],
  ["DPH", (row) => csvAmount(row.tax, row.document.content.currency)],
  [
    "Celkem za sazbu",
    (row) => csvAmount(row.total, row.document.content.currency),
  ],
  ["Spropitné", (row) => ofFirst(row, row.sale?.tip)],
  ["Zaokrouhlení", (row) => ofFirst(row, row.sale?.rounding)],
  ["Přeplatek", (row) => ofFirst(row, row.sale?.overpayment)],
  [
    "Celkem dokladu",
    (row) => ofFirst(row, row.sale?.paid ?? row.correction?.total),
  ],
  [
    "Způsob platby",
    ({ sale, correction }) =>
      sale !== null
        ? paymentMethodNames[sale.paymentMethod]
        : correction === null || correction.refundMethod === null
          ? null
          : refundMethodNames[correction.refundMethod],
  ],
  ["Zařízení", (row) => row.document.deviceName ?? row.document.deviceId],
  ["ID dokladu", (row) => row.document.id],
]

/**
 * `doklady.csv`: a row per document and VAT rate, every document issued in
 * the period, a surplus one and its cancel included (tax-document/0018).
 * With `businessActivities`, a row per document, rate and business activity,
 * named in a last column (closing/0012); without, the file as it always was.
 */
export const formatDocumentsCsv = (
  documents: ReadonlyArray<ExportedDocument>,
  businessActivities: DocumentBusinessActivities | null
): string =>
  formatCsv(
    businessActivities === null
      ? documentColumns
      : [...documentColumns, ["Činnost", (row) => row.businessActivity]],
    documents.flatMap((document) => documentRows(document, businessActivities))
  )

// prodeje.csv

/** A sale, its extra money or a refund of the period, as a closing's movement. */
export interface ExportedSale {
  readonly kind: Exclude<MovementKind, "correction">
  readonly paymentId: string
  readonly content: ClosingEntryContent
  readonly tableName: string | null
  /** Its lines under their business activities, and those that weigh the money they leave (closing/0012). */
  readonly own: ReadonlyArray<ActivityLine>
  readonly rest: ReadonlyArray<ActivityLine>
}

interface SaleRow extends RateAmounts {
  readonly sale: ExportedSale
  /** Amounts of the whole movement stand on its first row only, so a column sums. */
  readonly first: boolean
  readonly businessActivity: string | null
}

const saleMovementLabels = {
  sale: "prodej",
  refund: "vrácení",
  extraMoney: "dodatečná platba",
} satisfies Record<ExportedSale["kind"], string>

const methodLabels = {
  cashRegister: "hotovost",
  cardSwitchio: "karta (SwitchioPay)",
  qerkoTerminal: "karta (terminál Qerko)",
  iban: "bankovní převod",
  qerkoPayment: "Qerko",
  spark: "bitcoin (Spark)",
  cashu: "bitcoin (Cashu)",
  lightningAddress: "bitcoin (Lightning adresa)",
  onchain: "bitcoin (on-chain)",
  outside: "mimo aplikaci",
} satisfies Record<ClosingMethod, string>

/**
 * A row per VAT rate of the movement's goods, which always add up to them,
 * or one without a rate for a movement of no goods; with business
 * activities on (`defaultName`), each split by them (closing/0012).
 */
const saleRows = (
  sale: ExportedSale,
  defaultName: string | null
): ReadonlyArray<SaleRow> => {
  const { content } = sale
  const rates: ReadonlyArray<RateAmounts> =
    content.vat.length === 0
      ? [{ ratePercentage: null, rateName: null, base: 0, tax: 0, total: 0 }]
      : content.vat
  const rows: ReadonlyArray<RateAmounts & { businessActivity: string | null }> =
    defaultName === null
      ? rates.map((rate) => ({ ...rate, businessActivity: null }))
      : splitByBusinessActivity({
          rates,
          own: sale.own,
          rest: sale.rest,
          outsideGoods:
            content.tip !== 0 ||
            content.rounding !== 0 ||
            content.overpayment !== 0,
          defaultName,
        })
  return rows.map((row, index) => ({ sale, first: index === 0, ...row }))
}

const ofFirstSale = (row: SaleRow, amount: number): string | null =>
  row.first ? csvAmount(amount, row.sale.content.currency) : null

const saleColumns: CsvColumns<SaleRow> = [
  [
    "Číslo platby",
    ({ sale: { content } }) =>
      content.formattedPaymentNumber ?? content.paymentNumber,
  ],
  ["Druh", ({ sale }) => saleMovementLabels[sale.kind]],
  ["Den plnění", ({ sale }) => sale.content.suppliedOn],
  ["Čas platby", ({ sale }) => csvTime(sale.content.movedAt)],
  ["Stůl", ({ sale }) => sale.tableName],
  ["Sazba DPH", (row) => row.ratePercentage ?? "bez sazby"],
  ["Název sazby", (row) => row.rateName],
  ["Měna", ({ sale }) => sale.content.currency],
  ["Základ", (row) => csvAmount(row.base, row.sale.content.currency)],
  ["DPH", (row) => csvAmount(row.tax, row.sale.content.currency)],
  ["Celkem za sazbu", (row) => csvAmount(row.total, row.sale.content.currency)],
  ["Spropitné", (row) => ofFirstSale(row, row.sale.content.tip)],
  ["Zaokrouhlení", (row) => ofFirstSale(row, row.sale.content.rounding)],
  ["Přeplatek", (row) => ofFirstSale(row, row.sale.content.overpayment)],
  ["Celkem platby", (row) => ofFirstSale(row, row.sale.content.amount)],
  ["Způsob platby", ({ sale }) => methodLabels[sale.content.method]],
  [
    "Číslo dokladu",
    ({ sale }) =>
      sale.content.documents.map(({ number }) => number).join(", ") || null,
  ],
  [
    "Zařízení",
    ({ sale: { content } }) => content.deviceName ?? content.deviceId,
  ],
  ["ID platby", ({ sale }) => sale.paymentId],
]

/**
 * `prodeje.csv` (closing/0015): a row per sale and VAT rate, its extra
 * money, and each refund below zero. With `defaultName`, the name of the
 * default business activity, a row per business activity too, named in a
 * last column (closing/0012).
 */
export const formatSalesCsv = (
  sales: ReadonlyArray<ExportedSale>,
  defaultName: string | null
): string =>
  formatCsv(
    defaultName === null
      ? saleColumns
      : [...saleColumns, ["Činnost", (row) => row.businessActivity]],
    sales.flatMap((sale) => saleRows(sale, defaultName))
  )
