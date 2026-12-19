import { TZDate } from "@date-fns/tz"
import { sqliteTrue } from "@evolu/common"
import { format } from "date-fns"

import type { AccountTransactionKind } from "../account-transaction/account-transaction-types.ts"
import { calculateTaxRecap } from "../bill-line/bill-line-tax-utils.ts"
import type { DeviceId } from "../device/device-types.ts"
import {
  deriveReceivedTipAmount,
  roundCashAmount,
} from "../payment/payment-cash-utils.ts"
import { calculatePaymentBaseAmount } from "../payment/payment-tip-utils.ts"
import { formatPaymentNumber } from "../payment-number/payment-number-utils.ts"
import type { RefundId, RefundMethod } from "../refund/refund-types.ts"
import { sum } from "../shared/money.ts"
import type { NumberingCodeIndex } from "../shared/numbering.ts"
import {
  type DateString,
  type FiatCurrency,
  Integer,
  TimestampMs,
} from "../shared/schema.ts"
import { pragueDay } from "../tax-document/tax-document-content-utils.ts"
import { derivePaymentSettlement } from "../tax-document/tax-document-settlement-utils.ts"
import type { TaxDocumentContent } from "../tax-document/tax-document-types.ts"
import {
  isCorrectiveDocument,
  readDocumentContent,
  readSaleDocumentContent,
  settlementClaimsOf,
  standingDocumentRows,
} from "../tax-document/tax-document-utils.ts"
import type { TaxRateRow } from "../tax-rate/tax-rate.ts"
import type {
  SalesExportPaymentRow,
  SalesExportRefundRow,
} from "./accounting-export-queries.ts"

const DayPattern = /^(\d{4})-(\d{2})-(\d{2})$/u

/** The start of a `yyyy-MM-dd` day in Prague, or `null` for a malformed day. */
export const pragueDayStart = (day: string): TimestampMs | null => {
  const [, year, month, date] = DayPattern.exec(day) ?? []
  if (year === undefined || month === undefined || date === undefined) {
    return null
  }
  const midnight = new TZDate(
    Number(year),
    Number(month) - 1,
    Number(date),
    "Europe/Prague"
  )
  return format(midnight, "yyyy-MM-dd") === day
    ? TimestampMs(midnight.getTime())
    : null
}

/** How money moved: a claimed account transaction's kind, or a refund's method. */
export type MovementMethod = AccountTransactionKind | RefundMethod

/**
 * One rate of a movement's goods. A `null` rate holds the goods no rate
 * covers: a non-payer's, a receipt's, or lines that do not add up to the
 * goods. The rows of a movement always add up to its goods.
 */
export interface VatRow {
  readonly ratePercentage: number | null
  readonly rateName: string | null
  readonly base: number
  readonly tax: number
  readonly total: number
}

/**
 * A movement of the sales export (closing/0015). `amount` is the money that
 * moved, signed (a refund below zero), and it is
 * `goods + tip + rounding + overpayment`.
 */
export interface MovementContent {
  /** A settlement, `refundedAt` or `claimedAt`. */
  readonly movedAt: number
  /** The day of supply in Europe/Prague. */
  readonly suppliedOn: string
  readonly method: MovementMethod
  readonly currency: FiatCurrency
  readonly amount: number
  readonly goods: number
  readonly tip: number
  readonly rounding: number
  readonly overpayment: number
  readonly vat: ReadonlyArray<VatRow>
  /** The documents its VAT comes from: a sale's standing one, a refund's corrective one. */
  readonly documents: ReadonlyArray<{
    readonly id: string
    readonly number: string
  }>
  /** The payment's number; for a refund, the refunded payment's. */
  readonly paymentNumber: number | null
  /** The same number as staff reads it (`261215-A-17`, payment/0039). */
  readonly formattedPaymentNumber: string | null
  readonly deviceId: string | null
  readonly deviceName: string | null
}

/** A paid sale, money a claim brought above it, or a refund. */
export interface Movement {
  readonly kind: "sale" | "extraMoney" | "refund"
  readonly paymentId: string
  readonly content: MovementContent
}

export interface MovementContext {
  readonly vatPayer: boolean
  readonly taxRates: ReadonlyArray<Pick<TaxRateRow, "id" | "name" | "rate">>
  readonly deviceNames: ReadonlyMap<string, string>
  /** Refunds of money above the goods only, which no corrective document corrects. */
  readonly correctsNothing: ReadonlySet<RefundId>
}

type Claim = SalesExportPaymentRow["claims"][number]

const formattedPaymentNumberOf = (row: {
  readonly paymentNumber: number | null
  readonly paymentCodeIndex: NumberingCodeIndex | null
  readonly paymentNumberDate: DateString | null
}): string | null =>
  formatPaymentNumber({
    date: row.paymentNumberDate,
    codeIndex: row.paymentCodeIndex,
    serialNumber: row.paymentNumber,
  })

const unrated = (total: number): VatRow => ({
  ratePercentage: null,
  rateName: null,
  base: total,
  tax: 0,
  total,
})

/** The rows given, and the goods they miss without a rate, so they add up to the goods. */
const vatAddingUpTo = (
  rows: ReadonlyArray<VatRow>,
  goods: number
): ReadonlyArray<VatRow> => {
  const rest = goods - sum(rows.map((row) => row.total))
  return rest === 0 ? rows : [...rows, unrated(rest)]
}

/**
 * A VAT payer's goods by rate from the lines a payment froze, as the
 * statistics count them. A non-payer's goods carry no rate.
 *
 * ponytail: lines that do not add up to the goods — a payment of part of a
 * bill freezes the whole bill — leave the goods without a rate rather than
 * guess the share; split them the way documents name items if that matters.
 */
const vatOfLines = (
  lines: ReadonlyArray<{
    readonly taxRateId: SalesExportPaymentRow["lines"][number]["taxRateId"]
    readonly totalAmount: Integer
    readonly discountShare: Integer | null
  }>,
  goods: number,
  context: Pick<MovementContext, "vatPayer" | "taxRates">
): ReadonlyArray<VatRow> => {
  if (!context.vatPayer) return vatAddingUpTo([], goods)
  const rows = calculateTaxRecap(lines, context.taxRates).map((row) => ({
    ratePercentage: row.ratePercentage,
    rateName: row.name,
    base: row.baseAmount,
    tax: row.taxAmount,
    total: row.grossAmount,
  }))
  return sum(rows.map((row) => row.total)) === goods
    ? rows
    : vatAddingUpTo([], goods)
}

const negateVat = (row: VatRow): VatRow => ({
  ...row,
  base: -row.base,
  tax: -row.tax,
  total: -row.total,
})

/** The earliest claim of each transaction: one movement per transaction. */
const distinctClaims = (claims: ReadonlyArray<Claim>): ReadonlyArray<Claim> =>
  [
    ...new Map(
      [...claims]
        .sort((earlier, later) => later.claimedAt - earlier.claimedAt)
        .map((claim) => [claim.accountTransactionId, claim])
    ).values(),
  ].sort((earlier, later) => earlier.claimedAt - later.claimedAt)

const deviceNameOf = (
  deviceId: DeviceId | null,
  context: Pick<MovementContext, "deviceNames">
): string | null =>
  deviceId === null ? null : (context.deviceNames.get(deviceId) ?? null)

/**
 * A settled payment's sale and the money each claim brought above it. A
 * payment its money did not cover, or that was canceled, has none.
 */
export const paymentMovements = (
  payment: SalesExportPaymentRow,
  context: MovementContext
): ReadonlyArray<Movement> => {
  const settlement = derivePaymentSettlement(
    payment,
    settlementClaimsOf(payment, payment.claims)
  )
  if (settlement.type !== "settled") return []

  const claims = distinctClaims(payment.claims)
  const moneyOf = new Map(
    settlementClaimsOf(payment, [...claims]).map((claim) => [
      claim.accountTransactionId,
      claim.money,
    ])
  )
  const covered = new Set<string>(settlement.coveredTransactionIds)
  const standing = standingDocumentRows(payment.documents)
  const [standingRow] = standing
  const document =
    standing.length === 1 && standingRow !== undefined
      ? readSaleDocumentContent(standingRow.contentJson)
      : null
  const amount = sum(
    claims
      .filter((claim) => covered.has(claim.accountTransactionId))
      .map((claim) => moneyOf.get(claim.accountTransactionId) ?? 0)
  )
  const paymentGoods = calculatePaymentBaseAmount(payment)
  const paidInCash = settlement.claim.kind === "cashRegister"
  const goods = document?.goodsTotal ?? paymentGoods
  const rounding =
    document?.rounding ??
    (paidInCash
      ? roundCashAmount({ amount: paymentGoods, currency: payment.currency }) -
        paymentGoods
      : 0)
  const tip =
    document?.tip ??
    (paidInCash ? deriveReceivedTipAmount(payment) : payment.tipAmount)
  const paymentNumber = {
    paymentNumber: payment.paymentNumber,
    formattedPaymentNumber: formattedPaymentNumberOf(payment),
  }
  const saleDeviceId = settlement.claim.deviceId ?? payment.deviceId

  const sale: Movement = {
    kind: "sale",
    paymentId: payment.id,
    content: {
      movedAt: settlement.settledAt,
      suppliedOn:
        document === null
          ? pragueDay(new Date(payment.createdAt))
          : (document.suppliedOn ?? document.issuedOn),
      method: settlement.claim.kind,
      currency: payment.currency,
      amount,
      goods,
      tip,
      rounding,
      overpayment: amount - goods - tip - rounding,
      vat:
        document === null
          ? vatOfLines(payment.lines, goods, context)
          : vatAddingUpTo(document.recap, goods),
      documents:
        document === null || standingRow === undefined
          ? []
          : [{ id: standingRow.id, number: document.number }],
      ...paymentNumber,
      deviceId: saleDeviceId,
      deviceName: deviceNameOf(saleDeviceId, context),
    },
  }
  const extraMoney = claims
    .filter((claim) => !covered.has(claim.accountTransactionId))
    .map((claim): Movement => {
      const money = moneyOf.get(claim.accountTransactionId) ?? 0
      const deviceId = claim.deviceId ?? payment.deviceId
      return {
        kind: "extraMoney",
        paymentId: payment.id,
        content: {
          movedAt: claim.claimedAt,
          suppliedOn: pragueDay(new Date(claim.claimedAt)),
          method: claim.kind,
          currency: payment.currency,
          amount: money,
          goods: 0,
          tip: 0,
          rounding: 0,
          overpayment: money,
          vat: [],
          documents: [],
          ...paymentNumber,
          deviceId,
          deviceName: deviceNameOf(deviceId, context),
        },
      }
    })
  return [sale, ...extraMoney]
}

/** A refund, its money below zero, its VAT from its corrective document or its lines. */
export const refundMovement = (
  refund: SalesExportRefundRow,
  context: MovementContext
): Movement => {
  const isTip = refund.isTip === sqliteTrue
  const handed = refund.method === "cashRegister" ? refund.handedAmount : null
  const moved = handed ?? refund.amount
  const documents = refund.documents.flatMap((row) => {
    const content: TaxDocumentContent | null = readDocumentContent(
      row.contentJson
    )
    return content !== null && isCorrectiveDocument(content)
      ? [{ id: row.id, content }]
      : []
  })
  const [document] = documents
  // A corrective document states the goods only: money the payment took
  // above them comes back first and corrects nothing (tax-document/0017).
  const aboveGoodsOnly =
    isTip || (document === undefined && context.correctsNothing.has(refund.id))
  const goods = aboveGoodsOnly ? 0 : (document?.content.total ?? -refund.amount)
  const vat = aboveGoodsOnly
    ? []
    : document === undefined
      ? vatOfLines(
          refund.lines.map((line) => ({
            taxRateId: line.taxRateId,
            totalAmount: Integer(line.amount),
            discountShare: null,
          })),
          refund.amount,
          context
        ).map(negateVat)
      : vatAddingUpTo(document.content.recap, goods)
  return {
    kind: "refund",
    paymentId: refund.paymentId,
    content: {
      movedAt: refund.refundedAt,
      suppliedOn:
        document?.content.correctedOn ?? pragueDay(new Date(refund.refundedAt)),
      method: refund.method,
      currency: refund.currency,
      amount: -moved,
      goods,
      tip: isTip ? -refund.amount : 0,
      rounding: refund.amount - moved,
      overpayment: isTip ? 0 : -refund.amount - goods,
      vat,
      documents: documents.map(({ id, content }) => ({
        id,
        number: content.number,
      })),
      paymentNumber: refund.paymentNumber,
      formattedPaymentNumber: formattedPaymentNumberOf(refund),
      deviceId: refund.deviceId,
      deviceName: deviceNameOf(refund.deviceId, context),
    },
  }
}
