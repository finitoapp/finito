import { sqliteTrue } from "@evolu/common"

import { prorateTaxRecap } from "../bill-line/bill-line-tax-utils.ts"
import type { DeviceId } from "../device/device-types.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import type { RefundId, RefundMethod } from "../refund/refund-types.ts"
import { NonNegativeInteger, type TimestampMs } from "../shared/schema.ts"
import { TaxRatePercentage } from "../tax-rate/tax-rate-types.ts"
import {
  pragueClockTime,
  pragueDay,
  recapOf,
} from "./tax-document-content-utils.ts"
import { type Holding, holdingsOf } from "./tax-document-holding-utils.ts"
import type { RefundCorrectionFactsRow } from "./tax-document-queries.ts"
import {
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
  byCodeUnits,
  type EetReversalOfPayment,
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
  readonly byItems: boolean
}

export interface OriginalDocument {
  readonly id: TaxDocumentId
  readonly content: SaleDocumentContent
}

const sum = (amounts: ReadonlyArray<number>): number =>
  amounts.reduce((total, amount) => total + amount, 0)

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

const returnedLines = (
  original: SaleDocumentContent,
  holdings: ReadonlyArray<Holding>,
  lines: ReadonlyArray<ReturnedLine>
): ReadonlyArray<DocumentLine> => {
  const left = new Map(
    holdings.map((holding) => [holding.ratePercentage, holding.total])
  )
  return lines.flatMap((returned) => {
    const line = original.lines.find(
      (listed) => listed.itemId === returned.itemId
    )
    if (line === undefined) return []
    const holding = left.get(line.ratePercentage) ?? 0
    const net = Math.min(returned.amount, holding)
    if (net <= 0) return []
    left.set(line.ratePercentage, holding - net)
    const discountBack = Math.min(
      net,
      Math.round((negated(line.discount) * returned.quantity) / line.quantity)
    )
    return [
      {
        ...line,
        quantity: returned.quantity,
        amount: net + discountBack,
        discount: negated(discountBack),
      },
    ]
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

const correctionOf = (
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
  readonly earlierCorrections: ReadonlyArray<CorrectiveDocumentContent>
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
    const lines = returnedLines(original, holdings, refund.lines)
    const total = sum(lines.map((line) => line.amount + line.discount))
    return total === 0
      ? null
      : correctionOf(original, {
          ...byRefund,
          corrects: "lines",
          lines,
          recap: recapOf(lines).map(withinWhatItHolds(holdings)),
          total,
        })
  }

  const stillHeld = sum(holdings.map((holding) => Math.max(0, holding.total)))
  const corrected = returnsEverything
    ? stillHeld
    : Math.min(Math.max(0, refund.amount - aboveGoodsLeft), stillHeld)
  return corrected === 0
    ? null
    : correctionOf(original, {
        ...byRefund,
        corrects: "partOfPayment",
        lines: [],
        recap:
          corrected === stillHeld
            ? recapOfAllItHolds(holdings)
            : recapOfPartOfPayment(holdings, corrected).map(
                withinWhatItHolds(holdings)
              ),
        total: corrected,
      })
}

export const issueCorrection = (
  draft: CorrectiveDocumentDraft,
  issue: { readonly number: string; readonly issuedAt: Date }
): CorrectiveDocumentContent => ({
  ...draft,
  number: issue.number,
  issuedOn: pragueDay(issue.issuedAt),
  issuedAtTime: pragueClockTime(issue.issuedAt),
})

export const draftDuplicateCancel = ({
  original,
  cancelledAt,
}: {
  readonly original: SaleDocumentContent
  readonly cancelledAt: Date
}): CorrectiveDocumentDraft =>
  correctionOf(original, {
    reason: "duplicate",
    correctedOn: pragueDay(cancelledAt),
    refundMethod: null,
    corrects: "lines",
    lines: original.lines,
    recap: original.recap,
    total: original.goodsTotal,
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

const moneyAboveGoodsLeft = ({
  original,
  claims,
  refundsBefore,
  corrected,
}: {
  readonly original: SaleDocumentContent
  readonly claims: ReadonlyArray<SettlementClaim>
  readonly refundsBefore: ReadonlyArray<RefundSummary>
  readonly corrected: ReadonlyMap<RefundId, number>
}): number =>
  Math.max(
    0,
    moneyAboveGoods(original, claims) -
      sum(
        refundsBefore
          .filter((refund) => !refund.isTip && !refund.byItems)
          .map((refund) =>
            Math.max(0, refund.amount - (corrected.get(refund.id) ?? 0))
          )
      )
  )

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

const refundedBefore =
  (refund: RefundWithLines) =>
  (other: RefundSummary): boolean =>
    other.refundedAt < refund.refundedAt ||
    (other.refundedAt === refund.refundedAt && other.id < refund.id)

export const deriveRefundCorrectionState = ({
  refund,
  documentsOfPayment,
  claims,
  refundsOfPayment,
}: RefundCorrectionFacts): RefundCorrectionState => {
  const isCorrected = documentsOfPayment.some(
    (document) => document.refundId === refund.id
  )
  const [original] = standingOriginals(documentsOfPayment)
  if (isCorrected || original === undefined) return { type: "none" }
  const corrections = readCorrectionsOf(original.id, documentsOfPayment)
  if (corrections === null) return { type: "none" }

  const refundsBefore = refundsOfPayment.filter(refundedBefore(refund))
  const refundedInAll =
    refund.amount + sum(refundsBefore.map((other) => other.amount))
  const paidInAll =
    original.content.paid +
    moneyOutsideDocuments(
      claims,
      original.content.settlement.coveredTransactionIds
    )
  const draft = draftRefundCorrection({
    original: original.content,
    earlierCorrections: corrections.map(({ content }) => content),
    aboveGoodsLeft: moneyAboveGoodsLeft({
      original: original.content,
      claims,
      refundsBefore,
      corrected: correctedByRefund(documentsOfPayment),
    }),
    returnsEverything: refundedInAll >= paidInAll,
    refund,
  })
  if (draft === null) return { type: "none" }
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
  reversalsOfPayment,
  seenDueAt,
}: {
  readonly facts: RefundCorrectionFacts
  readonly reversalsOfPayment: ReadonlyArray<EetReversalOfPayment>
  readonly seenDueAt: TimestampMs | undefined
}): RefundDocumentsView => {
  const rows = facts.documentsOfPayment.filter(
    (document) => document.refundId === facts.refund.id
  )
  if (rows.length > 0) {
    const documents = rows.flatMap((row) => {
      const correction = readCorrection(row, reversalsOfPayment)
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
    byItems: refund.byItems === 1,
  })),
})
