import { sqliteTrue } from "@evolu/common"
import { prorateTaxRecap } from "../bill-line/bill-line-tax-utils.ts"
import type { DeviceId } from "../device/device-types.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import type { RefundId, RefundMethod } from "../refund/refund-types.ts"
import { sum } from "../shared/money.ts"
import { roundQuantity } from "../shared/quantity.ts"
import { NonNegativeInteger, type TimestampMs } from "../shared/schema.ts"
import { TaxRatePercentage } from "../tax-rate/tax-rate-types.ts"
import {
  type DocumentIssue,
  footerAtIssue,
  pragueClockTime,
  pragueDay,
  recapOf,
} from "./tax-document-content-utils.ts"
import { type Holding, holdingsOf } from "./tax-document-holding-utils.ts"
import type { RefundCorrectionFactsRow } from "./tax-document-queries.ts"
import {
  byCodeUnits,
  moneyOutsideDocuments,
  type SettlementClaim,
} from "./tax-document-settlement-utils.ts"
import type {
  CorrectiveDocumentContent,
  CorrectiveDocumentDraft,
  CorrectiveDocumentKind,
  DocumentLine,
  DocumentRecapRow,
  DocumentRefundMethod,
  SaleDocumentContent,
  SaleDocumentKind,
  TaxDocumentId,
} from "./tax-document-types.ts"
import {
  type EetReversalOfPayment,
  type EetSaleOfPayment,
  type IssuedDocument,
  isCorrectiveDocument,
  issueHereFrom,
  readCorrection,
  readCorrectionsOf,
  readDocumentContent,
  readSaleDocumentContent,
  settlementClaimsOf,
  standingDocumentRows,
  surplusCorrectionIds,
  type TaxDocumentOfPayment,
} from "./tax-document-utils.ts"

const correctiveKinds = {
  simplifiedTaxDocument: "correctiveTaxDocument",
  fullTaxDocument: "correctiveTaxDocument",
  receipt: "refundReceipt",
  receiptWithoutBuyer: "refundReceipt",
} satisfies Record<SaleDocumentKind, CorrectiveDocumentKind>

const documentRefundMethods = {
  cashRegister: "cash",
  qerkoTerminal: "card",
  cardSwitchio: "card",
  qerkoPayment: "qerko",
  outside: "other",
} satisfies Record<RefundMethod, DocumentRefundMethod>

export interface ReturnedLine {
  readonly itemId: string
  readonly quantity: number
  readonly amount: number
}

export interface RefundWithLines {
  readonly id: RefundId
  readonly amount: number
  readonly method: RefundMethod
  readonly refundedAt: TimestampMs
  readonly isTip: boolean
  readonly lines: ReadonlyArray<ReturnedLine>
}

export interface RefundSummary {
  readonly id: RefundId
  readonly amount: number
  readonly refundedAt: TimestampMs
  readonly isTip: boolean
  readonly lines: ReadonlyArray<ReturnedLine>
}

export interface OriginalDocument {
  readonly id: TaxDocumentId
  readonly content: SaleDocumentContent
}

const negated = (value: number): number => 0 - value

const negatedLine = (line: DocumentLine): DocumentLine => ({
  ...line,
  quantity: negated(line.quantity),
  amount: negated(line.amount),
  discount: negated(line.discount),
})

const negatedRecapRow = (row: DocumentRecapRow): DocumentRecapRow => ({
  ...row,
  base: negated(row.base),
  tax: negated(row.tax),
  total: negated(row.total),
})

type Deduction = Pick<CorrectiveDocumentContent, "lines" | "recap" | "total">

interface ListedOfLine {
  readonly quantity: number
  readonly net: number
}

const listedOfLine = (
  original: SaleDocumentContent,
  earlierCorrections: ReadonlyArray<Deduction>,
  itemId: string
): ListedOfLine => {
  const ofItem = (line: DocumentLine) => line.itemId === itemId
  const listed = original.lines.filter(ofItem)
  const corrected = earlierCorrections
    .flatMap((correction) => correction.lines)
    .filter(ofItem)
  const piecesBack = corrected.filter((line) => line.partOf === undefined)
  return {
    quantity: roundQuantity(
      sum([...listed, ...piecesBack].map((line) => line.quantity))
    ),
    net: sum(
      [...listed, ...corrected].map((line) => line.amount + line.discount)
    ),
  }
}

interface ReturnedLineOutcome {
  readonly corrected: DocumentLine | null
  readonly beyondTheLine: number
}

const returnedLines = (
  original: SaleDocumentContent,
  earlierCorrections: ReadonlyArray<Deduction>,
  holdings: ReadonlyArray<Holding>,
  lines: ReadonlyArray<ReturnedLine>
): ReadonlyArray<ReturnedLineOutcome> => {
  const rateLeft = new Map(
    holdings.map((holding) => [holding.ratePercentage, holding.total])
  )
  return lines.map((returned) => {
    const line = original.lines.find(
      (listed) => listed.itemId === returned.itemId
    )
    if (line === undefined) {
      return { corrected: null, beyondTheLine: returned.amount }
    }
    const listed = listedOfLine(original, earlierCorrections, returned.itemId)
    const rate = rateLeft.get(line.ratePercentage) ?? 0
    const net = Math.min(Math.max(0, returned.amount), listed.net, rate)
    const quantity = Math.min(returned.quantity, listed.quantity)
    if (net <= 0 || quantity <= 0) {
      return { corrected: null, beyondTheLine: returned.amount }
    }
    rateLeft.set(line.ratePercentage, rate - net)
    const discountBack = Math.min(
      net,
      Math.round((negated(line.discount) * quantity) / line.quantity)
    )
    return {
      corrected: {
        ...line,
        quantity,
        amount: net + discountBack,
        discount: negated(discountBack),
      },
      beyondTheLine: returned.amount - net,
    }
  })
}

const withinWhatItHolds =
  (holdings: ReadonlyArray<Holding>) =>
  (row: DocumentRecapRow): DocumentRecapRow => {
    const holding = holdings.find(
      (held) => held.ratePercentage === row.ratePercentage
    )
    if (holding === undefined) return row
    const tax = Math.min(
      holding.tax,
      Math.max(row.tax, row.total - holding.base)
    )
    return { ...row, base: row.total - tax, tax }
  }

const recapOfAllItHolds = (
  holdings: ReadonlyArray<Holding>
): ReadonlyArray<DocumentRecapRow> =>
  holdings.flatMap((holding) =>
    holding.ratePercentage === null ||
    holding.rateName === null ||
    holding.total <= 0
      ? []
      : [
          {
            ratePercentage: holding.ratePercentage,
            rateName: holding.rateName,
            base: holding.base,
            tax: holding.tax,
            total: holding.total,
          },
        ]
  )

const recapOfPartOfPayment = (
  holdings: ReadonlyArray<Holding>,
  corrected: number
): ReadonlyArray<DocumentRecapRow> =>
  prorateTaxRecap(
    holdings.map((holding) => ({
      taxRateId: null,
      name: holding.rateName,
      ratePercentage:
        holding.ratePercentage === null
          ? null
          : TaxRatePercentage(holding.ratePercentage),
      baseAmount: 0,
      taxAmount: 0,
      grossAmount: Math.max(0, holding.total),
    })),
    NonNegativeInteger(corrected)
  ).flatMap((share) =>
    share.ratePercentage === null ||
    share.name === null ||
    share.grossAmount === 0
      ? []
      : [
          {
            ratePercentage: share.ratePercentage,
            rateName: share.name,
            base: share.baseAmount,
            tax: share.taxAmount,
            total: share.grossAmount,
          },
        ]
  )

const correctedByAmount = ({
  holdings,
  returned,
  aboveGoodsLeft,
  returnsEverything,
}: {
  readonly holdings: ReadonlyArray<Holding>
  readonly returned: number
  readonly aboveGoodsLeft: number
  readonly returnsEverything: boolean
}): {
  readonly total: number
  readonly recap: ReadonlyArray<DocumentRecapRow>
} => {
  const stillHeld = sum(holdings.map((holding) => Math.max(0, holding.total)))
  const total = returnsEverything
    ? stillHeld
    : Math.min(Math.max(0, returned - aboveGoodsLeft), stillHeld)
  return {
    total,
    recap:
      total === stillHeld
        ? recapOfAllItHolds(holdings)
        : recapOfPartOfPayment(holdings, total).map(
            withinWhatItHolds(holdings)
          ),
  }
}

const recapPerRate = (
  rows: ReadonlyArray<DocumentRecapRow>
): ReadonlyArray<DocumentRecapRow> =>
  [...Map.groupBy(rows, (row) => row.ratePercentage).values()]
    .flatMap(([first, ...rest]) =>
      first === undefined
        ? []
        : [
            {
              ...first,
              base: first.base + sum(rest.map((row) => row.base)),
              tax: first.tax + sum(rest.map((row) => row.tax)),
              total: first.total + sum(rest.map((row) => row.total)),
            },
          ]
    )
    .sort((higher, lower) => lower.ratePercentage - higher.ratePercentage)

interface LinesTakenBack {
  readonly lines: ReadonlyArray<DocumentLine>
  readonly recap: ReadonlyArray<DocumentRecapRow>
  readonly total: number
  readonly beyondTheLines: number
}

const takeBackTheLines = (
  original: SaleDocumentContent,
  earlierCorrections: ReadonlyArray<Deduction>,
  refundLines: ReadonlyArray<ReturnedLine>
): LinesTakenBack => {
  const holdings = holdingsOf(original, earlierCorrections)
  const returned = returnedLines(
    original,
    earlierCorrections,
    holdings,
    refundLines
  )
  const lines = returned.flatMap(({ corrected }) =>
    corrected === null ? [] : [corrected]
  )
  return {
    lines,
    recap: recapOf(lines).map(withinWhatItHolds(holdings)),
    total: sum(lines.map((line) => line.amount + line.discount)),
    beyondTheLines: sum(returned.map((line) => line.beyondTheLine)),
  }
}

const asDeduction = ({ lines, recap, total }: LinesTakenBack): Deduction => ({
  lines: lines.map(negatedLine),
  recap: recap.map(negatedRecapRow),
  total: negated(total),
})

const whatItCorrects = (
  ofTheLines: LinesTakenBack,
  byAmountTotal: number
): CorrectiveDocumentContent["corrects"] => {
  if (byAmountTotal === 0) return "lines"
  return ofTheLines.lines.length === 0
    ? "partOfPayment"
    : "linesAndPartOfPayment"
}

const correctiveDraft = (
  original: SaleDocumentContent,
  returned: Pick<
    CorrectiveDocumentDraft,
    "corrects" | "reason" | "correctedOn" | "refundMethod"
  > & {
    readonly lines: ReadonlyArray<DocumentLine>
    readonly recap: ReadonlyArray<DocumentRecapRow>
    readonly total: number
  }
): CorrectiveDocumentDraft => ({
  kind: correctiveKinds[original.kind],
  originalNumber: original.number,
  correctedOn: returned.correctedOn,
  reason: returned.reason,
  currency: "CZK",
  seller: original.seller,
  ...(original.buyer === undefined ? {} : { buyer: original.buyer }),
  corrects: returned.corrects,
  lines: returned.lines.map(negatedLine),
  recap: returned.recap.map(negatedRecapRow),
  total: negated(returned.total),
  refundMethod: returned.refundMethod,
})

export const draftRefundCorrection = ({
  original,
  earlierCorrections,
  aboveGoodsLeft,
  returnsEverything,
  refund,
}: {
  readonly original: SaleDocumentContent
  readonly earlierCorrections: ReadonlyArray<Deduction>
  readonly aboveGoodsLeft: number
  readonly returnsEverything: boolean
  readonly refund: RefundWithLines
}): CorrectiveDocumentDraft | null => {
  if (refund.isTip) return null
  const holdings = holdingsOf(original, earlierCorrections)
  const byRefund = {
    reason: "refund",
    correctedOn: pragueDay(new Date(refund.refundedAt)),
    refundMethod: documentRefundMethods[refund.method],
  } as const

  if (refund.lines.length > 0) {
    const ofTheLines = takeBackTheLines(
      original,
      earlierCorrections,
      refund.lines
    )
    const byAmount =
      ofTheLines.beyondTheLines > 0
        ? correctedByAmount({
            holdings: holdingsOf(original, [
              ...earlierCorrections,
              asDeduction(ofTheLines),
            ]),
            returned: ofTheLines.beyondTheLines,
            aboveGoodsLeft,
            returnsEverything,
          })
        : { total: 0, recap: [] }
    const total = ofTheLines.total + byAmount.total
    if (total === 0) return null
    return correctiveDraft(original, {
      ...byRefund,
      corrects: whatItCorrects(ofTheLines, byAmount.total),
      lines: ofTheLines.lines,
      recap: recapPerRate([...ofTheLines.recap, ...byAmount.recap]),
      total,
    })
  }

  const byAmount = correctedByAmount({
    holdings,
    returned: refund.amount,
    aboveGoodsLeft,
    returnsEverything,
  })
  const returnsAllItLists =
    earlierCorrections.length === 0 && byAmount.total === original.goodsTotal
  const [onlyLine, ...otherLines] = original.lines
  const partOfItsOnlyLine =
    onlyLine === undefined || otherLines.length > 0
      ? []
      : [
          {
            ...onlyLine,
            amount: byAmount.total,
            discount: 0,
            partOf: onlyLine.amount + onlyLine.discount,
          },
        ]
  const lines = returnsAllItLists ? original.lines : partOfItsOnlyLine
  return byAmount.total === 0
    ? null
    : correctiveDraft(original, {
        ...byRefund,
        corrects: lines.length === 0 ? "partOfPayment" : "lines",
        lines,
        recap: byAmount.recap,
        total: byAmount.total,
      })
}

export const issueCorrection = (
  draft: CorrectiveDocumentDraft,
  issue: DocumentIssue
): CorrectiveDocumentContent => ({
  ...draft,
  number: issue.number,
  issuedOn: pragueDay(issue.issuedAt),
  issuedAtTime: pragueClockTime(issue.issuedAt),
  ...footerAtIssue(issue),
})

export const draftDuplicateCancel = ({
  original,
  cancelledAt,
}: {
  readonly original: SaleDocumentContent
  readonly cancelledAt: Date
}): CorrectiveDocumentDraft => ({
  ...correctiveDraft(original, {
    reason: "duplicate",
    correctedOn: pragueDay(cancelledAt),
    refundMethod: null,
    corrects: "lines",
    lines: original.lines,
    recap: original.recap,
    total: original.goodsTotal,
  }),
  // The whole of it, not only its goods (tax-document/0034).
  cancelledDocument: {
    suppliedOn: original.suppliedOn ?? original.issuedOn,
    rounding: negated(original.rounding),
    tip: negated(original.tip),
    overpayment: negated(original.overpayment),
  },
})

const moneyAboveGoods = (
  original: SaleDocumentContent,
  claims: ReadonlyArray<SettlementClaim>
): number =>
  original.overpayment +
  Math.max(0, original.rounding) +
  sum(original.tipLines.map((tip) => tip.amount)) +
  moneyOutsideDocuments(claims, original.settlement.coveredTransactionIds)

const correctedByRefund = (
  documents: ReadonlyArray<TaxDocumentOfPayment>
): ReadonlyMap<RefundId, number> => {
  const corrected = new Map<RefundId, number>()
  for (const document of documents) {
    if (document.refundId === null) continue
    const content = readDocumentContent(document.contentJson)
    if (content === null || !isCorrectiveDocument(content)) continue
    corrected.set(
      document.refundId,
      (corrected.get(document.refundId) ?? 0) - content.total
    )
  }
  return corrected
}

const whatEarlierRefundsTook = ({
  original,
  issuedDeductions,
  claims,
  refundsBefore,
  tipReturned,
  corrected,
}: {
  readonly original: SaleDocumentContent
  readonly issuedDeductions: ReadonlyArray<Deduction>
  readonly claims: ReadonlyArray<SettlementClaim>
  readonly refundsBefore: ReadonlyArray<RefundSummary>
  readonly tipReturned: number
  readonly corrected: ReadonlyMap<RefundId, number>
}): {
  readonly aboveGoodsLeft: number
  readonly owedDeductions: ReadonlyArray<Deduction>
} => {
  const owedDeductions: Deduction[] = []
  // A document issued before payment/0043 calls the change left in cash an
  // overpayment, which its tip refund now returns, in whatever order the
  // goods refunded with it come.
  let returnedAboveGoods = Math.max(0, tipReturned - original.tip)
  for (const refund of refundsBefore
    .filter((earlier) => !earlier.isTip)
    .sort(inRefundOrder)) {
    const correctedOfRefund = corrected.get(refund.id)
    if (correctedOfRefund === undefined && refund.lines.length > 0) {
      const owed = takeBackTheLines(
        original,
        [...issuedDeductions, ...owedDeductions],
        refund.lines
      )
      owedDeductions.push(asDeduction(owed))
      returnedAboveGoods += Math.max(0, refund.amount - owed.total)
    } else {
      returnedAboveGoods += Math.max(
        0,
        refund.amount - (correctedOfRefund ?? 0)
      )
    }
  }
  return {
    aboveGoodsLeft: Math.max(
      0,
      moneyAboveGoods(original, claims) - returnedAboveGoods
    ),
    owedDeductions,
  }
}

export interface RefundCorrectionFacts {
  readonly refund: RefundWithLines & {
    readonly paymentId: PaymentId
    readonly deviceId: DeviceId | null
    readonly issuesCorrection: boolean
  }
  readonly documentsOfPayment: ReadonlyArray<TaxDocumentOfPayment>
  readonly claims: ReadonlyArray<SettlementClaim>
  readonly refundsOfPayment: ReadonlyArray<RefundSummary>
}

export interface IssuableCorrection {
  readonly paymentId: PaymentId
  readonly refundId: RefundId | null
  readonly originalDocumentId: TaxDocumentId
  readonly draft: CorrectiveDocumentDraft
}

export type RefundCorrectionState =
  | { readonly type: "none" }
  | { readonly type: "offered"; readonly correction: IssuableCorrection }
  | {
      readonly type: "due"
      readonly owner: DeviceId | null
      readonly ownerCouldIssueAt: TimestampMs
      readonly correction: IssuableCorrection
    }

const issuedFirst = (
  earlier: OriginalDocument,
  later: OriginalDocument
): number =>
  byCodeUnits(earlier.content.issuedOn, later.content.issuedOn) ||
  byCodeUnits(earlier.content.issuedAtTime, later.content.issuedAtTime) ||
  byCodeUnits(earlier.content.number, later.content.number)

const standingOriginals = (
  documents: ReadonlyArray<TaxDocumentOfPayment>
): ReadonlyArray<OriginalDocument> =>
  standingDocumentRows(documents)
    .flatMap((document) => {
      const content = readSaleDocumentContent(document.contentJson)
      return content === null ? [] : [{ id: document.id, content }]
    })
    .sort(issuedFirst)

const inRefundOrder = (
  earlier: Pick<RefundSummary, "id" | "refundedAt">,
  later: Pick<RefundSummary, "id" | "refundedAt">
): number =>
  earlier.refundedAt - later.refundedAt || byCodeUnits(earlier.id, later.id)

/**
 * The corrective document an uncorrected refund calls for, its `draft`
 * `null` when it would correct nothing; `null` when no standing document,
 * or no readable correction of it, stands for the payment.
 */
const draftOfRefund = ({
  refund,
  documentsOfPayment,
  claims,
  refundsOfPayment,
}: RefundCorrectionFacts): {
  readonly original: OriginalDocument
  readonly draft: CorrectiveDocumentDraft | null
} | null => {
  const isCorrected = documentsOfPayment.some(
    (document) => document.refundId === refund.id
  )
  const [original] = standingOriginals(documentsOfPayment)
  if (isCorrected || original === undefined) return null
  const corrections = readCorrectionsOf(original.id, documentsOfPayment)
  if (corrections === null) return null

  const refundsBefore = refundsOfPayment.filter(
    (other) => inRefundOrder(other, refund) < 0
  )
  const refundedInAll =
    refund.amount + sum(refundsBefore.map((other) => other.amount))
  const paidInAll =
    original.content.paid +
    moneyOutsideDocuments(
      claims,
      original.content.settlement.coveredTransactionIds
    )
  const issuedDeductions = corrections.map(({ content }) => content)
  const earlier = whatEarlierRefundsTook({
    original: original.content,
    issuedDeductions,
    claims,
    refundsBefore,
    tipReturned: sum(
      refundsOfPayment.filter(({ isTip }) => isTip).map(({ amount }) => amount)
    ),
    corrected: correctedByRefund(documentsOfPayment),
  })
  const draft = draftRefundCorrection({
    original: original.content,
    earlierCorrections: [...issuedDeductions, ...earlier.owedDeductions],
    aboveGoodsLeft: earlier.aboveGoodsLeft,
    returnsEverything: refundedInAll >= paidInAll,
    refund,
  })
  return { original, draft }
}

/**
 * A refund the payment's document stands for that returned only money above
 * its goods: a corrective document would correct nothing (tax-document/0017).
 */
export const refundCorrectsNothing = (facts: RefundCorrectionFacts): boolean =>
  draftOfRefund(facts)?.draft === null

export const deriveRefundCorrectionState = (
  facts: RefundCorrectionFacts
): RefundCorrectionState => {
  const { refund } = facts
  const drafted = draftOfRefund(facts)
  if (drafted === null || drafted.draft === null) return { type: "none" }
  const { original, draft } = drafted
  const correction = {
    paymentId: refund.paymentId,
    refundId: refund.id,
    originalDocumentId: original.id,
    draft,
  }
  return refund.issuesCorrection
    ? {
        type: "due",
        owner: refund.deviceId,
        ownerCouldIssueAt: refund.refundedAt,
        correction,
      }
    : { type: "offered", correction }
}

export type RefundDocumentsView =
  | { readonly type: "none" }
  | {
      readonly type: "issued"
      readonly documents: ReadonlyArray<
        IssuedDocument<CorrectiveDocumentContent>
      >
      readonly unreadableDocuments: number
      readonly surplusCorrections: ReadonlyArray<string>
    }
  | { readonly type: "offered" }
  | {
      readonly type: "notIssuedYet"
      readonly owner: DeviceId | null
      readonly issueHereFrom: TimestampMs | null
    }

export const deriveRefundDocumentsView = ({
  facts,
  salesOfPayment,
  reversalsOfPayment,
  showsEetCode,
  seenDueAt,
}: {
  readonly facts: RefundCorrectionFacts
  readonly salesOfPayment: ReadonlyArray<EetSaleOfPayment>
  readonly reversalsOfPayment: ReadonlyArray<EetReversalOfPayment>
  /** `documentShowsEetCode` of the account's settings (tax-document/0036). */
  readonly showsEetCode: boolean
  readonly seenDueAt: TimestampMs | undefined
}): RefundDocumentsView => {
  const rows = facts.documentsOfPayment.filter(
    (document) => document.refundId === facts.refund.id
  )
  if (rows.length > 0) {
    const documents = rows.flatMap((row) => {
      const correction = readCorrection(
        row,
        salesOfPayment,
        reversalsOfPayment,
        showsEetCode
      )
      return correction === null ? [] : [correction]
    })
    const surplus = surplusCorrectionIds(facts.documentsOfPayment)
    return {
      type: "issued",
      documents,
      unreadableDocuments: rows.length - documents.length,
      surplusCorrections: documents
        .filter((document) => surplus.has(document.id))
        .map((document) => document.content.number),
    }
  }
  const state = deriveRefundCorrectionState(facts)
  switch (state.type) {
    case "none":
    case "offered":
      return { type: state.type }
    case "due":
      return {
        type: "notIssuedYet",
        owner: state.owner,
        issueHereFrom: issueHereFrom(state.ownerCouldIssueAt, seenDueAt),
      }
  }
}

export const toRefundCorrectionFacts = (
  row: RefundCorrectionFactsRow
): RefundCorrectionFacts => ({
  refund: {
    id: row.id,
    paymentId: row.paymentId,
    deviceId: row.deviceId,
    amount: row.amount,
    method: row.method,
    refundedAt: row.refundedAt,
    isTip: row.isTip === sqliteTrue,
    issuesCorrection: row.issuesCorrection === sqliteTrue,
    lines: row.lines,
  },
  documentsOfPayment: row.documentsOfPayment,
  claims: settlementClaimsOf(
    { amount: row.paymentAmount, currency: row.paymentCurrency },
    row.claims
  ),
  refundsOfPayment: row.refundsOfPayment.map((refund) => ({
    id: refund.id,
    amount: refund.amount,
    refundedAt: refund.refundedAt,
    isTip: refund.isTip === sqliteTrue,
    lines: refund.lines,
  })),
})
