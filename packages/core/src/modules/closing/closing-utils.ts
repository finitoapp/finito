import { sqliteTrue } from "@evolu/common"
import { z } from "zod"
import { jsonCodec } from "../../zod-utils.ts"
import { calculateTaxRecap } from "../bill-line/bill-line-tax-utils.ts"
import type { DeviceId } from "../device/device-types.ts"
import type { EetTipOwner } from "../eet/eet-types.ts"
import {
  deriveReceivedTipAmount,
  roundCashAmount,
} from "../payment/payment-cash-utils.ts"
import { calculatePaymentBaseAmount } from "../payment/payment-tip-utils.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import { formatPaymentNumber } from "../payment-number/payment-number-utils.ts"
import type { ReconciliationClaimId } from "../reconciliation-claim/reconciliation-claim-types.ts"
import type { RefundId } from "../refund/refund-types.ts"
import {
  type ExpectedCash,
  expectedCash,
  orderCurrencies,
} from "../sales-stats/sales-stats-utils.ts"
import type { NumberingCodeIndex } from "../shared/numbering.ts"
import { nextSerial } from "../shared/numbering.ts"
import {
  type Currency,
  type DateString,
  type FiatCurrency,
  Integer,
  type PositiveInteger,
  TimestampMs,
} from "../shared/schema.ts"
import {
  pragueDay,
  pragueYear,
} from "../tax-document/tax-document-content-utils.ts"
import { derivePaymentSettlement } from "../tax-document/tax-document-settlement-utils.ts"
import type { TaxDocumentContent } from "../tax-document/tax-document-types.ts"
import {
  isCorrectiveDocument,
  type PaymentDocumentState,
  readDocumentContent,
  readSaleDocumentContent,
  settlementClaimsOf,
  standingDocumentRows,
} from "../tax-document/tax-document-utils.ts"
import type { TaxRateRow } from "../tax-rate/tax-rate.ts"
import {
  correctionKey,
  createClosingId,
  createOpeningId,
  defaultStartDay,
  extraMoneyKey,
  formatClosingNumber,
  refundKey,
  saleKey,
  startDayCutoff,
} from "./closing-number-utils.ts"
import type {
  ClaimRow,
  ClosingListRow,
  ClosingReads,
  DoubleTakeEntryRow,
  PaymentMovementRow,
  RefundMovementRow,
} from "./closing-queries.ts"
import {
  type BitcoinOwner,
  type ClosingContent,
  ClosingContentSchema,
  type ClosingEntryContent,
  ClosingEntryContentSchema,
  type ClosingEntryPart,
  type ClosingId,
  type ClosingMethod,
  type ClosingVatRow,
  type CurrencyAmount,
  type HeldBackMovement,
  type HeldBackReason,
  type MovementKind,
  type OwnerDeposit,
} from "./closing-types.ts"

export const ClosingContentJson = jsonCodec(ClosingContentSchema)
export const ClosingEntryContentJson = jsonCodec(ClosingEntryContentSchema)

/** A movement's payment number as an entry freezes it (payment/0039). */
export const formattedPaymentNumberOf = (row: {
  readonly paymentNumber: number | null
  readonly paymentCodeIndex: NumberingCodeIndex | null
  readonly paymentNumberDate: DateString | null
}): string | null =>
  formatPaymentNumber({
    date: row.paymentNumberDate,
    codeIndex: row.paymentCodeIndex,
    serialNumber: row.paymentNumber,
  })

export const readClosingContent = (
  contentJson: string | null
): ClosingContent | null => {
  if (contentJson === null) return null
  const decoded = z.safeDecode(ClosingContentJson, contentJson)
  return decoded.success ? decoded.data : null
}

export const readClosingEntryContent = (
  contentJson: string
): ClosingEntryContent | null => {
  const decoded = z.safeDecode(ClosingEntryContentJson, contentJson)
  return decoded.success ? decoded.data : null
}

/** The methods whose money is bitcoin (closing/0006). */
const bitcoinMethods: ReadonlySet<ClosingMethod> = new Set([
  "spark",
  "cashu",
  "lightningAddress",
  "onchain",
])

export const isBitcoinMethod = (method: ClosingMethod): boolean =>
  bitcoinMethods.has(method)

const sum = (amounts: ReadonlyArray<number>): number =>
  amounts.reduce((total, amount) => total + amount, 0)

/** An entry a press writes: a movement no closing holds, or a correction. */
export interface PlannedEntry {
  readonly movementKey: string
  readonly kind: MovementKind
  readonly paymentId: PaymentId
  readonly refundId: RefundId | null
  readonly reconciliationClaimId: ReconciliationClaimId | null
  readonly correctsClosingId: ClosingId | null
  readonly content: ClosingEntryContent
  /** The claims whose money it takes: the press marks them with its closing (closing/0009). */
  readonly claimIds: ReadonlyArray<ReconciliationClaimId>
}

/** Why a payment's sale waits on its document, if it does. */
export type DocumentHold = Extract<
  HeldBackReason,
  "documentWaits" | "documentUndecided"
>

/**
 * What holds a sale back by its payment's document state: one that waits
 * (closing/0004) or awaits staff's answer (closing/0011). A declined one is
 * closed from its lines, as on an account without documents.
 */
export const documentHolds = {
  none: null,
  undecided: "documentUndecided",
  declined: null,
  broughtLess: null,
  broughtNoGoods: null,
  waits: "documentWaits",
  due: "documentWaits",
} satisfies Record<PaymentDocumentState["type"], DocumentHold | null>

/** A movement no entry holds yet. */
export interface Movement extends PlannedEntry {
  readonly heldBack: HeldBackReason | null
  /** The closing its rows name already (closing/0009): one that took it, its entry not here. */
  readonly flagged: ClosingId | null
}

/**
 * Money a payment brought that no sale holds (closing/0010): underpaid, or
 * canceled after it came. `returned`: its refunds gave all of it back.
 */
interface Unresolved {
  readonly reason: Extract<HeldBackReason, "underpaid" | "canceledWithMoney">
  readonly returned: boolean
}

type TaxRates = ReadonlyArray<Pick<TaxRateRow, "id" | "name" | "rate">>

interface MovementContext {
  readonly periodFrom: number
  readonly vatPayer: boolean
  readonly taxRates: TaxRates
  readonly deviceNames: ReadonlyMap<string, string>
  readonly documentHolds: ReadonlyMap<PaymentId, DocumentHold>
  readonly correctionWaits: ReadonlySet<RefundId>
  /** Refunds of money above the goods only, which no corrective document corrects. */
  readonly correctsNothing: ReadonlySet<RefundId>
  readonly unresolved: ReadonlyMap<PaymentId, Unresolved>
}

const unrated = (total: number): ClosingVatRow => ({
  ratePercentage: null,
  rateName: null,
  base: total,
  tax: 0,
  total,
})

/** The rows given, and the goods they miss without a rate, so they add up to the goods. */
const vatAddingUpTo = (
  rows: ReadonlyArray<ClosingVatRow>,
  goods: number
): ClosingVatRow[] => {
  const rest = goods - sum(rows.map((row) => row.total))
  return rest === 0 ? [...rows] : [...rows, unrated(rest)]
}

/**
 * A VAT payer's goods by rate from the lines a payment froze, as the
 * statistics count them (closing/0004). A non-payer's goods carry no rate.
 *
 * ponytail: lines that do not add up to the goods — a payment of part of a
 * bill freezes the whole bill — leave the goods without a rate rather than
 * guess the share; split them the way documents name items if that matters.
 */
const vatOfLines = (
  lines: ReadonlyArray<{
    readonly taxRateId: PaymentMovementRow["lines"][number]["taxRateId"]
    readonly totalAmount: Integer
    readonly discountShare: Integer | null
  }>,
  goods: number,
  context: Pick<MovementContext, "vatPayer" | "taxRates">
): ClosingVatRow[] => {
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

const negateVat = (row: ClosingVatRow): ClosingVatRow => ({
  ...row,
  base: -row.base,
  tax: -row.tax,
  total: -row.total,
})

/** The earliest claim of each transaction: one movement per transaction. */
const distinctClaims = (
  claims: ReadonlyArray<ClaimRow>
): ReadonlyArray<ClaimRow> =>
  [
    ...new Map(
      [...claims]
        .sort((earlier, later) => later.claimedAt - earlier.claimedAt)
        .map((claim) => [claim.accountTransactionId, claim])
    ).values(),
  ].sort((earlier, later) => earlier.claimedAt - later.claimedAt)

const partOf = (
  payment: PaymentMovementRow,
  claim: ClaimRow,
  amount: number
): ClosingEntryPart => {
  const bitcoin = isBitcoinMethod(claim.kind)
  return {
    transactionId: claim.accountTransactionId,
    method: claim.kind,
    amount,
    sats: claim.currency === "BTC" ? claim.amount : null,
    exchangeRate: bitcoin ? claim.exchangeRate : null,
    exchangeRateFetchedAt: bitcoin ? claim.exchangeRateFetchedAt : null,
    cardAuthCode:
      claim.kind === "cardSwitchio"
        ? payment.switchioAuthCode
        : claim.kind === "qerkoTerminal"
          ? payment.qerkoAuthCode
          : null,
    cardSequenceNumber:
      claim.kind === "cardSwitchio"
        ? payment.switchioSequenceNumber
        : claim.kind === "qerkoTerminal"
          ? payment.qerkoSequenceNumber
          : null,
  }
}

const deviceNameOf = (
  deviceId: DeviceId | null,
  context: Pick<MovementContext, "deviceNames">
): string | null =>
  deviceId === null ? null : (context.deviceNames.get(deviceId) ?? null)

interface ByClosing {
  readonly closingCutoffAt: number | null
  readonly closingId: string
}

/** The keeper of a movement two closings took first: the earlier cutoff, then the smaller id (closing/0002). */
const byCutoffThenId = (earlier: ByClosing, later: ByClosing): number =>
  (earlier.closingCutoffAt ?? 0) - (later.closingCutoffAt ?? 0) ||
  (earlier.closingId < later.closingId
    ? -1
    : earlier.closingId > later.closingId
      ? 1
      : 0)

/**
 * The transactions a sale entry froze, or `null` with no sale entry. When
 * two closings took the sale, the keeper's (closing/0002): a transaction
 * only a surplus entry froze, which its correction takes back out, closes
 * as extra money. While one of those closings has not synced, every sale
 * entry's, so nothing the keeper may hold closes as extra money.
 */
const frozenSaleOf = (
  entries: PaymentMovementRow["entries"]
): ReadonlyArray<string | null> | null => {
  const sales = entries.flatMap(({ saleContentJson, ...entry }) =>
    saleContentJson === null ? [] : [{ ...entry, saleContentJson }]
  )
  const [keeper] = sales.toSorted(byCutoffThenId)
  if (keeper === undefined) return null
  const read = sales.some((entry) => entry.closingCutoffAt === null)
    ? sales
    : [keeper]
  return read.flatMap(
    (entry) =>
      readClosingEntryContent(entry.saleContentJson)?.parts.map(
        (part) => part.transactionId
      ) ?? []
  )
}

/** Every claim row of the given transactions: the press marks them all (closing/0009). */
const claimIdsOf = (
  payment: PaymentMovementRow,
  transactionIds: ReadonlyArray<string | null>
): ReadonlyArray<ReconciliationClaimId> =>
  payment.claims
    .filter((claim) => transactionIds.includes(claim.accountTransactionId))
    .map((claim) => claim.claimId)

const flaggedOf = (
  payment: PaymentMovementRow,
  transactionIds: ReadonlyArray<string | null>
): ClosingId | null =>
  payment.claims.find(
    (claim) =>
      claim.closingId !== null &&
      transactionIds.includes(claim.accountTransactionId)
  )?.closingId ?? null

const moneyByTransaction = (
  payment: PaymentMovementRow,
  claims: ReadonlyArray<ClaimRow>
): ReadonlyMap<string, number> =>
  new Map(
    settlementClaimsOf(payment, [...claims]).map((claim) => [
      claim.accountTransactionId,
      claim.money,
    ])
  )

/**
 * A payment's claims, less those whose money a closing already booked as
 * extra money once all of it came back (closing/0010).
 */
const unbookedClaimsOf = (
  payment: PaymentMovementRow
): ReadonlyArray<ClaimRow> => {
  const closedKeys = new Set<string>(
    payment.entries.map((entry) => entry.movementKey)
  )
  return distinctClaims(payment.claims).filter(
    (claim) =>
      !closedKeys.has(extraMoneyKey(payment.id, claim.accountTransactionId))
  )
}

/**
 * Whether the payment brought money no sale holds (closing/0010): no sale
 * entry, not settled, and money came that no closing booked yet, underpaid
 * or canceled after it came. It is returned once the refunds no closing
 * booked yet give all of that money back.
 */
export const unresolvedOf = (
  payment: PaymentMovementRow
): Unresolved | null => {
  const closedKeys = new Set<string>(
    payment.entries.map((entry) => entry.movementKey)
  )
  if (closedKeys.has(saleKey(payment.id))) return null
  const claims = distinctClaims(payment.claims)
  if (
    derivePaymentSettlement(payment, settlementClaimsOf(payment, [...claims]))
      .type === "settled"
  ) {
    return null
  }
  const brought = sum([
    ...moneyByTransaction(payment, unbookedClaimsOf(payment)).values(),
  ])
  if (brought <= 0) return null
  return {
    reason:
      payment.canceledAt !== null && payment.confirmedPaidAt === null
        ? "canceledWithMoney"
        : "underpaid",
    returned:
      sum(
        payment.refunds
          .filter((refund) => !closedKeys.has(refundKey(refund.id)))
          .map((refund) => refund.amount)
      ) >= brought,
  }
}

/** Money a claim brought above any sale: its own movement (closing/0002). */
const extraMoneyOf = (
  payment: PaymentMovementRow,
  claim: ClaimRow,
  amount: number,
  heldBack: HeldBackReason | null,
  context: MovementContext
): Movement => {
  const deviceId = claim.deviceId ?? payment.deviceId
  return {
    movementKey: extraMoneyKey(payment.id, claim.accountTransactionId),
    kind: "extraMoney",
    paymentId: payment.id,
    refundId: null,
    reconciliationClaimId: claim.claimId,
    correctsClosingId: null,
    claimIds: claimIdsOf(payment, [claim.accountTransactionId]),
    heldBack,
    flagged: flaggedOf(payment, [claim.accountTransactionId]),
    content: {
      movedAt: claim.claimedAt,
      suppliedOn: pragueDay(new Date(claim.claimedAt)),
      late: claim.claimedAt < context.periodFrom,
      method: claim.kind,
      currency: payment.currency,
      amount,
      goods: 0,
      tip: 0,
      rounding: 0,
      overpayment: amount,
      parts: [partOf(payment, claim, amount)],
      vat: [],
      documents: [],
      paymentNumber: payment.paymentNumber,
      formattedPaymentNumber: formattedPaymentNumberOf(payment),
      deviceId,
      deviceName: deviceNameOf(deviceId, context),
      originalDocumentNumber: null,
      cashHanded: null,
    },
  }
}

/**
 * An unresolved payment's money no closing booked yet (closing/0010): held
 * back whole, under the sale's key, never booked; or, once its refunds gave
 * all of it back, each claim as extra money beside refunds that return no
 * goods.
 */
const unresolvedMovements = (
  payment: PaymentMovementRow,
  { reason, returned }: Unresolved,
  context: MovementContext
): ReadonlyArray<Movement> => {
  const claims = unbookedClaimsOf(payment)
  const moneyOf = moneyByTransaction(payment, claims)
  if (returned) {
    return claims.map((claim) =>
      extraMoneyOf(
        payment,
        claim,
        moneyOf.get(claim.accountTransactionId) ?? 0,
        null,
        context
      )
    )
  }
  const [first] = claims
  if (first === undefined) return []
  const parts = claims.map((claim) =>
    partOf(payment, claim, moneyOf.get(claim.accountTransactionId) ?? 0)
  )
  const amount = sum(parts.map((part) => part.amount))
  const transactionIds = claims.map((claim) => claim.accountTransactionId)
  const deviceId = first.deviceId ?? payment.deviceId
  return [
    {
      movementKey: saleKey(payment.id),
      kind: "sale",
      paymentId: payment.id,
      refundId: null,
      reconciliationClaimId: first.claimId,
      correctsClosingId: null,
      claimIds: claimIdsOf(payment, transactionIds),
      heldBack: reason,
      flagged: payment.closingId ?? flaggedOf(payment, transactionIds),
      content: {
        movedAt: first.claimedAt,
        suppliedOn: pragueDay(new Date(first.claimedAt)),
        late: first.claimedAt < context.periodFrom,
        method: first.kind,
        currency: payment.currency,
        amount,
        goods: 0,
        tip: 0,
        rounding: 0,
        overpayment: amount,
        parts,
        vat: [],
        documents: [],
        paymentNumber: payment.paymentNumber,
        formattedPaymentNumber: formattedPaymentNumberOf(payment),
        deviceId,
        deviceName: deviceNameOf(deviceId, context),
        originalDocumentNumber: null,
        cashHanded: null,
      },
    },
  ]
}

/**
 * A payment's movements no entry holds yet: a settled payment's sale and
 * its extra money (closing/0002), an unresolved one's money (closing/0010).
 */
export const paymentMovements = (
  payment: PaymentMovementRow,
  context: MovementContext
): ReadonlyArray<Movement> => {
  const unresolved = context.unresolved.get(payment.id)
  if (unresolved !== undefined) {
    return unresolvedMovements(payment, unresolved, context)
  }
  const settlement = derivePaymentSettlement(
    payment,
    settlementClaimsOf(payment, payment.claims)
  )
  if (settlement.type !== "settled") return []

  const closedKeys = new Set<string>(
    payment.entries.map((entry) => entry.movementKey)
  )
  const frozenSale = frozenSaleOf(payment.entries)
  const claims = distinctClaims(payment.claims)
  const moneyOf = moneyByTransaction(payment, claims)
  const standing = standingDocumentRows(payment.documents)
  const saleHeldBack: HeldBackReason | null =
    standing.length > 1
      ? "twoDocuments"
      : standing.length === 0
        ? (context.documentHolds.get(payment.id) ?? null)
        : null

  const movements: Movement[] = []
  const key = saleKey(payment.id)
  if (!closedKeys.has(key)) {
    const [standingRow] = standing
    const document =
      standing.length === 1 && standingRow !== undefined
        ? readSaleDocumentContent(standingRow.contentJson)
        : null
    const covered = claims.filter((claim) =>
      settlement.coveredTransactionIds.includes(claim.accountTransactionId)
    )
    const parts = covered.map((claim) =>
      partOf(payment, claim, moneyOf.get(claim.accountTransactionId) ?? 0)
    )
    const amount = sum(parts.map((part) => part.amount))
    const paymentGoods = calculatePaymentBaseAmount(payment)
    const paidInCash = settlement.claim.kind === "cashRegister"
    const goods = document?.goodsTotal ?? paymentGoods
    const rounding =
      document?.rounding ??
      (paidInCash
        ? roundCashAmount({
            amount: paymentGoods,
            currency: payment.currency,
          }) - paymentGoods
        : 0)
    const tip =
      document?.tip ??
      (paidInCash ? deriveReceivedTipAmount(payment) : payment.tipAmount)
    const deviceId = settlement.claim.deviceId ?? payment.deviceId
    movements.push({
      movementKey: key,
      kind: "sale",
      paymentId: payment.id,
      refundId: null,
      reconciliationClaimId:
        covered.find(
          (claim) =>
            claim.accountTransactionId === settlement.claim.accountTransactionId
        )?.claimId ?? null,
      correctsClosingId: null,
      claimIds: claimIdsOf(payment, settlement.coveredTransactionIds),
      heldBack: saleHeldBack,
      flagged: payment.closingId,
      content: {
        movedAt: settlement.settledAt,
        suppliedOn:
          document === null
            ? pragueDay(new Date(payment.createdAt))
            : (document.suppliedOn ?? document.issuedOn),
        late: settlement.settledAt < context.periodFrom,
        method: settlement.claim.kind,
        currency: payment.currency,
        amount,
        goods,
        tip,
        rounding,
        overpayment: amount - goods - tip - rounding,
        parts,
        vat:
          document === null
            ? vatOfLines(payment.lines, goods, context)
            : vatAddingUpTo(document.recap, goods),
        documents:
          document === null || standingRow === undefined
            ? []
            : [{ id: standingRow.id, number: document.number }],
        paymentNumber: payment.paymentNumber,
        formattedPaymentNumber: formattedPaymentNumberOf(payment),
        deviceId,
        deviceName: deviceNameOf(deviceId, context),
        originalDocumentNumber: null,
        cashHanded: null,
      },
    })
  }

  const covered = new Set<string | null>(
    frozenSale ?? settlement.coveredTransactionIds
  )
  for (const claim of claims) {
    const extraKey = extraMoneyKey(payment.id, claim.accountTransactionId)
    if (covered.has(claim.accountTransactionId) || closedKeys.has(extraKey)) {
      continue
    }
    movements.push(
      extraMoneyOf(
        payment,
        claim,
        moneyOf.get(claim.accountTransactionId) ?? 0,
        frozenSale === null ? saleHeldBack : null,
        context
      )
    )
  }
  return movements
}

/**
 * A refund no entry holds yet (closing/0002), its money below zero. An
 * unresolved payment's waits with it, or, once all its money came back,
 * returns no goods (closing/0010).
 */
export const refundMovement = (
  refund: RefundMovementRow,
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
  const unresolved = context.unresolved.get(refund.paymentId)
  // A corrective document states the goods only: money the payment took
  // above them comes back first and corrects nothing (tax-document/0017).
  // No sale took an unresolved payment's goods, so none come back.
  const aboveGoodsOnly =
    isTip ||
    unresolved !== undefined ||
    (document === undefined && context.correctsNothing.has(refund.id))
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
    movementKey: refundKey(refund.id),
    kind: "refund",
    paymentId: refund.paymentId,
    refundId: refund.id,
    reconciliationClaimId: null,
    correctsClosingId: null,
    claimIds: [],
    heldBack:
      unresolved !== undefined && !unresolved.returned
        ? unresolved.reason
        : context.correctionWaits.has(refund.id)
          ? "correctionWaits"
          : null,
    flagged: refund.closingId,
    content: {
      movedAt: refund.refundedAt,
      suppliedOn:
        document?.content.correctedOn ?? pragueDay(new Date(refund.refundedAt)),
      late: refund.refundedAt < context.periodFrom,
      method: refund.method,
      currency: refund.currency,
      amount: -moved,
      goods,
      tip: isTip ? -refund.amount : 0,
      rounding: refund.amount - moved,
      overpayment: isTip ? 0 : -refund.amount - goods,
      parts: [
        {
          transactionId: null,
          method: refund.method,
          amount: -moved,
          sats: null,
          exchangeRate: null,
          exchangeRateFetchedAt: null,
          cardAuthCode: refund.authCode,
          cardSequenceNumber: refund.sequenceNumber,
        },
      ],
      vat,
      documents: documents.map(({ id, content }) => ({
        id,
        number: content.number,
      })),
      paymentNumber: refund.paymentNumber,
      formattedPaymentNumber: formattedPaymentNumberOf(refund),
      deviceId: refund.deviceId,
      deviceName: deviceNameOf(refund.deviceId, context),
      originalDocumentNumber: document?.content.originalNumber ?? null,
      cashHanded: handed,
    },
  }
}

export interface SurplusEntry {
  readonly entryId: DoubleTakeEntryRow["id"]
  readonly closingId: ClosingId
  /** The corrections booked already take it back out. */
  readonly corrected: boolean
}

/** A movement two closings took (closing/0002). */
export interface DoubleTake {
  readonly movementKey: string
  readonly keptBy: ClosingId
  readonly surplus: ReadonlyArray<SurplusEntry>
}

/** A correction the next press books (closing/0002). */
export interface CorrectionDue {
  readonly entryId: DoubleTakeEntryRow["id"]
  readonly correctionKey: string
}

type DoubleTakeEntry = Pick<
  DoubleTakeEntryRow,
  | "id"
  | "closingId"
  | "movementKey"
  | "kind"
  | "paymentId"
  | "contentJson"
  | "closingCutoffAt"
>

interface WantedCount {
  readonly entry: DoubleTakeEntry
  /** 1 for the entry that holds its movement, 0 for one that took it twice. */
  readonly count: 0 | 1
  readonly keptBy: ClosingId
}

const isUnsynced = (entry: DoubleTakeEntry): boolean =>
  entry.closingCutoffAt === null

const transactionsOf = (entry: DoubleTakeEntry): ReadonlyArray<string | null> =>
  readClosingEntryContent(entry.contentJson)?.parts.map(
    (part) => part.transactionId
  ) ?? []

/**
 * How many times each original entry should count. Of a movement's entries,
 * the one whose closing has the earlier cutoff, then the smaller id, holds
 * it, so every device reads it the same way; extra money whose transaction
 * the sale's keeper froze too is held by that sale. A movement one of whose
 * closings (or one of whose sale's closings) has not synced yet waits.
 *
 * No entry lies before the opening: each closing took movements from the
 * opening its device saw, and the opening only moves earlier (closing/0003).
 */
const wantedCounts = (
  entries: ReadonlyArray<DoubleTakeEntry>
): ReadonlyArray<WantedCount> => {
  const groups = [
    ...Map.groupBy(
      entries.filter((entry) => entry.kind !== "correction"),
      (entry) => entry.movementKey
    ).values(),
  ]
  const keeperOf = (group: ReadonlyArray<DoubleTakeEntry>) =>
    group.some(isUnsynced) ? null : (group.toSorted(byCutoffThenId)[0] ?? null)
  const keptSales = new Map(
    groups.flatMap((group) => {
      const [first] = group
      return first?.kind === "sale"
        ? [[first.paymentId, keeperOf(group)] as const]
        : []
    })
  )
  return groups.flatMap((group): ReadonlyArray<WantedCount> => {
    const keeper = keeperOf(group)
    const sale =
      keeper?.kind === "extraMoney"
        ? keptSales.get(keeper.paymentId)
        : undefined
    if (keeper === null || sale === null) return []
    const [transactionId] = transactionsOf(keeper)
    const heldBy =
      sale !== undefined &&
      transactionId !== undefined &&
      transactionId !== null &&
      transactionsOf(sale).includes(transactionId)
        ? sale
        : null
    return group.map((entry) => ({
      entry,
      count: heldBy === null && entry === keeper ? 1 : 0,
      keptBy: (heldBy ?? keeper).closingId,
    }))
  })
}

const correctionKeyOf = (entry: DoubleTakeEntry): string =>
  correctionKey(entry.movementKey, entry.closingId)

const correctionsOf = (
  entries: ReadonlyArray<DoubleTakeEntry>
): ReadonlyMap<string, ReadonlyArray<DoubleTakeEntry>> =>
  Map.groupBy(
    entries.filter((entry) => entry.kind === "correction"),
    (entry) => entry.movementKey
  )

/** How many times an entry counts: once, less what its corrections count. */
const countOf = (
  entry: DoubleTakeEntry,
  corrections: ReadonlyMap<string, ReadonlyArray<DoubleTakeEntry>>
): number =>
  1 -
  sum(
    (corrections.get(correctionKeyOf(entry)) ?? []).map((correction) =>
      countOf(correction, corrections)
    )
  )

/**
 * The corrections that bring an entry to the count it should have. Its
 * corrections are a movement of their own: the first holds it, and one taken
 * twice is corrected like any other; a correction that no longer fits, of
 * extra money a new keeper does not cover, is itself corrected.
 */
const correctionsDueOf = (
  entry: DoubleTakeEntry,
  count: number,
  corrections: ReadonlyMap<string, ReadonlyArray<DoubleTakeEntry>>
): ReadonlyArray<CorrectionDue> => {
  const key = correctionKeyOf(entry)
  const booked = corrections.get(key) ?? []
  if (booked.length === 0) {
    return count === 0 ? [{ entryId: entry.id, correctionKey: key }] : []
  }
  if (booked.some(isUnsynced)) return []
  const [kept, ...rest] = booked.toSorted(byCutoffThenId)
  return [
    ...(kept === undefined
      ? []
      : correctionsDueOf(kept, 1 - count, corrections)),
    ...rest.flatMap((correction) =>
      correctionsDueOf(correction, 0, corrections)
    ),
  ]
}

/** Which entries took a movement twice (closing/0002). */
export const deriveDoubleTakes = (
  entries: ReadonlyArray<DoubleTakeEntry>
): ReadonlyArray<DoubleTake> => {
  const corrections = correctionsOf(entries)
  return [
    ...Map.groupBy(wantedCounts(entries), ({ entry }) => entry.movementKey),
  ].flatMap(([movementKey, group]): ReadonlyArray<DoubleTake> => {
    const [first] = group
    const surplus = group.filter(({ count }) => count === 0)
    if (first === undefined || surplus.length === 0) return []
    return [
      {
        movementKey,
        keptBy: first.keptBy,
        surplus: surplus.map(({ entry }) => ({
          entryId: entry.id,
          closingId: entry.closingId,
          corrected: countOf(entry, corrections) === 0,
        })),
      },
    ]
  })
}

/** The corrections that make every movement count exactly once (closing/0002). */
export const correctionsDue = (
  entries: ReadonlyArray<DoubleTakeEntry>
): ReadonlyArray<CorrectionDue> => {
  const corrections = correctionsOf(entries)
  return wantedCounts(entries).flatMap(({ entry, count }) =>
    correctionsDueOf(entry, count, corrections)
  )
}

/** A negative entry that takes a surplus entry's money and VAT back out (closing/0002). */
const correctionOf = (
  entry: DoubleTakeEntryRow,
  key: string,
  now: TimestampMs
): PlannedEntry | null => {
  const content = readClosingEntryContent(entry.contentJson)
  if (content === null) return null
  return {
    movementKey: key,
    kind: "correction",
    paymentId: entry.paymentId,
    refundId: entry.refundId,
    reconciliationClaimId: entry.reconciliationClaimId,
    correctsClosingId: entry.closingId,
    claimIds: [],
    content: {
      ...content,
      movedAt: now,
      late: false,
      amount: -content.amount,
      goods: -content.goods,
      tip: -content.tip,
      rounding: -content.rounding,
      overpayment: -content.overpayment,
      parts: content.parts.map((part) => ({
        ...part,
        amount: -part.amount,
        sats: part.sats === null ? null : -part.sats,
      })),
      vat: content.vat.map(negateVat),
      cashHanded: content.cashHanded === null ? null : -content.cashHanded,
    },
  }
}

/**
 * Whether every entry a closing wrote has synced here (closing/0005). An
 * opening has none. A closing whose content cannot be read, not synced yet
 * or written by a newer app, has an entry count nobody knows, so it is not
 * whole (closing/0009).
 */
export const isClosingWhole = (
  closing: Pick<ClosingListRow, "kind" | "contentJson" | "syncedEntryCount">
): boolean => {
  if (closing.kind === "opening") return true
  const content = readClosingContent(closing.contentJson)
  return content !== null && closing.syncedEntryCount >= content.entryCount
}

/** The closing with the highest number: its device is the closing device (closing/0001). */
export const latestClosing = <
  Row extends Pick<
    ClosingListRow,
    "id" | "kind" | "year" | "serial" | "cutoffAt"
  >,
>(
  closings: ReadonlyArray<Row>
): Row | null =>
  closings
    .filter((closing) => closing.kind === "closing")
    .reduce<Row | null>((latest, closing) => {
      if (latest === null) return closing
      const order =
        (closing.year ?? 0) - (latest.year ?? 0) ||
        (closing.serial ?? 0) - (latest.serial ?? 0) ||
        closing.cutoffAt - latest.cutoffAt ||
        (closing.id > latest.id ? 1 : -1)
      return order > 0 ? closing : latest
    }, null)

/**
 * The opening closings start from (closing/0003): of every device's
 * opening, the one with the earliest cutoff, then the smaller id. Openings
 * are only ever added, so it only moves earlier as they sync in.
 */
export const effectiveOpening = <
  Row extends Pick<ClosingListRow, "id" | "kind" | "cutoffAt">,
>(
  closings: ReadonlyArray<Row>
): Row | null =>
  closings
    .filter((closing) => closing.kind === "opening")
    .reduce<Row | null>(
      (earliest, opening) =>
        earliest === null ||
        opening.cutoffAt < earliest.cutoffAt ||
        (opening.cutoffAt === earliest.cutoffAt && opening.id < earliest.id)
          ? opening
          : earliest,
      null
    )

export const closingNumberOf = (
  closing: Pick<ClosingListRow, "year" | "serial">
): string | null =>
  closing.year === null || closing.serial === null
    ? null
    : formatClosingNumber({ year: closing.year, serial: closing.serial })

export interface ClosingDeviceState {
  readonly lastClosingId: string
  readonly year: number
  readonly lastSerial: number
}

/** What a press reads: the closings, the movements no entry holds, and the account's settings. */
export interface ClosingFacts {
  readonly now: Date
  readonly deviceId: DeviceId
  /** The start day the caller gives for the first press; `null` reads as `defaultStartDay`. */
  readonly startDay: string | null
  readonly closings: ReadonlyArray<ClosingListRow>
  /** Closings a hint or an entry names whose row is not here (closing/0009). */
  readonly orphans: ReadonlyArray<ClosingId>
  /** Closings this device verified: no double take among their entries (closing/0009). */
  readonly verified: ReadonlySet<string>
  readonly payments: ReadonlyArray<PaymentMovementRow>
  readonly refunds: ReadonlyArray<RefundMovementRow>
  readonly doubleTakeEntries: ReadonlyArray<DoubleTakeEntryRow>
  readonly documentHolds: ReadonlyMap<PaymentId, DocumentHold>
  readonly correctionWaits: ReadonlySet<RefundId>
  readonly correctsNothing: ReadonlySet<RefundId>
  readonly vatPayer: boolean
  readonly taxRates: TaxRates
  readonly deviceNames: ReadonlyMap<string, string>
  readonly tipOwner: EetTipOwner
  readonly bitcoinOwner: BitcoinOwner
  readonly deviceState: ClosingDeviceState | null
}

export interface ClosingOpening {
  readonly id: ClosingId
  readonly cutoffAt: TimestampMs
  readonly startDay: string
  /** The first press writes it; nothing closed yet. */
  readonly isNew: boolean
}

/** Exactly what a press would write now, and what it would refuse over (closing/0001). */
export interface ClosingPlan {
  readonly cutoffAt: TimestampMs
  /** The effective opening (`effectiveOpening`) or the first press's; `null` only for a malformed start day. */
  readonly opening: ClosingOpening | null
  readonly previous: ClosingListRow | null
  readonly closingDeviceId: DeviceId | null
  readonly needsTakeover: boolean
  readonly takenOverFrom: ClosingContent["takenOverFrom"]
  /**
   * The closing the press waits for (closing/0005): this device's last
   * closing, missing here or not whole, or the latest closing not whole.
   */
  readonly syncing: string | null
  readonly closingId: ClosingId
  readonly year: PositiveInteger
  readonly serial: PositiveInteger
  readonly number: string
  readonly periodFrom: TimestampMs
  readonly deviceName: string | null
  /** What the press takes: movements before its cutoff and corrections. */
  readonly entries: ReadonlyArray<PlannedEntry>
  readonly heldBack: ReadonlyArray<HeldBackMovement>
  /** Movements from the cutoff on, by another device's clock: the next press takes them. */
  readonly afterCutoff: ReadonlyArray<PlannedEntry>
  /** Every movement no entry holds from the opening on, held back or not, with its content. */
  readonly movements: ReadonlyArray<Movement>
  readonly doubleTakes: ReadonlyArray<DoubleTake>
  readonly ownerDeposits: ReadonlyArray<Omit<OwnerDeposit, "confirmed">>
  readonly tipOwner: EetTipOwner
  readonly bitcoinOwner: BitcoinOwner
  /** What the movements were read by; a live screen keeps the same reads loaded. */
  readonly reads: ClosingReads
  /**
   * The closings this device may mark verified (closing/0009): each whole,
   * and no suspect payment of its entries with a correction due or a
   * movement whose rows name a closing but no entry.
   */
  readonly verifiable: ReadonlyArray<ClosingId>
  readonly lateHints: ReadonlyArray<LateHint>
}

/**
 * A row whose movement an entry already holds but that names no closing
 * (closing/0009): a claim that came after its transaction was closed, or a
 * hint cleared. The press names the closing whose entry holds it, so the
 * row stops being read.
 */
export type LateHint =
  | {
      readonly table: "payment"
      readonly id: PaymentId
      readonly closingId: ClosingId
    }
  | {
      readonly table: "refund"
      readonly id: RefundId
      readonly closingId: ClosingId
    }
  | {
      readonly table: "reconciliationClaim"
      readonly id: ReconciliationClaimId
      readonly closingId: ClosingId
    }

/** The closing whose entry holds `key`, once every closing holding it synced (closing/0002). */
const holderOf = (
  entries: PaymentMovementRow["entries"],
  key: string
): PaymentMovementRow["entries"][number] | null => {
  const holding = entries.filter((entry) => entry.movementKey === key)
  return holding.some((entry) => entry.closingCutoffAt === null)
    ? null
    : (holding.toSorted(byCutoffThenId)[0] ?? null)
}

const lateHintsOf = (payment: PaymentMovementRow): ReadonlyArray<LateHint> => {
  const sale = holderOf(payment.entries, saleKey(payment.id))
  const saleTransactions =
    sale?.saleContentJson === null || sale === null
      ? []
      : (readClosingEntryContent(sale.saleContentJson)?.parts.map(
          (part) => part.transactionId
        ) ?? [])
  return [
    ...(payment.closingId === null && sale !== null
      ? [
          {
            table: "payment",
            id: payment.id,
            closingId: sale.closingId,
          } as const,
        ]
      : []),
    ...payment.refunds.flatMap((refund) => {
      const holder =
        refund.closingId === null
          ? holderOf(payment.entries, refundKey(refund.id))
          : null
      return holder === null
        ? []
        : [
            {
              table: "refund",
              id: refund.id,
              closingId: holder.closingId,
            } as const,
          ]
    }),
    ...payment.claims.flatMap((claim) => {
      const holder =
        claim.closingId !== null
          ? null
          : sale !== null &&
              saleTransactions.includes(claim.accountTransactionId)
            ? sale
            : holderOf(
                payment.entries,
                extraMoneyKey(payment.id, claim.accountTransactionId)
              )
      return holder === null
        ? []
        : [
            {
              table: "reconciliationClaim",
              id: claim.claimId,
              closingId: holder.closingId,
            } as const,
          ]
    }),
  ]
}

/**
 * What a preview or a press reads its movements by (closing/0009): from the
 * opening on what names no closing, what names a closing not whole here or
 * missing, and the payments of the closings not verified here.
 */
export const closingReadsOf = ({
  since,
  closings,
  orphans,
  verified,
}: {
  readonly since: TimestampMs
  readonly closings: ReadonlyArray<ClosingListRow>
  readonly orphans: ReadonlyArray<ClosingId>
  readonly verified: ReadonlySet<string>
}): ClosingReads => {
  const ofClosings = closings.filter((closing) => closing.kind === "closing")
  return {
    since,
    open: [
      ...ofClosings
        .filter((closing) => !isClosingWhole(closing))
        .map((closing) => closing.id),
      ...orphans,
    ],
    unverified: [
      ...ofClosings
        .filter((closing) => !verified.has(closing.id))
        .map((closing) => closing.id),
      ...orphans,
    ],
  }
}

const verifiableOf = ({
  facts,
  movements,
  due,
}: {
  readonly facts: ClosingFacts
  readonly movements: ReadonlyArray<Movement>
  readonly due: ReadonlyArray<CorrectionDue>
}): ReadonlyArray<ClosingId> => {
  // Each closing on its own: one whole here wrote every entry it ever will,
  // and an entry or closing that comes later belongs to a closing not
  // verified yet, whose check reads every entry of its suspect payments.
  const entriesById = new Map(
    facts.doubleTakeEntries.map((entry) => [entry.id, entry])
  )
  const unsettled = new Set<string>([
    ...due.flatMap(({ entryId }) => entriesById.get(entryId)?.paymentId ?? []),
    ...movements
      .filter((movement) => movement.flagged !== null)
      .map((movement) => movement.paymentId),
  ])
  const entriesOf = Map.groupBy(
    facts.doubleTakeEntries,
    (entry) => entry.closingId
  )
  return facts.closings
    .filter(
      (closing) =>
        closing.kind === "closing" &&
        isClosingWhole(closing) &&
        !facts.verified.has(closing.id) &&
        (entriesOf.get(closing.id) ?? []).every(
          (entry) => !unsettled.has(entry.paymentId)
        )
    )
    .map((closing) => closing.id)
}

const byCurrency = (
  amounts: ReadonlyArray<CurrencyAmount>
): ReadonlyMap<FiatCurrency, number> => {
  const totals = new Map<FiatCurrency, number>()
  for (const { currency, amount } of amounts) {
    totals.set(currency, (totals.get(currency) ?? 0) + amount)
  }
  return totals
}

const ownerDepositsOf = ({
  entries,
  previous,
  bitcoinOwner,
}: {
  readonly entries: ReadonlyArray<PlannedEntry>
  readonly previous: ClosingListRow | null
  readonly bitcoinOwner: BitcoinOwner
}): ReadonlyArray<Omit<OwnerDeposit, "confirmed">> => {
  const carried = byCurrency(
    (readClosingContent(previous?.contentJson ?? null)?.ownerDeposits ?? [])
      .filter((deposit) => !deposit.confirmed)
      .map((deposit) => ({
        currency: deposit.currency,
        amount: deposit.bitcoin + deposit.carried,
      }))
  )
  const bitcoin = byCurrency(
    bitcoinOwner === "owner"
      ? entries.flatMap(({ content }) =>
          content.parts
            .filter((part) => isBitcoinMethod(part.method))
            .map((part) => ({
              currency: content.currency,
              amount: part.amount,
            }))
        )
      : []
  )
  return [...new Set([...carried.keys(), ...bitcoin.keys()])]
    .map((currency) => ({
      currency,
      bitcoin: bitcoin.get(currency) ?? 0,
      carried: carried.get(currency) ?? 0,
    }))
    .filter((deposit) => deposit.bitcoin !== 0 || deposit.carried !== 0)
}

/**
 * The preview and the press in one: what a press made now on this device
 * would write (closing/0001). Pure, so the screen shows exactly what the
 * press freezes.
 */
export const planClosing = (facts: ClosingFacts): ClosingPlan => {
  const now = TimestampMs(facts.now.getTime())
  const openingRow = effectiveOpening(facts.closings)
  const startDay = facts.startDay ?? defaultStartDay(facts.now)
  const newCutoff = startDayCutoff(startDay)
  const opening: ClosingOpening | null =
    openingRow !== null
      ? {
          id: openingRow.id,
          cutoffAt: openingRow.cutoffAt,
          startDay: pragueDay(new Date(openingRow.cutoffAt)),
          isNew: false,
        }
      : newCutoff === null
        ? null
        : {
            id: createOpeningId({ deviceId: facts.deviceId, startDay }),
            cutoffAt: newCutoff,
            startDay,
            isNew: true,
          }
  const since = opening?.cutoffAt ?? now

  const previous = latestClosing(facts.closings)
  const closingDeviceId = previous?.deviceId ?? null
  const needsTakeover =
    closingDeviceId !== null && closingDeviceId !== facts.deviceId
  const byId = new Map<string, ClosingListRow>(
    facts.closings.map((closing) => [closing.id, closing])
  )
  const kept =
    facts.deviceState === null
      ? undefined
      : byId.get(facts.deviceState.lastClosingId)
  const syncing =
    facts.deviceState !== null && (kept === undefined || !isClosingWhole(kept))
      ? facts.deviceState.lastClosingId
      : previous !== null && !isClosingWhole(previous)
        ? previous.id
        : null

  const year = pragueYear(facts.now)
  const serial = nextSerial(
    Math.max(
      0,
      ...facts.closings.map((closing) =>
        closing.kind === "closing" && closing.year === year
          ? (closing.serial ?? 0)
          : 0
      )
    ),
    facts.deviceState?.year === year ? facts.deviceState.lastSerial : null
  )
  const periodFrom = previous?.cutoffAt ?? since
  const context: MovementContext = {
    periodFrom,
    vatPayer: facts.vatPayer,
    taxRates: facts.taxRates,
    deviceNames: facts.deviceNames,
    documentHolds: facts.documentHolds,
    correctionWaits: facts.correctionWaits,
    correctsNothing: facts.correctsNothing,
    unresolved: new Map(
      facts.payments.flatMap((payment) => {
        const unresolved = unresolvedOf(payment)
        return unresolved === null ? [] : [[payment.id, unresolved] as const]
      })
    ),
  }
  const movements = [
    ...facts.payments.flatMap((payment) => paymentMovements(payment, context)),
    ...facts.refunds.map((refund) => refundMovement(refund, context)),
  ]
    .filter((movement) => movement.content.movedAt >= since)
    .sort(
      (earlier, later) =>
        earlier.content.movedAt - later.content.movedAt ||
        (earlier.movementKey < later.movementKey ? -1 : 1)
    )
  const beforeCutoff = movements.filter(
    (movement) => movement.content.movedAt < now
  )

  const doubleTakes = deriveDoubleTakes(facts.doubleTakeEntries)
  const entriesById = new Map(
    facts.doubleTakeEntries.map((entry) => [entry.id, entry])
  )
  const dueNow = correctionsDue(facts.doubleTakeEntries)
  const corrections = dueNow.flatMap((due) => {
    const entry = entriesById.get(due.entryId)
    const correction =
      entry === undefined ? null : correctionOf(entry, due.correctionKey, now)
    return correction === null ? [] : [correction]
  })

  const entries: ReadonlyArray<PlannedEntry> = [
    ...beforeCutoff
      .filter((movement) => movement.heldBack === null)
      .map(({ heldBack: _, flagged: __, ...entry }) => entry),
    ...corrections,
  ]
  return {
    cutoffAt: now,
    opening,
    previous,
    closingDeviceId,
    needsTakeover,
    takenOverFrom:
      needsTakeover && closingDeviceId !== null
        ? {
            deviceId: closingDeviceId,
            deviceName: facts.deviceNames.get(closingDeviceId) ?? null,
          }
        : null,
    syncing,
    closingId: createClosingId({ deviceId: facts.deviceId, year, serial }),
    year,
    serial,
    number: formatClosingNumber({ year, serial }),
    periodFrom,
    deviceName: facts.deviceNames.get(facts.deviceId) ?? null,
    entries,
    heldBack: beforeCutoff.flatMap(({ heldBack, content, ...movement }) =>
      heldBack === null
        ? []
        : [
            {
              movementKey: movement.movementKey,
              kind: movement.kind,
              paymentId: movement.paymentId,
              refundId: movement.refundId,
              reason: heldBack,
              movedAt: content.movedAt,
              method: content.method,
              currency: content.currency,
              amount: content.amount,
            },
          ]
    ),
    afterCutoff: movements
      .filter((movement) => movement.content.movedAt >= now)
      .map(({ heldBack: _, flagged: __, ...entry }) => entry),
    movements,
    doubleTakes,
    ownerDeposits: ownerDepositsOf({
      entries,
      previous,
      bitcoinOwner: facts.bitcoinOwner,
    }),
    tipOwner: facts.tipOwner,
    bitcoinOwner: facts.bitcoinOwner,
    reads: closingReadsOf({
      since,
      closings: facts.closings,
      orphans: facts.orphans,
      verified: facts.verified,
    }),
    verifiable: verifiableOf({ facts, movements, due: dueNow }),
    lateHints: facts.payments.flatMap(lateHintsOf),
  }
}

type TotalledEntry = Pick<PlannedEntry, "kind" | "refundId" | "content">

const takesCashOut = (entry: Pick<PlannedEntry, "kind" | "refundId">) =>
  entry.kind === "refund" ||
  (entry.kind === "correction" && entry.refundId !== null)

/**
 * The drawer's movement per currency, through the statistics' `expectedCash`
 * (closing/0005): cash taken less cash handed back. A confirmed owner's
 * deposit is added by the caller.
 */
const cashOf = (
  entries: ReadonlyArray<TotalledEntry>,
  accountCurrency: Currency
): ReadonlyArray<ExpectedCash> => {
  const cashParts = entries.flatMap((entry) =>
    entry.content.parts
      .filter((part) => part.method === "cashRegister")
      .map((part) => ({ entry, part }))
  )
  return expectedCash({
    methodRows: cashParts
      .filter(({ entry }) => !takesCashOut(entry))
      .map(({ entry, part }) => ({
        method: "cashRegister",
        currency: entry.content.currency,
        count: 1,
        amount: part.amount,
        claimedAmount: part.amount,
        tips:
          entry.kind === "sale" && entry.content.parts.length === 1
            ? entry.content.tip
            : 0,
      })),
    refundRows: cashParts
      .filter(({ entry }) => takesCashOut(entry))
      .map(({ entry, part }) => ({
        currency: entry.content.currency,
        method: "cashRegister",
        isTip: 0,
        count: 1,
        amount: -part.amount,
      })),
    accountCurrency,
  })
}

/** The closing's own facts as the press freezes them (closing/0005). */
export const closingContentOf = (
  plan: ClosingPlan,
  { ownerDepositConfirmed }: { readonly ownerDepositConfirmed: boolean }
): ClosingContent => {
  const totals = byCurrency(
    plan.entries.map(({ content }) => ({
      currency: content.currency,
      amount: content.amount,
    }))
  )
  const deposits = plan.ownerDeposits.map((deposit) => ({
    ...deposit,
    confirmed: ownerDepositConfirmed,
  }))
  const cash = byCurrency([
    ...plan.entries.flatMap(({ content }) =>
      content.parts
        .filter((part) => part.method === "cashRegister")
        .map((part) => ({ currency: content.currency, amount: part.amount }))
    ),
    ...deposits
      .filter((deposit) => deposit.confirmed)
      .map(({ currency, bitcoin, carried }) => ({
        currency,
        amount: bitcoin + carried,
      })),
  ])
  return {
    number: plan.number,
    periodFrom: plan.periodFrom,
    previousNumber:
      plan.previous === null ? null : closingNumberOf(plan.previous),
    deviceName: plan.deviceName,
    takenOverFrom: plan.takenOverFrom,
    tipOwner: plan.tipOwner,
    bitcoinOwner: plan.bitcoinOwner,
    entryCount: plan.entries.length,
    totals: [...totals].map(([currency, amount]) => ({ currency, amount })),
    heldBack: [...plan.heldBack],
    cashMovement: [...cash].map(([currency, amount]) => ({ currency, amount })),
    ownerDeposits: deposits,
  }
}

export interface ClosingVatTotal extends ClosingVatRow {
  readonly suppliedOn: string
}

export interface ClosingCurrencyTotals {
  readonly currency: Currency
  readonly count: number
  readonly amount: number
  readonly goods: number
  readonly tip: number
  readonly rounding: number
  readonly overpayment: number
  readonly byKind: ReadonlyArray<{
    readonly kind: MovementKind
    readonly count: number
    readonly amount: number
  }>
  readonly byMethod: ReadonlyArray<{
    readonly method: ClosingMethod
    readonly amount: number
  }>
  /** VAT per day of supply and rate; a `null` rate is goods without VAT. */
  readonly vat: ReadonlyArray<ClosingVatTotal>
  readonly byDevice: ReadonlyArray<{
    readonly deviceId: string | null
    readonly deviceName: string | null
    readonly count: number
    readonly amount: number
  }>
  readonly cash: ExpectedCash | null
  /** Movements whose moment lies before the closing's period. */
  readonly lateCount: number
}

export interface ClosingTotals {
  readonly currencies: ReadonlyArray<ClosingCurrencyTotals>
  /** The first and last document number the entries name. */
  readonly documentNumbers: {
    readonly first: string
    readonly last: string
  } | null
}

const groupSums = <Key, Row>(
  rows: ReadonlyArray<Row>,
  keyOf: (row: Row) => Key,
  amountOf: (row: Row) => number
): ReadonlyArray<{
  readonly key: Key
  readonly first: Row
  readonly count: number
  readonly amount: number
}> =>
  [...Map.groupBy(rows, keyOf)].flatMap(([key, group]) => {
    const [first] = group
    return first === undefined
      ? []
      : [
          {
            key,
            first,
            count: group.length,
            amount: sum(group.map(amountOf)),
          },
        ]
  })

/**
 * A closing's totals computed from its entries (closing/0005): by kind,
 * method, VAT rate and day of supply, device, the cash and the documents.
 * The same for a planned closing and a frozen one.
 */
export const closingTotals = (
  entries: ReadonlyArray<TotalledEntry>,
  accountCurrency: Currency
): ClosingTotals => {
  const cash = cashOf(entries, accountCurrency)
  const currencies = orderCurrencies(
    entries.map(({ content }) => content.currency),
    accountCurrency
  ).flatMap((currency): ReadonlyArray<ClosingCurrencyTotals> => {
    const ofCurrency = entries.filter(
      ({ content }) => content.currency === currency
    )
    const contents = ofCurrency.map(({ content }) => content)
    const total = (field: "amount" | "goods" | "tip" | "rounding") =>
      sum(contents.map((content) => content[field]))
    return [
      {
        currency,
        count: ofCurrency.length,
        amount: total("amount"),
        goods: total("goods"),
        tip: total("tip"),
        rounding: total("rounding"),
        overpayment: sum(contents.map((content) => content.overpayment)),
        byKind: groupSums(
          ofCurrency,
          (entry) => entry.kind,
          (entry) => entry.content.amount
        ).map(({ key, count, amount }) => ({ kind: key, count, amount })),
        byMethod: groupSums(
          contents.flatMap((content) => content.parts),
          (part) => part.method,
          (part) => part.amount
        ).map(({ key, amount }) => ({ method: key, amount })),
        vat: [
          ...Map.groupBy(
            contents.flatMap((content) =>
              content.vat.map((row) => ({
                ...row,
                suppliedOn: content.suppliedOn,
              }))
            ),
            (row) => `${row.suppliedOn}|${row.ratePercentage}`
          ).values(),
        ].flatMap((rows) => {
          const [first] = rows
          return first === undefined
            ? []
            : [
                {
                  suppliedOn: first.suppliedOn,
                  ratePercentage: first.ratePercentage,
                  rateName: first.rateName,
                  base: sum(rows.map((row) => row.base)),
                  tax: sum(rows.map((row) => row.tax)),
                  total: sum(rows.map((row) => row.total)),
                },
              ]
        }),
        byDevice: groupSums(
          contents,
          (content) => content.deviceId,
          (content) => content.amount
        ).map(({ key, first, count, amount }) => ({
          deviceId: key,
          deviceName: first.deviceName,
          count,
          amount,
        })),
        cash: cash.find((row) => row.currency === currency) ?? null,
        lateCount: contents.filter((content) => content.late).length,
      },
    ]
  })
  const numbers = entries
    .flatMap(({ content }) => content.documents.map(({ number }) => number))
    .sort()
  const [first] = numbers
  const last = numbers.at(-1)
  return {
    currencies,
    documentNumbers:
      first === undefined || last === undefined ? null : { first, last },
  }
}

export type PaymentClosingState =
  | {
      readonly type: "closed"
      readonly closings: ReadonlyArray<{
        readonly closingId: ClosingId
        readonly number: string | null
        /**
         * A closing that took the sale another one holds (closing/0002): a
         * correction took it back out, or the next press books one.
         */
        readonly takenTwice: "corrected" | "uncorrected" | null
      }>
    }
  | {
      readonly type: "unclosed"
      /** `nextPress`: nothing holds it back, the next press takes it. */
      readonly reason: HeldBackReason | "nextPress"
    }
  /**
   * Money came without a sale and all of it went back: these closings hold
   * it as extra money beside its refunds (closing/0010).
   */
  | {
      readonly type: "returned"
      readonly closings: ReadonlyArray<{
        readonly closingId: ClosingId
        readonly number: string | null
      }>
    }
  /** Before the opening's cutoff, or not settled yet: no closing takes it. */
  | { readonly type: "beforeClosings" }
  /** No closing was made yet. */
  | { readonly type: "noClosings" }

/** Which closing holds a payment's sale, or why none does (closing/0004). */
export const derivePaymentClosingState = ({
  paymentId,
  entries,
  plan,
}: {
  readonly paymentId: PaymentId
  readonly entries: ReadonlyArray<{
    readonly closingId: ClosingId
    readonly movementKey: string
    readonly kind: MovementKind
    readonly closingYear: PositiveInteger | null
    readonly closingSerial: PositiveInteger | null
    readonly closingCutoffAt: number | null
  }>
  readonly plan: Pick<
    ClosingPlan,
    "opening" | "entries" | "heldBack" | "afterCutoff"
  >
}): PaymentClosingState => {
  const sales = entries.filter((entry) => entry.kind === "sale")
  if (sales.length > 0) {
    const [keeper] = sales.some((entry) => entry.closingCutoffAt === null)
      ? []
      : sales.toSorted(byCutoffThenId)
    const booked = new Set(
      entries
        .filter((entry) => entry.kind === "correction")
        .map((entry) => entry.movementKey)
    )
    return {
      type: "closed",
      closings: sales.map((entry) => ({
        closingId: entry.closingId,
        number: closingNumberOf({
          year: entry.closingYear,
          serial: entry.closingSerial,
        }),
        takenTwice:
          keeper === undefined || entry === keeper
            ? null
            : booked.has(correctionKey(entry.movementKey, entry.closingId))
              ? "corrected"
              : "uncorrected",
      })),
    }
  }
  // With no sale, its money is a sale held back, or extra money once all of
  // it went back (closing/0010).
  const isMoney = (movement: Pick<PlannedEntry, "kind" | "paymentId">) =>
    (movement.kind === "sale" || movement.kind === "extraMoney") &&
    movement.paymentId === paymentId
  const heldBack = plan.heldBack.find(
    (movement) => movement.kind === "sale" && movement.paymentId === paymentId
  )
  if (heldBack !== undefined) {
    return { type: "unclosed", reason: heldBack.reason }
  }
  if (plan.entries.some(isMoney) || plan.afterCutoff.some(isMoney)) {
    return { type: "unclosed", reason: "nextPress" }
  }
  const returned = entries.filter((entry) => entry.kind === "extraMoney")
  if (returned.length > 0) {
    return {
      type: "returned",
      closings: [
        ...new Map(
          returned.map((entry) => [
            entry.closingId,
            {
              closingId: entry.closingId,
              number: closingNumberOf({
                year: entry.closingYear,
                serial: entry.closingSerial,
              }),
            },
          ])
        ).values(),
      ],
    }
  }
  return plan.opening?.isNew !== false
    ? { type: "noClosings" }
    : { type: "beforeClosings" }
}
