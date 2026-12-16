import type { EetTipOwner } from "../eet/eet-types.ts"
import {
  type CsvColumns,
  csvAmount,
  csvDay,
  csvDecimal,
  csvTime,
  formatCsv,
} from "../shared/csv-utils.ts"
import { roundMinorUnits } from "../shared/money.ts"
import type { Currency, FiatCurrency } from "../shared/schema.ts"
import type {
  CorrectionReason,
  CorrectiveDocumentContent,
  DocumentPaymentMethod,
  DocumentRefundMethod,
  SaleDocumentContent,
  TaxDocumentContent,
} from "../tax-document/tax-document-types.ts"
import { isCorrectiveDocument } from "../tax-document/tax-document-utils.ts"
import type { BitcoinWallet } from "./closing-export-queries.ts"
import type {
  BitcoinOwner,
  ClosingContent,
  ClosingMethod,
  HeldBackReason,
  MovementKind,
} from "./closing-types.ts"
import {
  type ClosingCurrencyTotals,
  type ClosingTotals,
  closingTotals,
  type PlannedEntry,
} from "./closing-utils.ts"

/*
 * The accountant's CSV files (closing/0007). Headers and values are Czech in
 * every language of the app, as a document's own wording is
 * (tax-document/0006): these are records, not screens, so no translation
 * keys.
 */

export type ExportedEntry = Pick<
  PlannedEntry,
  | "movementKey"
  | "kind"
  | "paymentId"
  | "refundId"
  | "correctsClosingId"
  | "content"
>

/** A closing pressed in the period, with its synced entries. */
export interface ExportedClosing {
  readonly id: string
  readonly number: string
  readonly deviceId: string
  readonly cutoffAt: number
  readonly content: ClosingContent
  readonly entries: ReadonlyArray<ExportedEntry>
  /** Every entry it wrote has synced here (closing/0005). */
  readonly whole: boolean
  /** Its entries of movements another closing keeps (closing/0002). */
  readonly takenTwice: number
}

const kindLabels = {
  sale: "prodej",
  refund: "vrácení",
  extraMoney: "dodatečná platba",
  correction: "oprava",
} satisfies Record<MovementKind, string>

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

const reasonLabels = {
  documentWaits: "čeká na doklad",
  documentUndecided: "čeká na rozhodnutí o dokladu",
  twoDocuments: "dva doklady",
  correctionWaits: "čeká na opravný doklad",
  underpaid: "nedoplaceno",
  canceledWithMoney: "zrušeno, peníze přišly",
  nextPress: "po poslední uzávěrce",
} satisfies Record<HeldBackReason | "nextPress", string>

const tipOwnerLabels = {
  business: "podniku",
  employees: "zaměstnancům",
} satisfies Record<EetTipOwner, string>

const bitcoinOwnerLabels = {
  business: "podniku",
  owner: "majiteli",
} satisfies Record<BitcoinOwner, string>

const yesNo = (value: boolean): string => (value ? "ano" : "ne")

const sum = (amounts: ReadonlyArray<number>): number =>
  amounts.reduce((total, amount) => total + amount, 0)

const ofCurrency = <Item extends { readonly currency: Currency }>(
  items: ReadonlyArray<Item>,
  currency: Currency
): ReadonlyArray<Item> => items.filter((item) => item.currency === currency)

// uzaverky.csv

interface ClosingRow {
  readonly closing: ExportedClosing
  readonly currency: Currency
  readonly totals: ClosingCurrencyTotals | undefined
  readonly documentNumbers: ClosingTotals["documentNumbers"]
}

const byKind = (row: ClosingRow, kind: MovementKind) =>
  row.totals?.byKind.find((total) => total.kind === kind)

const amountOf = (row: ClosingRow, amount: number | undefined): string =>
  csvAmount(amount ?? 0, row.currency)

const depositOf = (row: ClosingRow) =>
  row.closing.content.ownerDeposits.find(
    (deposit) => deposit.currency === row.currency
  )

const closingColumns: CsvColumns<ClosingRow> = [
  ["Uzávěrka", ({ closing }) => closing.number],
  ["Provedena", ({ closing }) => csvTime(closing.cutoffAt)],
  ["Období od", ({ closing }) => csvTime(closing.content.periodFrom)],
  ["Období do", ({ closing }) => csvTime(closing.cutoffAt)],
  ["Zařízení", ({ closing }) => closing.content.deviceName ?? closing.deviceId],
  [
    "Převzato od zařízení",
    ({ closing: { content } }) =>
      content.takenOverFrom === null
        ? null
        : (content.takenOverFrom.deviceName ?? content.takenOverFrom.deviceId),
  ],
  ["Předchozí uzávěrka", ({ closing }) => closing.content.previousNumber],
  ["Úplná", ({ closing }) => yesNo(closing.whole)],
  ["Měna", (row) => row.currency],
  ["Prodeje (počet)", (row) => byKind(row, "sale")?.count ?? 0],
  ["Vrácení (počet)", (row) => byKind(row, "refund")?.count ?? 0],
  [
    "Tržby",
    (row) =>
      amountOf(
        row,
        (byKind(row, "sale")?.amount ?? 0) +
          (byKind(row, "extraMoney")?.amount ?? 0)
      ),
  ],
  [
    "Z toho spropitné",
    (row) =>
      amountOf(
        row,
        sum(
          row.closing.entries
            .filter(
              ({ kind, content }) =>
                kind === "sale" && content.currency === row.currency
            )
            .map(({ content }) => content.tip)
        )
      ),
  ],
  [
    "Spropitné patří",
    ({ closing }) => tipOwnerLabels[closing.content.tipOwner],
  ],
  ["Vráceno", (row) => amountOf(row, byKind(row, "refund")?.amount)],
  ["Opravy", (row) => amountOf(row, byKind(row, "correction")?.amount)],
  ["Celkem", (row) => amountOf(row, row.totals?.amount)],
  [
    "Pohyb hotovosti",
    (row) =>
      amountOf(
        row,
        sum(
          ofCurrency(row.closing.content.cashMovement, row.currency).map(
            ({ amount }) => amount
          )
        )
      ),
  ],
  [
    "Bitcoin patří",
    ({ closing }) => bitcoinOwnerLabels[closing.content.bitcoinOwner],
  ],
  [
    "Vklad majitele za bitcoin",
    (row) => {
      const deposit = depositOf(row)
      return deposit === undefined ? null : amountOf(row, deposit.bitcoin)
    },
  ],
  [
    "Vklad převedený z dřívějška",
    (row) => {
      const deposit = depositOf(row)
      return deposit === undefined ? null : amountOf(row, deposit.carried)
    },
  ],
  [
    "Vklad potvrzen",
    (row) => {
      const deposit = depositOf(row)
      return deposit === undefined ? null : yesNo(deposit.confirmed)
    },
  ],
  [
    "Zadrženo (počet)",
    (row) => ofCurrency(row.closing.content.heldBack, row.currency).length,
  ],
  [
    "Zadrženo (částka)",
    (row) =>
      amountOf(
        row,
        sum(
          ofCurrency(row.closing.content.heldBack, row.currency).map(
            ({ amount }) => amount
          )
        )
      ),
  ],
  ["Doklady od", (row) => row.documentNumbers?.first ?? null],
  ["Doklady do", (row) => row.documentNumbers?.last ?? null],
  ["Vzato dvakrát (počet)", ({ closing }) => closing.takenTwice],
  ["Opravy (počet)", (row) => byKind(row, "correction")?.count ?? 0],
  ["Pozdě (počet)", (row) => row.totals?.lateCount ?? 0],
  ["ID uzávěrky", ({ closing }) => closing.id],
]

/**
 * `uzaverky.csv`: a row per closing and currency, its totals computed from
 * its entries (`closingTotals`) and its own frozen facts.
 */
export const formatClosingsCsv = (
  closings: ReadonlyArray<ExportedClosing>,
  accountCurrency: Currency
): string =>
  formatCsv(
    closingColumns,
    closings.flatMap((closing): ReadonlyArray<ClosingRow> => {
      const totals = closingTotals(closing.entries, accountCurrency)
      const { content } = closing
      const currencies = new Set<Currency>([
        ...totals.currencies.map(({ currency }) => currency),
        ...[
          ...content.cashMovement,
          ...content.ownerDeposits,
          ...content.heldBack,
        ].map(({ currency }) => currency),
      ])
      return [...(currencies.size === 0 ? [accountCurrency] : currencies)].map(
        (currency) => ({
          closing,
          currency,
          totals: totals.currencies.find(
            (total) => total.currency === currency
          ),
          documentNumbers: totals.documentNumbers,
        })
      )
    })
  )

// uzaverky-souhrn.csv

type SummaryKind = MovementKind | "ownerDeposit"
type SummaryMethod = ClosingMethod | "ownerDebt"
type SummaryLine =
  | "goods"
  | "tip"
  | "rounding"
  | "overpayment"
  | "ownerDeposit"
  | "ownerDebtPaid"
  | "ownerDebt"

interface SummaryRow {
  readonly closing: ExportedClosing
  readonly suppliedOn: string
  readonly kind: SummaryKind
  readonly method: SummaryMethod
  readonly line: SummaryLine
  readonly ratePercentage: number | null
  readonly rateName: string | null
  readonly currency: FiatCurrency
  readonly tax: number
  readonly total: number
}

const summaryKindLabels = {
  ...kindLabels,
  ownerDeposit: "vklad majitele",
} satisfies Record<SummaryKind, string>

const summaryMethodLabels = {
  ...methodLabels,
  ownerDebt: "pohledávka za majitelem",
} satisfies Record<SummaryMethod, string>

const lineLabels = {
  goods: "zboží",
  tip: "spropitné",
  rounding: "zaokrouhlení",
  overpayment: "přeplatek",
  ownerDeposit: "vklad majitele za bitcoin",
  ownerDebtPaid: "úhrada dluhu majitele za bitcoin",
  ownerDebt: "dluh majitele za bitcoin",
} satisfies Record<SummaryLine, string>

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

/**
 * An entry's booking lines per method: its goods by rate, its tip, rounding
 * and money above the goods, each split over its parts in proportion to
 * their money, so a sale paid part in cash and part by card books each
 * method's share.
 */
const entryLines = (
  closing: ExportedClosing,
  { kind, content }: ExportedEntry
): ReadonlyArray<SummaryRow> => {
  const parts =
    content.parts.length === 0
      ? [{ method: content.method, amount: content.amount }]
      : content.parts
  const weights = parts.map(({ amount }) => amount)
  const pieces = [
    ...content.vat.map((row) => ({
      line: "goods" as const,
      ratePercentage: row.ratePercentage,
      rateName: row.rateName,
      tax: row.tax,
      total: row.total,
    })),
    ...(
      [
        ["tip", content.tip],
        ["rounding", content.rounding],
        ["overpayment", content.overpayment],
      ] as const
    ).map(([line, total]) => ({
      line,
      ratePercentage: null,
      rateName: null,
      tax: 0,
      total,
    })),
  ]
  return pieces.flatMap((piece) => {
    const totals = splitByWeights(piece.total, weights)
    const taxes = splitByWeights(piece.tax, weights)
    return parts.flatMap((part, index) => {
      const total = totals[index] ?? 0
      const tax = taxes[index] ?? 0
      return total === 0 && tax === 0
        ? []
        : [
            {
              ...piece,
              closing,
              suppliedOn: content.suppliedOn,
              kind,
              method: part.method,
              currency: content.currency,
              tax,
              total,
            },
          ]
    })
  })
}

/**
 * The owner's cash for the bitcoin they keep (closing/0006): confirmed, cash
 * in for this closing's bitcoin and for what earlier closings left owed;
 * unconfirmed, this closing's bitcoin owed by the owner.
 */
const depositLines = (closing: ExportedClosing): ReadonlyArray<SummaryRow> =>
  closing.content.ownerDeposits.flatMap((deposit) => {
    const lines: ReadonlyArray<readonly [SummaryMethod, SummaryLine, number]> =
      deposit.confirmed
        ? [
            ["cashRegister", "ownerDeposit", deposit.bitcoin],
            ["cashRegister", "ownerDebtPaid", deposit.carried],
          ]
        : [["ownerDebt", "ownerDebt", deposit.bitcoin]]
    return lines
      .filter(([, , total]) => total !== 0)
      .map(([method, line, total]) => ({
        closing,
        suppliedOn: csvDay(closing.cutoffAt),
        kind: "ownerDeposit",
        method,
        line,
        ratePercentage: null,
        rateName: null,
        currency: deposit.currency,
        tax: 0,
        total,
      }))
  })

const summaryRows = (closing: ExportedClosing): ReadonlyArray<SummaryRow> => {
  const lines = [
    ...closing.entries.flatMap((entry) => entryLines(closing, entry)),
    ...depositLines(closing),
  ]
  return [
    ...Map.groupBy(
      lines,
      (line) =>
        `${line.suppliedOn}|${line.kind}|${line.method}|${line.line}|${line.ratePercentage}|${line.currency}`
    ).values(),
  ]
    .flatMap((group) => {
      const [first] = group
      return first === undefined
        ? []
        : [
            {
              ...first,
              tax: sum(group.map(({ tax }) => tax)),
              total: sum(group.map(({ total }) => total)),
            },
          ]
    })
    .sort((earlier, later) =>
      earlier.suppliedOn < later.suppliedOn
        ? -1
        : earlier.suppliedOn > later.suppliedOn
          ? 1
          : 0
    )
}

const isGoods = (row: SummaryRow): boolean => row.line === "goods"

const summaryColumns: CsvColumns<SummaryRow> = [
  ["Uzávěrka", (row) => row.closing.number],
  ["Den plnění", (row) => row.suppliedOn],
  [
    "Pozdě",
    (row) => yesNo(row.suppliedOn < csvDay(row.closing.content.periodFrom)),
  ],
  ["Pohyb", (row) => summaryKindLabels[row.kind]],
  ["Způsob platby", (row) => summaryMethodLabels[row.method]],
  [
    "Druh dokladu",
    (row) =>
      row.method === "cashRegister" ? "pokladní doklad" : "interní doklad",
  ],
  ["Řádek", (row) => lineLabels[row.line]],
  [
    "Sazba DPH",
    (row) =>
      isGoods(row) ? (row.ratePercentage ?? "bez sazby") : "mimo základ",
  ],
  ["Název sazby", (row) => row.rateName],
  ["Měna", (row) => row.currency],
  [
    "Základ",
    (row) =>
      isGoods(row) ? csvAmount(row.total - row.tax, row.currency) : null,
  ],
  ["DPH", (row) => (isGoods(row) ? csvAmount(row.tax, row.currency) : null)],
  ["Celkem", (row) => csvAmount(row.total, row.currency)],
  [
    "Spropitné patří",
    (row) =>
      row.line === "tip" ? tipOwnerLabels[row.closing.content.tipOwner] : null,
  ],
  ["ID uzávěrky", (row) => row.closing.id],
]

/**
 * `uzaverky-souhrn.csv`: the booking lines, a row per closing, day of
 * supply, movement kind, method, line and VAT rate, signed (a refund below
 * zero). Tips, rounding and money above the goods have no rate ("mimo
 * základ"); a day of supply before the closing's period is late. Cash rows
 * are the accountant's pokladní doklad, the others an interní doklad.
 */
export const formatClosingSummaryCsv = (
  closings: ReadonlyArray<ExportedClosing>
): string => formatCsv(summaryColumns, closings.flatMap(summaryRows))

// pohyby.csv

/** A movement a closing of the period holds, or one no closing holds yet. */
export interface ExportedMovement {
  readonly entry: ExportedEntry
  /** `null` for an unclosed movement. */
  readonly closing: Pick<ExportedClosing, "id" | "number"> | null
  /** Why an unclosed movement waits (closing/0004); `null` for a closed one. */
  readonly reason: HeldBackReason | "nextPress" | null
}

const firstOf = <Value>(values: ReadonlyArray<Value | null>): Value | null =>
  values.find((value) => value !== null) ?? null

const movementColumns = (
  closingNumbers: ReadonlyMap<string, string>
): CsvColumns<ExportedMovement> => {
  const amount = (
    { entry }: ExportedMovement,
    field: "amount" | "goods" | "tip" | "rounding" | "overpayment"
  ) => csvAmount(entry.content[field], entry.content.currency)
  const parts = ({ entry }: ExportedMovement) => entry.content.parts
  return [
    ["Stav", (row) => (row.closing === null ? "neuzavřeno" : "v uzávěrce")],
    ["Důvod", (row) => (row.reason === null ? null : reasonLabels[row.reason])],
    ["Uzávěrka", (row) => row.closing?.number ?? null],
    ["Pohyb", (row) => kindLabels[row.entry.kind]],
    ["Okamžik", (row) => csvTime(row.entry.content.movedAt)],
    ["Den plnění", (row) => row.entry.content.suppliedOn],
    ["Pozdě", (row) => yesNo(row.entry.content.late)],
    ["Způsob platby", (row) => methodLabels[row.entry.content.method]],
    [
      "Části platby",
      (row) =>
        parts(row).length < 2
          ? null
          : parts(row)
              .map(
                (part) =>
                  `${methodLabels[part.method]} ${csvAmount(part.amount, row.entry.content.currency)}`
              )
              .join(" + "),
    ],
    ["Měna", (row) => row.entry.content.currency],
    ["Celkem", (row) => amount(row, "amount")],
    ["Zboží", (row) => amount(row, "goods")],
    ["Spropitné", (row) => amount(row, "tip")],
    ["Zaokrouhlení", (row) => amount(row, "rounding")],
    ["Přeplatek", (row) => amount(row, "overpayment")],
    [
      "Číslo platby",
      (row) =>
        row.entry.content.formattedPaymentNumber ??
        row.entry.content.paymentNumber,
    ],
    [
      "Doklady",
      (row) =>
        row.entry.content.documents.map(({ number }) => number).join(", ") ||
        null,
    ],
    ["Původní doklad", (row) => row.entry.content.originalDocumentNumber],
    [
      "Vydaná hotovost",
      ({ entry: { content } }) =>
        content.cashHanded === null
          ? null
          : csvAmount(content.cashHanded, content.currency),
    ],
    [
      "Autorizační kód",
      (row) => firstOf(parts(row).map((part) => part.cardAuthCode)),
    ],
    [
      "Pořadové číslo transakce",
      (row) => firstOf(parts(row).map((part) => part.cardSequenceNumber)),
    ],
    [
      "Sats",
      (row) => {
        const sats = parts(row).flatMap((part) =>
          part.sats === null ? [] : [part.sats]
        )
        return sats.length === 0 ? null : sum(sats)
      },
    ],
    [
      "Kurz",
      (row) => {
        const rate = firstOf(parts(row).map((part) => part.exchangeRate))
        return rate === null ? null : csvDecimal(rate)
      },
    ],
    [
      "Kurz zjištěn",
      (row) => {
        const at = firstOf(parts(row).map((part) => part.exchangeRateFetchedAt))
        return at === null ? null : csvTime(at)
      },
    ],
    [
      "Zařízení",
      (row) => row.entry.content.deviceName ?? row.entry.content.deviceId,
    ],
    [
      "Opravuje uzávěrku",
      ({ entry: { correctsClosingId } }) =>
        correctsClosingId === null
          ? null
          : (closingNumbers.get(correctsClosingId) ?? correctsClosingId),
    ],
    ["ID platby", (row) => row.entry.paymentId],
    ["ID vrácení", (row) => row.entry.refundId],
    ["Klíč pohybu", (row) => row.entry.movementKey],
    ["ID uzávěrky", (row) => row.closing?.id ?? null],
  ]
}

/**
 * `pohyby.csv`: every movement as its closing froze it, then the ones no
 * closing holds yet ("neuzavřeno") with why. `closingNumbers` names the
 * closing a correction corrects, which may lie outside the period.
 */
export const formatMovementsCsv = (
  movements: ReadonlyArray<ExportedMovement>,
  closingNumbers: ReadonlyMap<string, string>
): string => formatCsv(movementColumns(closingNumbers), movements)

// doklady.csv

/** A document issued in the period. */
export interface ExportedDocument {
  readonly id: string
  readonly content: TaxDocumentContent
  /** As `formatPaymentNumber` writes it (payment/0039). */
  readonly paymentNumber: string | null
  readonly deviceId: string
  readonly deviceName: string | null
  /** The closings whose entries name it; none for a surplus document and its cancel. */
  readonly closingNumbers: ReadonlyArray<string>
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

const documentPaymentMethodLabels = {
  cash: "hotově",
  card: "kartou",
  transfer: "převodem",
  qerko: "Qerko",
  bitcoin: "bitcoinem",
} satisfies Record<DocumentPaymentMethod, string>

const refundMethodLabels = {
  cash: "hotově",
  card: "kartou",
  qerko: "Qerko",
  other: "jinak",
} satisfies Record<DocumentRefundMethod, string>

const documentKindLabel = ({ sale, correction }: DocumentRow): string =>
  sale !== null
    ? saleKindLabels[sale.kind]
    : correction?.kind === "correctiveTaxDocument"
      ? "opravný daňový doklad"
      : correction?.reason === "duplicate"
        ? "storno dokladu"
        : "doklad o vrácení platby"

/** A row per VAT rate, and one without a rate for the goods no rate covers. */
const documentRows = (
  document: ExportedDocument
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
  return rates.map((rate, index) => ({
    document,
    sale,
    correction,
    first: index === 0,
    ratePercentage: rate.ratePercentage,
    rateName: rate.rateName,
    base: rate.base,
    tax: rate.tax,
    total: rate.total,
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
        ? documentPaymentMethodLabels[sale.paymentMethod]
        : correction === null || correction.refundMethod === null
          ? null
          : refundMethodLabels[correction.refundMethod],
  ],
  ["Číslo platby", (row) => row.document.paymentNumber],
  ["Uzávěrka", (row) => row.document.closingNumbers.join(", ") || null],
  ["Zařízení", (row) => row.document.deviceName ?? row.document.deviceId],
  ["ID dokladu", (row) => row.document.id],
]

/**
 * `doklady.csv`: a row per document and VAT rate, every document issued in
 * the period, a surplus one and its cancel included (tax-document/0018).
 */
export const formatDocumentsCsv = (
  documents: ReadonlyArray<ExportedDocument>
): string => formatCsv(documentColumns, documents.flatMap(documentRows))

// bitcoin.csv

export interface BitcoinStatementMovement {
  readonly transactionId: string
  readonly occurredAt: number
  /** Signed: what came in, or what left with its fee. */
  readonly sats: number
  /** The payment it was received for, its money in the payment's currency. */
  readonly payment: {
    readonly id: string
    /** As `formatPaymentNumber` writes it (payment/0039). */
    readonly number: string | null
    readonly currency: FiatCurrency
    readonly amount: number
    readonly exchangeRate: number | null
    readonly exchangeRateFetchedAt: number | null
  } | null
  /** What a withdrawal's recipient got; the rest of `sats` is its fee. */
  readonly withdrawnSats: number | null
}

export interface BitcoinStatementAccount {
  readonly accountId: string
  readonly name: string
  readonly wallet: BitcoinWallet
  /**
   * The balance at the period's start; `null` for coins Finito does not
   * hold (Cashu, a Lightning address), listed as receipts only.
   */
  readonly openingSats: number | null
  readonly movements: ReadonlyArray<BitcoinStatementMovement>
}

export interface BitcoinStatement {
  readonly from: number
  readonly to: number
  readonly bitcoinOwner: BitcoinOwner
  readonly accounts: ReadonlyArray<BitcoinStatementAccount>
}

type BitcoinLine =
  | "opening"
  | "received"
  | "otherIncoming"
  | "withdrawn"
  | "fee"
  | "otherOutgoing"
  | "closing"

interface Rate {
  readonly currency: FiatCurrency
  readonly exchangeRate: number
  readonly exchangeRateFetchedAt: number | null
}

interface BitcoinRow {
  readonly account: BitcoinStatementAccount
  readonly bitcoinOwner: BitcoinOwner
  readonly line: BitcoinLine
  readonly at: number
  readonly sats: number
  readonly movement: BitcoinStatementMovement | null
  /** The informative rate of a closing balance. */
  readonly rate: Rate | null
}

const walletLabels = {
  spark: "Spark",
  cashu: "Cashu (peněženka sdílená s Linky)",
  lightningAddress: "Lightning adresa",
} satisfies Record<BitcoinWallet, string>

const bitcoinLineLabels = {
  opening: "počáteční stav",
  received: "příjem za platbu",
  otherIncoming: "jiný příjem",
  withdrawn: "výběr",
  fee: "poplatek za výběr",
  otherOutgoing: "jiný výdej",
  closing: "konečný stav",
} satisfies Record<BitcoinLine, string>

/**
 * ponytail: the rate at the period's end is the latest quote of a bitcoin
 * payment received in the period. Finito keeps no other rate, and the live
 * one needs a network call, so a period without a bitcoin receipt leaves it
 * empty. There is no official ČNB rate for bitcoin anyway: it is
 * informative, and the valuation is the accountant's.
 */
const latestRate = (statement: BitcoinStatement): Rate | null =>
  statement.accounts
    .flatMap(({ movements }) => movements)
    .flatMap(({ payment }) =>
      payment === null || payment.exchangeRate === null
        ? []
        : [
            {
              currency: payment.currency,
              exchangeRate: payment.exchangeRate,
              exchangeRateFetchedAt: payment.exchangeRateFetchedAt,
            },
          ]
    )
    .reduce<Rate | null>(
      (latest, rate) =>
        latest === null ||
        (rate.exchangeRateFetchedAt ?? 0) >= (latest.exchangeRateFetchedAt ?? 0)
          ? rate
          : latest,
      null
    )

const bitcoinRows = (
  statement: BitcoinStatement
): ReadonlyArray<BitcoinRow> => {
  const rate = latestRate(statement)
  return statement.accounts.flatMap((account): ReadonlyArray<BitcoinRow> => {
    const row = (
      line: BitcoinLine,
      at: number,
      sats: number,
      movement: BitcoinStatementMovement | null
    ): BitcoinRow => ({
      account,
      bitcoinOwner: statement.bitcoinOwner,
      line,
      at,
      sats,
      movement,
      rate: line === "closing" ? rate : null,
    })
    const movementRows = (
      movement: BitcoinStatementMovement
    ): ReadonlyArray<BitcoinRow> => {
      const { occurredAt, sats, withdrawnSats, payment } = movement
      if (withdrawnSats !== null) {
        const fee = sats + withdrawnSats
        return [
          row("withdrawn", occurredAt, -withdrawnSats, movement),
          ...(fee === 0 ? [] : [row("fee", occurredAt, fee, movement)]),
        ]
      }
      const line =
        payment !== null
          ? "received"
          : sats >= 0
            ? "otherIncoming"
            : "otherOutgoing"
      return [row(line, occurredAt, sats, movement)]
    }
    if (account.openingSats === null) {
      return account.movements
        .filter(({ sats }) => sats > 0)
        .flatMap(movementRows)
    }
    return [
      row("opening", statement.from, account.openingSats, null),
      ...account.movements.flatMap(movementRows),
      row(
        "closing",
        statement.to,
        account.openingSats + sum(account.movements.map(({ sats }) => sats)),
        null
      ),
    ]
  })
}

const bitcoinColumns: CsvColumns<BitcoinRow> = [
  ["Účet", (row) => row.account.name],
  ["Peněženka", (row) => walletLabels[row.account.wallet]],
  [
    "Mince drží",
    (row) => (row.account.openingSats === null ? "mimo Finito" : "Finito"),
  ],
  ["Bitcoin patří", (row) => bitcoinOwnerLabels[row.bitcoinOwner]],
  ["Řádek", (row) => bitcoinLineLabels[row.line]],
  ["Okamžik", (row) => csvTime(row.at)],
  ["Sats", (row) => row.sats],
  ["Číslo platby", (row) => row.movement?.payment?.number ?? null],
  [
    "Měna",
    (row) => row.movement?.payment?.currency ?? row.rate?.currency ?? null,
  ],
  [
    "Částka",
    ({ movement }) =>
      movement === null || movement.payment === null
        ? null
        : csvAmount(movement.payment.amount, movement.payment.currency),
  ],
  [
    "Kurz",
    (row) => {
      const rate =
        row.movement?.payment?.exchangeRate ?? row.rate?.exchangeRate ?? null
      return rate === null ? null : csvDecimal(rate)
    },
  ],
  [
    "Kurz zjištěn",
    (row) => {
      const at =
        row.movement?.payment?.exchangeRateFetchedAt ??
        row.rate?.exchangeRateFetchedAt ??
        null
      return at === null ? null : csvTime(at)
    },
  ],
  [
    "Poznámka",
    (row) =>
      row.account.openingSats === null
        ? "stav a výdaje vede peněženka mimo Finito"
        : row.line !== "closing"
          ? null
          : row.rate === null
            ? "kurz není k dispozici"
            : "kurz informativní: poslední kurz platby bitcoinem v období",
  ],
  ["ID pohybu", (row) => row.movement?.transactionId ?? null],
  ["ID platby", (row) => row.movement?.payment?.id ?? null],
  ["ID účtu", (row) => row.account.accountId],
]

/**
 * `bitcoin.csv`: the statement of each wallet Finito holds the coins of
 * (Spark), its balance at the period's start and end and every movement
 * between, and the receipts of coins held outside Finito. With the coins
 * the owner's (closing/0006) it is the owner's own record, and says so.
 */
export const formatBitcoinCsv = (statement: BitcoinStatement): string =>
  formatCsv(bitcoinColumns, bitcoinRows(statement))
