import {
  type CsvColumns,
  csvAmount,
  csvDecimal,
  csvTime,
  formatCsv,
} from "../shared/csv-utils.ts"
import { roundMinorUnits, sum } from "../shared/money.ts"
import type { Currency } from "../shared/schema.ts"
import {
  paymentMethodNames,
  refundMethodNames,
} from "../tax-document/tax-document-text.ts"
import type {
  CorrectionReason,
  CorrectiveDocumentContent,
  DocumentBuyer,
  DocumentLine,
  DocumentPaymentMethod,
  DocumentRefundMethod,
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
  /** The receipt this document replaced (tax-document/0022), which the summary takes back (closing/0018). */
  readonly replaced?: ExportedDocument
  /** The number of the document that replaced this receipt, issued by the time of the export (closing/0018). */
  readonly replacedBy?: string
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

/** What a document is, as both exports and the summary by day name it. */
export type DocumentKind =
  | SaleDocumentContent["kind"]
  | "correctiveTaxDocument"
  | "cancel"
  | "refundReceipt"

const documentKindOf = ({ sale, correction }: DocumentParts): DocumentKind =>
  sale !== null
    ? sale.kind
    : correction?.kind === "correctiveTaxDocument"
      ? "correctiveTaxDocument"
      : correction?.reason === "duplicate"
        ? "cancel"
        : "refundReceipt"

const documentKindLabels = {
  ...saleKindLabels,
  correctiveTaxDocument: "opravný daňový doklad",
  cancel: "storno dokladu",
  refundReceipt: "doklad o vrácení platby",
} satisfies Record<DocumentKind, string>

const documentKindLabel = (parts: DocumentParts): string =>
  documentKindLabels[documentKindOf(parts)]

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

const documentParts = ({
  content,
}: ExportedDocument): Pick<DocumentRow, "sale" | "correction"> =>
  isCorrectiveDocument(content)
    ? { sale: null, correction: content }
    : { sale: content, correction: null }

type DocumentParts = Pick<DocumentRow, "sale" | "correction">

/**
 * A document's own money beyond its goods: a sale's, or what a cancel takes
 * back of its surplus document (tax-document/0034); `undefined` for a
 * refund's correction, which corrects goods only.
 */
const beyondGoodsOf = ({
  sale,
  correction,
}: DocumentParts):
  | Pick<SaleDocumentContent, "rounding" | "tip" | "overpayment">
  | undefined => sale ?? correction?.cancelledDocument

/** A document's whole money: what a sale was paid, or what a correction takes back. */
const documentTotal = (parts: DocumentParts): number | undefined => {
  const { sale, correction } = parts
  if (sale !== null) return sale.paid
  if (correction === null) return undefined
  const beyond = beyondGoodsOf(parts)
  return (
    correction.total +
    (beyond === undefined
      ? 0
      : beyond.rounding + beyond.tip + beyond.overpayment)
  )
}

/**
 * A document's day of supply, which puts its tax in a VAT period: a sale's
 * (its payment's day), a cancel's surplus document's, whose tax it takes
 * back (tax-document/0034), or a refund's correction's day of correcting.
 */
const suppliedOnOf = ({ sale, correction }: DocumentParts): string | null =>
  sale === null
    ? (correction?.cancelledDocument?.suppliedOn ??
      correction?.correctedOn ??
      null)
    : (sale.suppliedOn ?? sale.issuedOn)

/**
 * A row per VAT rate, and one without a rate for the goods no rate covers;
 * with business activities on, each split by them (closing/0012).
 */
const documentRows = (
  document: ExportedDocument,
  activities: DocumentBusinessActivities | null
): ReadonlyArray<DocumentRow> => {
  const { content } = document
  const { sale, correction } = documentParts(document)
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
          outsideGoods: [beyondGoodsOf({ sale, correction })].some(
            (beyond) =>
              beyond !== undefined &&
              (beyond.tip !== 0 ||
                beyond.rounding !== 0 ||
                beyond.overpayment !== 0)
          ),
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

/** A sale document's way of payment, or a correction's way of paying the money back. */
export type DocumentMethod = DocumentPaymentMethod | DocumentRefundMethod

const documentMethodOf = ({
  sale,
  correction,
}: DocumentParts): DocumentMethod | null =>
  sale !== null ? sale.paymentMethod : (correction?.refundMethod ?? null)

const documentMethodNames = {
  ...paymentMethodNames,
  ...refundMethodNames,
} satisfies Record<DocumentMethod, string>

const documentMethodLabel = (parts: DocumentParts): string | null => {
  const method = documentMethodOf(parts)
  return method === null ? null : documentMethodNames[method]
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
  ["Den plnění", suppliedOnOf],
  ["Opravuje doklad", (row) => row.correction?.originalNumber ?? null],
  ["Nahrazuje doklad", (row) => row.sale?.replacedNumber ?? null],
  ["Nahrazen dokladem", (row) => row.document.replacedBy ?? null],
  [
    "Důvod opravy",
    ({ correction }) =>
      correction === null ? null : correctionReasonLabels[correction.reason],
  ],
  ["Odběratel", (row) => row.document.content.buyer?.name ?? null],
  ["Sídlo odběratele", (row) => row.document.content.buyer?.address ?? null],
  [
    "IČO odběratele",
    (row) => row.document.content.buyer?.registrationNumber ?? null,
  ],
  ["DIČ odběratele", (row) => row.document.content.buyer?.vatNumber ?? null],
  [
    "Sazba DPH",
    ({ ratePercentage }) =>
      ratePercentage === null ? null : csvRate(ratePercentage),
  ],
  ["Název sazby", (row) => row.rateName ?? "bez sazby"],
  ["Měna", (row) => row.document.content.currency],
  ["Základ", (row) => csvAmount(row.base, row.document.content.currency)],
  ["DPH", (row) => csvAmount(row.tax, row.document.content.currency)],
  [
    "Celkem za sazbu",
    (row) => csvAmount(row.total, row.document.content.currency),
  ],
  ["Spropitné", (row) => ofFirst(row, beyondGoodsOf(row)?.tip)],
  ["Zaokrouhlení", (row) => ofFirst(row, beyondGoodsOf(row)?.rounding)],
  ["Přeplatek", (row) => ofFirst(row, beyondGoodsOf(row)?.overpayment)],
  ["Celkem dokladu", (row) => ofFirst(row, documentTotal(row))],
  ["Způsob platby", documentMethodLabel],
  ["Zařízení", (row) => row.document.deviceName ?? row.document.deviceId],
  ["ID dokladu", (row) => row.document.id],
]

// Summaries by day (closing/0017)

/** Whether an export sums its records by day, the default, or lists each one (closing/0017). */
export type ExportDetail = "summary" | "records"

type ActivityRate = RateAmounts & { readonly businessActivity: string | null }

/** Goods at one VAT rate, summed. */
export interface RateSums {
  readonly base: number
  readonly tax: number
  readonly total: number
}

/** Goods by rate in hundredths of a percent, `null` for the goods no rate covers. */
export type RateMap = ReadonlyMap<number | null, RateSums>

/**
 * A summed row of a group of records in one business activity, its goods
 * by rate across the row (closing/0017); the group's own amounts stand on
 * its first row, so a column sums.
 */
interface SummaryRow<Item> {
  /** The group's first record, which names what the group shares. */
  readonly head: Item
  readonly items: ReadonlyArray<Item>
  readonly first: boolean
  readonly businessActivity: string | null
  readonly rates: RateMap
}

/**
 * The records grouped by `groupOf`, the groups in the order of their keys,
 * a row per group and business activity, the default first and the others
 * by name, each row's goods summed by rate. The default's row then holds
 * the group's own amounts, as a record's first row does (closing/0012).
 */
const summarize = <Item>(
  items: ReadonlyArray<Item>,
  groupOf: (item: Item) => string,
  rowsOf: (item: Item) => ReadonlyArray<ActivityRate>,
  defaultName: string | null
): ReadonlyArray<SummaryRow<Item>> => {
  const groups = new Map<
    string,
    { readonly head: Item; readonly items: ReadonlyArray<Item> }
  >()
  for (const item of items) {
    const key = groupOf(item)
    const group = groups.get(key)
    groups.set(key, {
      head: group?.head ?? item,
      items: [...(group?.items ?? []), item],
    })
  }
  const activityRank = (businessActivity: string | null) =>
    businessActivity === defaultName ? 0 : 1
  return [...groups]
    .toSorted(([one], [other]) => (one < other ? -1 : one > other ? 1 : 0))
    .flatMap(([, { head, items: members }]) => {
      const activities = new Map<string | null, Map<number | null, RateSums>>()
      for (const row of members.flatMap(rowsOf)) {
        const rates =
          activities.get(row.businessActivity) ??
          new Map<number | null, RateSums>()
        const held = rates.get(row.ratePercentage)
        rates.set(row.ratePercentage, {
          base: (held?.base ?? 0) + row.base,
          tax: (held?.tax ?? 0) + row.tax,
          total: (held?.total ?? 0) + row.total,
        })
        activities.set(row.businessActivity, rates)
      }
      return [...activities]
        .toSorted(
          ([one], [other]) =>
            activityRank(one) - activityRank(other) ||
            (one ?? "").localeCompare(other ?? "", "cs")
        )
        .map(([businessActivity, rates], index) => ({
          head,
          items: members,
          first: index === 0,
          businessActivity,
          rates,
        }))
    })
}

/** A rate in hundredths of a percent as a spreadsheet number: `21`, `10,5`. */
const csvRate = (ratePercentage: number): string =>
  csvDecimal(ratePercentage / 100)

/**
 * The rates a summary has a base and a tax column for: each rate of the
 * account (`accountRates`), the higher first, so every file of an account
 * has the same columns, then each other rate the rows hold; and whether it
 * has `Osvobozeno` for the goods at 0 %, exempt supplies with no tax, while
 * the account or the rows have such a rate (closing/0019). The CSV and the
 * app's summary by day (closing/0020) take their columns from here.
 */
export const summaryRateColumns = (
  rows: ReadonlyArray<{ readonly rates: RateMap }>,
  accountRates: ReadonlyArray<number>
): { readonly rates: ReadonlyArray<number>; readonly exempt: boolean } => {
  const held = rows.flatMap((row) =>
    [...row.rates.keys()].filter((rate) => rate !== null)
  )
  const descending = (rates: ReadonlyArray<number>) =>
    [...new Set(rates)]
      .filter((rate) => rate !== 0)
      .toSorted((one, other) => other - one)
  const fixed = descending(accountRates)
  return {
    rates: [
      ...fixed,
      ...descending(held).filter((rate) => !fixed.includes(rate)),
    ],
    exempt: [...accountRates, ...held].includes(0),
  }
}

/**
 * A base and a tax column for each rate of `summaryRateColumns`,
 * `Osvobozeno` when it says so, then `Bez DPH` for the goods no rate
 * covers. Every cell is filled.
 */
const rateColumns = <Row extends { readonly rates: RateMap }>(
  rows: ReadonlyArray<Row>,
  currencyOf: (row: Row) => Currency,
  accountRates: ReadonlyArray<number>
): CsvColumns<Row> => {
  const { rates, exempt } = summaryRateColumns(rows, accountRates)
  const amount =
    (rate: number | null, part: keyof RateSums) =>
    (row: Row): string =>
      csvAmount(row.rates.get(rate)?.[part] ?? 0, currencyOf(row))
  return [
    ...rates.flatMap(
      (rate) =>
        [
          [`Základ ${csvRate(rate)} %`, amount(rate, "base")],
          [`DPH ${csvRate(rate)} %`, amount(rate, "tax")],
        ] as const
    ),
    ...(exempt ? [["Osvobozeno", amount(0, "total")] as const] : []),
    ["Bez DPH", amount(null, "total")],
  ]
}

/** The sum of `amountOf` over the group, on its first row only. */
const ofGroup = <Item>(
  row: SummaryRow<Item>,
  currency: Currency,
  amountOf: (item: Item) => number | undefined
): string | null =>
  row.first
    ? csvAmount(sum(row.items.map((item) => amountOf(item) ?? 0)), currency)
    : null

/**
 * A document the summary lists on its own (closing/0017): one naming its
 * buyer, an invoice to a business or its correction, which carries the
 * buyer over. The accountant books each in the issued invoices, so the
 * day's sums hold only the till's takings and nothing is booked twice.
 */
const listedAlone = ({ content }: ExportedDocument): boolean =>
  content.buyer !== undefined

/**
 * A summed document, or the taking back of a receipt a tax document for a
 * buyer replaced (`takenBackBy`, closing/0018): the receipt stays in its own
 * day's takings, the tax document is listed alone in full, and the export
 * holding the tax document takes the receipt back on a row of its own, so
 * the supply is counted once whichever periods the two fall in.
 */
type SummaryDocument = ExportedDocument & {
  readonly takenBackBy?: ExportedDocument
}

const signOf = ({ takenBackBy }: SummaryDocument): number =>
  takenBackBy === undefined ? 1 : -1

/**
 * The numbers of a group's documents as each device's first and last, in
 * the order they were issued; another kind or method may sit between them.
 */
const documentNumberRange = (
  documents: ReadonlyArray<ExportedDocument>
): string => {
  const byDevice = new Map<string, string[]>()
  for (const { deviceId, content } of documents)
    byDevice.set(deviceId, [...(byDevice.get(deviceId) ?? []), content.number])
  return [...byDevice.values()]
    .map((numbers) => {
      const [first = "", last = first] = [numbers[0], numbers.at(-1)]
      return first === last ? first : `${first} až ${last}`
    })
    .join(", ")
}

/** A summed row of documents (closing/0017), as `summarizeDocuments` groups them. */
export type DocumentSummaryRow = SummaryRow<SummaryDocument>

const takenBackLabel = "oprava tržby – nahrazeno daňovým dokladem"

/**
 * What a summed row of documents says (closing/0017), the one reading of it
 * that `doklady-souhrn-….csv` writes and the app's summary by day draws
 * (closing/0020), so the two cannot differ.
 */
export interface DocumentSummaryFacts {
  /** The day of supply the row sums, `yyyy-MM-dd`. */
  readonly suppliedOn: string
  /**
   * The day the row is booked on apart from its day of supply: a document
   * listed alone's day of issue, or for a receipt taken back the day of
   * the tax document replacing it (closing/0018).
   */
  readonly issuedOn: string | null
  /**
   * The days the row's documents were issued on, each once and in order;
   * for a receipt taken back, the replacing tax document's.
   */
  readonly issuedOnDays: ReadonlyArray<string>
  /** `takenBack` for a receipt a tax document replaced (closing/0018). */
  readonly kind: DocumentKind | "takenBack"
  readonly method: DocumentMethod | null
  readonly currency: Currency
  /** `Doklady`: each device's first and last document, or the receipt and the tax document replacing it. */
  readonly numbers: string
  /** For a receipt taken back, its number and the replacing tax document's (closing/0018). */
  readonly takenBack: { readonly receipt: string; readonly by: string } | null
  /** How many documents the group sums; `null` for a receipt taken back. */
  readonly count: number | null
  /** A document naming its buyer, listed on its own (closing/0017). */
  readonly listedAlone: boolean
  /** Of a correction listed alone, the number of the document it corrects (closing/0019). */
  readonly corrects: string | null
  /** Of a document listed alone, its buyer (closing/0019). */
  readonly buyer: DocumentBuyer | null
  /** Its business activity's name; `null` while business activities are off. */
  readonly businessActivity: string | null
  /** The group's first row, which holds the group's own amounts. */
  readonly first: boolean
  readonly rates: RateMap
  /** The group's tips on its first row, 0 on the others; so `rounding` and `overpayment`. */
  readonly tip: number
  readonly rounding: number
  readonly overpayment: number
  /**
   * The row's money: its goods, and on the first row all the group holds
   * beyond them, so a group's rows add up to its `Celkem`.
   */
  readonly total: number
  /** The group's `Celkem`, on its first row only. */
  readonly groupTotal: number | null
}

/** The sum of `amountOf` over the group's documents, a receipt taken back below zero. */
const sumOfDocuments = (
  { items }: DocumentSummaryRow,
  amountOf: (parts: DocumentParts) => number | undefined
): number =>
  sum(
    items.map(
      (document) => signOf(document) * (amountOf(documentParts(document)) ?? 0)
    )
  )

/** What `row` says (`DocumentSummaryFacts`). */
export const describeSummaryRow = (
  row: DocumentSummaryRow
): DocumentSummaryFacts => {
  const { head, items, first } = row
  const parts = documentParts(head)
  const { takenBackBy } = head
  // A row of one document naming its buyer names it; a day's sums and a
  // taking back say nothing of it (closing/0019).
  const alone = takenBackBy === undefined && listedAlone(head)
  const groupSum = (amountOf: (parts: DocumentParts) => number | undefined) =>
    first ? sumOfDocuments(row, amountOf) : 0
  const groupTotal = sumOfDocuments(row, documentTotal)
  const groupGoods = sumOfDocuments(
    row,
    ({ sale, correction }) => sale?.goodsTotal ?? correction?.total ?? 0
  )
  return {
    suppliedOn: documentSuppliedOn(head),
    // A row of one document is booked on the day it was issued, the taking
    // back of a receipt on the day of the tax document replacing it.
    issuedOn:
      takenBackBy?.content.issuedOn ??
      (listedAlone(head) ? head.content.issuedOn : null),
    issuedOnDays: [
      ...new Set(
        takenBackBy === undefined
          ? items.map(({ content }) => content.issuedOn).toSorted()
          : [takenBackBy.content.issuedOn]
      ),
    ],
    kind: takenBackBy === undefined ? documentKindOf(parts) : "takenBack",
    method: documentMethodOf(parts),
    currency: head.content.currency,
    numbers:
      takenBackBy === undefined
        ? documentNumberRange(items)
        : `${head.content.number} nahrazen ${takenBackBy.content.number}`,
    takenBack:
      takenBackBy === undefined
        ? null
        : { receipt: head.content.number, by: takenBackBy.content.number },
    count: takenBackBy === undefined ? items.length : null,
    listedAlone: listedAlone(head),
    corrects: alone ? (parts.correction?.originalNumber ?? null) : null,
    buyer: alone ? (head.content.buyer ?? null) : null,
    businessActivity: row.businessActivity,
    first,
    rates: row.rates,
    tip: groupSum((parts) => beyondGoodsOf(parts)?.tip),
    rounding: groupSum((parts) => beyondGoodsOf(parts)?.rounding),
    overpayment: groupSum((parts) => beyondGoodsOf(parts)?.overpayment),
    total:
      sum([...row.rates.values()].map(({ total }) => total)) +
      (first ? groupTotal - groupGoods : 0),
    groupTotal: first ? groupTotal : null,
  }
}

const documentSummaryColumns = (
  rows: ReadonlyArray<DocumentSummaryFacts>,
  accountRates: ReadonlyArray<number>
): CsvColumns<DocumentSummaryFacts> => {
  const ofFirstRow =
    (amountOf: (row: DocumentSummaryFacts) => number | null) =>
    (row: DocumentSummaryFacts): string | null => {
      const amount = amountOf(row)
      return row.first && amount !== null
        ? csvAmount(amount, row.currency)
        : null
    }
  return [
    ["Den plnění", (row) => row.suppliedOn],
    ["Vystaveno dne", (row) => row.issuedOn],
    [
      "Druh",
      ({ kind }) =>
        kind === "takenBack" ? takenBackLabel : documentKindLabels[kind],
    ],
    [
      "Způsob platby",
      ({ method }) => (method === null ? null : documentMethodNames[method]),
    ],
    ["Doklady", (row) => row.numbers],
    ["Počet dokladů", (row) => (row.first ? row.count : null)],
    ["Opravuje doklad", (row) => row.corrects],
    ["Odběratel", (row) => row.buyer?.name ?? null],
    ["Sídlo odběratele", (row) => row.buyer?.address ?? null],
    ["IČO odběratele", (row) => row.buyer?.registrationNumber ?? null],
    ["DIČ odběratele", (row) => row.buyer?.vatNumber ?? null],
    ["Měna", (row) => row.currency],
    ...rateColumns(rows, (row) => row.currency, accountRates),
    ["Spropitné", ofFirstRow((row) => row.tip)],
    ["Zaokrouhlení", ofFirstRow((row) => row.rounding)],
    ["Přeplatek", ofFirstRow((row) => row.overpayment)],
    ["Celkem", ofFirstRow((row) => row.groupTotal)],
  ]
}

/** A document's day of supply (`suppliedOnOf`), or else its day of issue. */
const documentSuppliedOn = (document: ExportedDocument): string =>
  suppliedOnOf(documentParts(document)) ?? document.content.issuedOn

/**
 * The summary's group of a document: its day of supply, kind, way of
 * payment and currency, or the document alone (`listedAlone`), after the
 * day's sums.
 */
const documentGroup = (document: SummaryDocument): string => {
  const { content, takenBackBy } = document
  const day = documentSuppliedOn(document)
  // Its own group, which sorts right before the tax document's.
  if (takenBackBy !== undefined)
    return JSON.stringify([
      day,
      1,
      takenBackBy.content.number,
      takenBackBy.id,
      0,
    ])
  return listedAlone(document)
    ? JSON.stringify([day, 1, content.number, document.id])
    : JSON.stringify([
        day,
        0,
        documentKindLabel(documentParts(document)),
        documentMethodLabel(documentParts(document)),
        content.currency,
      ])
}

/**
 * `doklady.csv`: every document issued in the period, a surplus one and its
 * cancel included (tax-document/0018). By records, a row per document and
 * VAT rate (closing/0014); summed, a row per day of supply, kind, way of
 * payment and currency with its goods by rate across it, a document naming
 * its buyer still on its own, naming it (closing/0017, closing/0019), and
 * a rate column for each of `accountRates`, the account's active rates
 * (closing/0019). With `businessActivities`, each
 * row is split by business activity too, named in a last column
 * (closing/0012).
 */
export const formatDocumentsCsv = (
  documents: ReadonlyArray<ExportedDocument>,
  businessActivities: DocumentBusinessActivities | null,
  detail: ExportDetail,
  accountRates: ReadonlyArray<number>
): string => {
  if (detail === "records")
    return formatCsv(
      businessActivities === null
        ? documentColumns
        : [...documentColumns, ["Činnost", (row) => row.businessActivity]],
      documents.flatMap((document) =>
        documentRows(document, businessActivities)
      )
    )
  const rows = summarizeDocuments(documents, businessActivities).map(
    describeSummaryRow
  )
  const columns = documentSummaryColumns(rows, accountRates)
  return formatCsv(
    businessActivities === null
      ? columns
      : [...columns, ["Činnost", (row) => row.businessActivity]],
    rows
  )
}

/**
 * The documents summed by day (closing/0017): a row per group of
 * `documentGroup` and business activity, in the order of the groups, a
 * receipt a tax document replaced taken back on a row of its own
 * (closing/0018). `doklady-souhrn-….csv` writes these rows, and the app's
 * summary by day draws them (closing/0020).
 */
export const summarizeDocuments = (
  documents: ReadonlyArray<ExportedDocument>,
  businessActivities: DocumentBusinessActivities | null
): ReadonlyArray<DocumentSummaryRow> =>
  summarize(
    documents.flatMap(
      (document): ReadonlyArray<SummaryDocument> =>
        document.replaced === undefined
          ? [document]
          : [document, { ...document.replaced, takenBackBy: document }]
    ),
    documentGroup,
    (document) =>
      documentRows(document, businessActivities).map((row) => ({
        ...row,
        base: signOf(document) * row.base,
        tax: signOf(document) * row.tax,
        total: signOf(document) * row.total,
      })),
    businessActivities?.defaultName ?? null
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
  [
    "Sazba DPH",
    ({ ratePercentage }) =>
      ratePercentage === null ? null : csvRate(ratePercentage),
  ],
  ["Název sazby", (row) => row.rateName ?? "bez sazby"],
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

type SaleSummaryRow = SummaryRow<ExportedSale>

/** The sum over a summary row's movements, on its first row only. */
const ofSales = (
  row: SaleSummaryRow,
  amountOf: (content: ClosingEntryContent) => number
): string | null =>
  ofGroup(row, row.head.content.currency, (sale) => amountOf(sale.content))

const saleSummaryColumns = (
  rows: ReadonlyArray<SaleSummaryRow>,
  accountRates: ReadonlyArray<number>
): CsvColumns<SaleSummaryRow> => [
  ["Den plnění", ({ head }) => head.content.suppliedOn],
  ["Druh", ({ head }) => saleMovementLabels[head.kind]],
  ["Způsob platby", ({ head }) => methodLabels[head.content.method]],
  ["Počet plateb", (row) => (row.first ? row.items.length : null)],
  ["Měna", ({ head }) => head.content.currency],
  ...rateColumns(rows, (row) => row.head.content.currency, accountRates),
  ["Spropitné", (row) => ofSales(row, ({ tip }) => tip)],
  ["Zaokrouhlení", (row) => ofSales(row, ({ rounding }) => rounding)],
  ["Přeplatek", (row) => ofSales(row, ({ overpayment }) => overpayment)],
  ["Celkem", (row) => ofSales(row, ({ amount }) => amount)],
]

/** Sales before extra money before refunds within a day of the summary. */
const saleKindOrder = {
  sale: 0,
  extraMoney: 1,
  refund: 2,
} satisfies Record<ExportedSale["kind"], number>

/**
 * `prodeje.csv` (closing/0015): the paid sales, their extra money, and each
 * refund below zero. By records, a row per movement and VAT rate; summed, a
 * row per day, kind, way of payment and currency with its goods by rate
 * across it (closing/0017), a column for each of `accountRates`
 * (closing/0019). With `defaultName`, the name of the default business activity, each row is
 * split by business activity too, named in a last column (closing/0012).
 */
export const formatSalesCsv = (
  sales: ReadonlyArray<ExportedSale>,
  defaultName: string | null,
  detail: ExportDetail,
  accountRates: ReadonlyArray<number>
): string => {
  if (detail === "records")
    return formatCsv(
      defaultName === null
        ? saleColumns
        : [...saleColumns, ["Činnost", (row) => row.businessActivity]],
      sales.flatMap((sale) => saleRows(sale, defaultName))
    )
  const rows = summarize(
    sales,
    ({ kind, content }) =>
      JSON.stringify([
        content.suppliedOn,
        saleKindOrder[kind],
        methodLabels[content.method],
        content.currency,
      ]),
    (sale) => saleRows(sale, defaultName),
    defaultName
  )
  const columns = saleSummaryColumns(rows, accountRates)
  return formatCsv(
    defaultName === null
      ? columns
      : [...columns, ["Činnost", (row) => row.businessActivity]],
    rows
  )
}
