import {
  createIdFromString,
  type SqliteBoolean,
  sqliteTrue,
} from "@evolu/common"
import { z } from "zod"

import { jsonCodec } from "../../zod-utils.ts"
import type { AccountTransactionId } from "../account-transaction/account-transaction-types.ts"
import type { AppSettingsRow } from "../app-settings/app-settings.ts"
import type { DeviceId } from "../device/device-types.ts"
import type {
  EetAttemptResult,
  EetUnsupportedReason,
} from "../eet/eet-types.ts"
import type { EstablishmentRow } from "../establishment/establishment.ts"
import type { LegalEntityRow } from "../legal-entity/legal-entity.ts"
import {
  documentsAreOn,
  type RegisteredIdentity,
} from "../legal-entity/legal-entity-utils.ts"
import {
  type MethodGroup,
  methodGroupOfKind,
} from "../method-policy/method-policy-types.ts"
import type { MethodPolicyChange } from "../method-policy/method-policy-utils.ts"
import type { PaymentRow } from "../payment/payment.ts"
import { calculatePaymentBaseAmount } from "../payment/payment-tip-utils.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import type { RefundId } from "../refund/refund-types.ts"
import { toPaymentCurrencyAmount } from "../shared/claimed-amount.ts"
import { codeLetter, type NumberingCodeIndex } from "../shared/numbering.ts"
import { formatPostalAddress } from "../shared/postal-address.ts"
import { type NonNegativeInteger, TimestampMs } from "../shared/schema.ts"
import type { TaxRateRow } from "../tax-rate/tax-rate.ts"
import {
  type DocumentWait,
  draftDocument,
} from "./tax-document-content-utils.ts"
import {
  asksNextTime,
  type DocumentDecision,
  documentDecision,
} from "./tax-document-decision-utils.ts"
import { holdingsOf } from "./tax-document-holding-utils.ts"
import {
  type FrozenLine,
  type ItemNaming,
  itemNaming,
  lineKeypadPaymentPaid,
  linesBillPaymentPaid,
  namedItemsFit,
  namedLines,
  type PaidLines,
  type PaymentLines,
  paidLinesAddUpTo,
  withGivenRates,
} from "./tax-document-line-utils.ts"
import type { PaymentDocumentFactsRow } from "./tax-document-queries.ts"
import type { DueDocumentKey } from "./tax-document-seen-due.ts"
import {
  derivePaymentSettlement,
  documentOwner,
  moneyOutsideDocuments,
  type PaymentSettlement,
  type SettlementClaim,
} from "./tax-document-settlement-utils.ts"
import {
  type CorrectiveDocumentContent,
  type DocumentBuyer,
  type NamedItem,
  type SaleDocumentContent,
  type SaleDocumentDraft,
  type TaxDocumentContent,
  TaxDocumentContentSchema,
  type TaxDocumentId,
  type TaxDocumentInput,
  type TaxDocumentInputId,
  TaxDocumentInputSchema,
} from "./tax-document-types.ts"

export const TaxDocumentContentJson = jsonCodec(TaxDocumentContentSchema)

export const readDocumentContent = (
  contentJson: string
): TaxDocumentContent | null => {
  const decoded = z.safeDecode(TaxDocumentContentJson, contentJson)
  return decoded.success ? decoded.data : null
}

export const isCorrectiveDocument = (
  content: TaxDocumentContent
): content is CorrectiveDocumentContent =>
  content.kind === "correctiveTaxDocument" || content.kind === "refundReceipt"

export const readSaleDocumentContent = (
  contentJson: string
): SaleDocumentContent | null => {
  const content = readDocumentContent(contentJson)
  return content === null || isCorrectiveDocument(content) ? null : content
}

export const TaxDocumentInputJson = jsonCodec(TaxDocumentInputSchema)

export const readDocumentInput = (
  inputJson: string | null
): TaxDocumentInput | null => {
  if (inputJson === null) return null
  const decoded = z.safeDecode(TaxDocumentInputJson, inputJson)
  return decoded.success ? decoded.data : null
}

export const createTaxDocumentInputId = (
  paymentId: PaymentId
): TaxDocumentInputId =>
  createIdFromString<"TaxDocumentInput">(`taxDocumentInput:${paymentId}`)

export const registeredBuyer = (
  identity: Pick<
    RegisteredIdentity,
    "legalName" | "addressLine" | "city" | "postalCode" | "vatNumber"
  >
): { readonly [Value in keyof DocumentBuyer]: string | null } => ({
  name: identity.legalName,
  address:
    identity.addressLine === null ||
    identity.city === null ||
    identity.postalCode === null
      ? null
      : formatPostalAddress({
          addressLine: identity.addressLine,
          city: identity.city,
          postalCode: identity.postalCode,
        }),
  vatNumber: identity.vatNumber,
})

export interface AccountDocumentFacts {
  readonly legalEntity: LegalEntityRow | undefined
  /** The document policy's changes (tax-document/0027). */
  readonly documentPolicies: ReadonlyArray<MethodPolicyChange>
  readonly establishment: EstablishmentRow | undefined
  readonly settings:
    | Partial<
        Pick<AppSettingsRow, "fiatCurrency" | "businessActivitiesEnabled">
      >
    | undefined
  readonly taxRates: ReadonlyArray<Pick<TaxRateRow, "id" | "name" | "rate">>
}

export interface PaymentDocumentFacts extends AccountDocumentFacts {
  readonly payment: Pick<
    PaymentRow,
    | "deviceId"
    | "billId"
    | "amount"
    | "tipAmount"
    | "currency"
    | "canceledAt"
    | "confirmedPaidAt"
  > &
    Pick<PaymentDocumentFactsRow, "createdAt">
  readonly claims: ReadonlyArray<SettlementClaim>
  readonly cashReceivedAmount: NonNegativeInteger | null
  readonly frozenLines: ReadonlyArray<FrozenLine>
  readonly otherDocumentsOfBill: ReadonlyArray<Pick<
    SaleDocumentContent,
    "lines" | "tipLines"
  > | null>
  readonly otherNamedItemsOfBill: ReadonlyArray<ReadonlyArray<NamedItem> | null>
  readonly input: TaxDocumentInput | null
  readonly unreadableInput: boolean
  /** EET holds a sale of it, not one of extra money (tax-document/0029). */
  readonly eetReported: boolean
}

export const settlementClaimsOf = (
  payment: Pick<PaymentRow, "amount" | "currency">,
  claims: PaymentDocumentFactsRow["claims"]
): ReadonlyArray<SettlementClaim> =>
  claims.map((claim) => ({
    accountTransactionId: claim.accountTransactionId,
    deviceId: claim.deviceId,
    claimedAt: claim.claimedAt,
    kind: claim.kind,
    money: toPaymentCurrencyAmount({
      accountTransactionId: claim.accountTransactionId,
      amount: claim.amount,
      currency: claim.currency,
      paymentAmount: payment.amount,
      paymentCurrency: payment.currency,
      paymentAmountSats: claim.paymentAmountSats,
    }),
  }))

export const toPaymentDocumentFacts = (
  payment: PaymentDocumentFactsRow,
  account: AccountDocumentFacts
): PaymentDocumentFacts => {
  const input = readDocumentInput(payment.inputJson)
  return {
    payment,
    claims: settlementClaimsOf(payment, payment.claims),
    cashReceivedAmount: payment.cashReceivedAmount,
    frozenLines: payment.frozenLines,
    otherDocumentsOfBill: payment.documentsOfBill
      .filter((document) => document.paymentId !== payment.id)
      .map((document) => readSaleDocumentContent(document.contentJson)),
    otherNamedItemsOfBill: payment.inputsOfBill
      .filter((other) => other.paymentId !== payment.id)
      .map((other) => {
        const given = readDocumentInput(other.contentJson)
        return given === null ? null : (given.namedItems ?? [])
      }),
    input,
    unreadableInput: payment.inputJson !== null && input === null,
    eetReported: payment.eetReported === sqliteTrue,
    ...account,
  }
}

/**
 * A payment whose group's policy leaves its document to staff and that has
 * no answer yet, or that gets none (tax-document/0027). `asksNextTime`: the
 * group's policy is unset, so the answer is followed by "and next time?".
 */
export type DocumentDecisionState =
  | {
      readonly type: "undecided"
      readonly group: MethodGroup
      readonly asksNextTime: boolean
    }
  | { readonly type: "declined"; readonly group: MethodGroup }

export type PaymentDocumentState =
  | { readonly type: "none" }
  | DocumentDecisionState
  | { readonly type: "broughtLess"; readonly naming: ItemNaming | null }
  | { readonly type: "broughtNoGoods" }
  | { readonly type: "waits"; readonly wait: DocumentWait }
  | {
      readonly type: "due"
      readonly owner: DeviceId | null
      readonly ownerCouldIssueAt: TimestampMs
      readonly draft: SaleDocumentDraft
    }

type PaidPayment = Exclude<PaymentSettlement, { readonly type: "notPaid" }>

/** What decides whether a payment gets a document, before its lines. */
type DocumentDecisionFacts = Pick<
  PaymentDocumentFacts,
  | "legalEntity"
  | "documentPolicies"
  | "settings"
  | "claims"
  | "input"
  | "eetReported"
> & {
  readonly payment: Pick<
    PaymentDocumentFacts["payment"],
    | "deviceId"
    | "amount"
    | "tipAmount"
    | "currency"
    | "canceledAt"
    | "confirmedPaidAt"
  >
}

const paymentPaidSinceDocumentsAreOn = ({
  payment,
  legalEntity,
  settings,
  claims,
}: DocumentDecisionFacts): {
  readonly settlement: PaidPayment
  readonly identity: LegalEntityRow
} | null => {
  if (
    legalEntity === undefined ||
    legalEntity.documentsIssuedFrom === null ||
    !documentsAreOn(legalEntity, settings) ||
    payment.currency !== "CZK"
  ) {
    return null
  }
  const settlement = derivePaymentSettlement(payment, claims)
  return settlement.type === "notPaid" ||
    settlement.firstPaidAt < legalEntity.documentsIssuedFrom
    ? null
    : { settlement, identity: legalEntity }
}

const goodsPaid = (
  payment: PaymentDocumentFacts["payment"],
  settlement: PaidPayment
): number =>
  settlement.type === "settled"
    ? calculatePaymentBaseAmount(payment)
    : settlement.brought - payment.tipAmount

const linesOfPayment = (facts: PaymentDocumentFacts): PaymentLines | null => {
  const { payment, frozenLines } = facts
  if (payment.billId === null) {
    const keypadSale =
      frozenLines.length > 0
        ? linesBillPaymentPaid(frozenLines, [])
        : lineKeypadPaymentPaid(calculatePaymentBaseAmount(payment))
    return { whole: keypadSale, left: keypadSale }
  }
  const documents = facts.otherDocumentsOfBill.filter(
    (document) => document !== null
  )
  const named = facts.otherNamedItemsOfBill.filter((items) => items !== null)
  if (
    documents.length < facts.otherDocumentsOfBill.length ||
    named.length < facts.otherNamedItemsOfBill.length
  ) {
    return null
  }
  const whole = linesBillPaymentPaid(frozenLines, [])
  return {
    whole,
    left: linesBillPaymentPaid(frozenLines, [
      ...documents,
      ...named.map((items) => {
        const paid = namedLines(whole.goods, items)
        return { lines: paid.goods, tipLines: paid.tips }
      }),
    ]),
  }
}

const linesPaymentPaid = (
  settlement: PaidPayment,
  lines: PaymentLines | null,
  naming: ItemNaming | null,
  named: ReadonlyArray<NamedItem> | undefined
): PaidLines | null => {
  if (lines === null) return null
  if (named === undefined) {
    return settlement.type === "settled" ? lines.left : null
  }
  return naming !== null && namedItemsFit(naming, named)
    ? namedLines(lines.whole.goods, named)
    : null
}

export interface PaymentDocumentDecision {
  readonly decision: DocumentDecision
  /** The group of the claim that settled it. */
  readonly group: MethodGroup
  /** The group has no document policy yet, so "next time?" follows an answer. */
  readonly asksNextTime: boolean
  /** The device whose document it is, unless an answer moves it. */
  readonly owner: DeviceId | null
  /** When it counts as paid: settled, or first paid when it brought less. */
  readonly paidAt: TimestampMs
}

const decideDocument = (
  {
    settlement,
  }: NonNullable<ReturnType<typeof paymentPaidSinceDocumentsAreOn>>,
  { payment, documentPolicies, input, eetReported }: DocumentDecisionFacts
): PaymentDocumentDecision => {
  const paidAt =
    settlement.type === "settled"
      ? settlement.settledAt
      : settlement.firstPaidAt
  const group = methodGroupOfKind[settlement.claim.kind]
  return {
    // A sale EET holds was reported on a decision to issue, which neither a
    // later claim (another group, a later settlement) nor an answer undoes
    // (tax-document/0029).
    decision: eetReported
      ? "issue"
      : documentDecision({
          changes: documentPolicies,
          group,
          settledAt: paidAt,
          issue: input?.issue,
        }),
    group,
    asksNextTime: asksNextTime(documentPolicies, group),
    owner: documentOwner(payment, settlement, input),
    paidAt,
  }
}

/**
 * Whether a payment gets a document (tax-document/0027), as
 * `derivePaymentDocumentState` decides it, without its lines: what EET
 * waits for (eet/0019). `null` while it does not count as paid since
 * documents are on, so it gets none. Once EET holds a sale of it
 * (`eetReported`) the decision is `issue` for good, whatever its policy,
 * its settling claim or staff's answer says (tax-document/0029): an answer
 * may no longer decline it.
 */
export const paymentDocumentDecision = (
  facts: DocumentDecisionFacts
): PaymentDocumentDecision | null => {
  const paid = paymentPaidSinceDocumentsAreOn(facts)
  return paid === null ? null : decideDocument(paid, facts)
}

export const derivePaymentDocumentState = (
  facts: PaymentDocumentFacts
): PaymentDocumentState => {
  const { payment, input } = facts
  const paid = paymentPaidSinceDocumentsAreOn(facts)
  if (paid === null) return { type: "none" }
  const { settlement, identity } = paid
  const decided = decideDocument(paid, facts)
  const { group, paidAt } = decided
  if (decided.decision === "undecided") {
    return { type: "undecided", group, asksNextTime: decided.asksNextTime }
  }
  if (decided.decision === "declined") return { type: "declined", group }

  const goods = goodsPaid(payment, settlement)
  if (settlement.type === "broughtLess" && goods <= 0) {
    return { type: "broughtNoGoods" }
  }
  const lines = linesOfPayment(facts)
  const naming = itemNaming(goods, lines)
  const paidLines = linesPaymentPaid(
    settlement,
    lines,
    naming,
    input?.namedItems
  )
  if (paidLines === null || !paidLinesAddUpTo(paidLines, goods)) {
    return settlement.type === "settled"
      ? { type: "waits", wait: { reason: "items", naming } }
      : { type: "broughtLess", naming }
  }

  const covered = settlement
  const draft = draftDocument({
    payment,
    covered,
    cashReceivedAmount: facts.cashReceivedAmount,
    lines: withGivenRates(paidLines, input?.lineRates ?? []),
    identity,
    establishment: facts.establishment,
    taxRates: facts.taxRates,
    buyer: input?.buyer,
  })
  return draft.ok
    ? {
        type: "due",
        owner: documentOwner(payment, covered, input),
        ownerCouldIssueAt: TimestampMs(
          Math.max(paidAt, input?.givenAt ?? paidAt)
        ),
        draft: draft.value,
      }
    : { type: "waits", wait: draft.error }
}

/**
 * Whether the payment's document number is reserved (tax-document/0031):
 * it is decided to get a document and counts as paid, with goods, whether
 * its content is complete (`due`) or still waits for a buyer, a rate or its
 * items.
 */
export const reservesDocumentNumber = (state: PaymentDocumentState): boolean =>
  state.type === "due" || state.type === "waits" || state.type === "broughtLess"

export const itemsToName = (
  state: PaymentDocumentState | UnissuedDocumentView
): ItemNaming | null => {
  if (state.type === "broughtLess") return state.naming
  return state.type === "waits" && state.wait.reason === "items"
    ? state.wait.naming
    : null
}

/**
 * Whether the app still issues a payment's document that is not issued: it
 * is due, or waits for what staff can give it in the app (tax-document/0020).
 * Items the app cannot name leave it to be issued outside the app.
 */
export const issuesDocumentInApp = (state: PaymentDocumentState): boolean =>
  state.type === "due" ||
  (state.type === "waits" && state.wait.reason !== "items") ||
  itemsToName(state) !== null

const ownerWaitMs = 10 * 60 * 1000
const seenWaitMs = 60 * 1000

export const issueHereFrom = (
  ownerCouldIssueAt: TimestampMs,
  seenDueAt: TimestampMs | undefined
): TimestampMs | null =>
  seenDueAt === undefined
    ? null
    : TimestampMs(
        Math.max(ownerCouldIssueAt + ownerWaitMs, seenDueAt + seenWaitMs)
      )

export const offersIssueHere = (from: TimestampMs | null, now: Date): boolean =>
  from !== null && now.getTime() >= from

/**
 * What a sale or a reversal says of the document it reports: its POK once
 * EET confirmed it, and whether EET is out for it (eet/0023).
 */
export interface EetReportOfDocument {
  readonly pok: string | null
  readonly unsupportedReason: EetUnsupportedReason | null
  readonly lastAttemptResult: EetAttemptResult | null
  readonly hadUnansweredAttempt: SqliteBoolean | null
}

export interface EetSaleOfPayment extends EetReportOfDocument {
  readonly paymentId: PaymentId
  readonly accountTransactionId: AccountTransactionId | null
  readonly extraFrom: number | null
  /** The pořadové číslo it was sent under (eet/0022), never changed. */
  readonly sequenceNumber: string
}

export interface EetReversalOfPayment extends EetReportOfDocument {
  readonly refundId: RefundId
}

/** How long a document waits for its POK before it prints without (eet/0023). */
export const EET_PRINT_WAIT_MS = 10_000

/**
 * The EET row of an issued document (eet/0023): none for a document EET
 * does not report, its POK once confirmed, and otherwise "waiting for
 * confirmation". It prints while EET is out — an attempt failed or went
 * unanswered (`waiting`), or `printableAt` passed — and not while it is
 * `sending`.
 */
export type DocumentEet =
  | { readonly type: "none" }
  | { readonly type: "confirmed"; readonly pok: string }
  | { readonly type: "sending"; readonly printableAt: TimestampMs }
  | { readonly type: "waiting" }

const noEet: DocumentEet = { type: "none" }

/**
 * A document's EET row from what reports it, apart from the clock
 * (`documentEetAt` reads that): `report` is the sale or the reversal that
 * reports it, and `reported` whether EET is to report it while none does
 * yet.
 */
export const documentEet = ({
  issuedAt,
  report,
  reported,
}: {
  readonly issuedAt: TimestampMs
  readonly report: EetReportOfDocument | undefined
  readonly reported: boolean
}): DocumentEet => {
  if (report === undefined) {
    return reported
      ? {
          type: "sending",
          printableAt: TimestampMs(issuedAt + EET_PRINT_WAIT_MS),
        }
      : noEet
  }
  if (report.unsupportedReason !== null) return noEet
  if (report.pok !== null) return { type: "confirmed", pok: report.pok }
  return report.lastAttemptResult !== null ||
    report.hadUnansweredAttempt === sqliteTrue
    ? { type: "waiting" }
    : {
        type: "sending",
        printableAt: TimestampMs(issuedAt + EET_PRINT_WAIT_MS),
      }
}

/**
 * A document's EET row on the device that first saw it at `seenAt`: its 10 s
 * count from the earlier of its `createdAt` and that moment, so a hybrid
 * clock another device pushed ahead never holds a press here longer than
 * 10 s (eet/0023).
 */
export const documentEetSeenAt = (
  eet: DocumentEet,
  seenAt: number
): DocumentEet =>
  eet.type === "sending"
    ? {
        type: "sending",
        printableAt: TimestampMs(
          Math.min(eet.printableAt, seenAt + EET_PRINT_WAIT_MS)
        ),
      }
    : eet

/** A document's EET row at `now`: `sending` turns `waiting` at its deadline. */
export const documentEetAt = (eet: DocumentEet, now: Date): DocumentEet =>
  eet.type === "sending" && now.getTime() >= eet.printableAt
    ? { type: "waiting" }
    : eet

const issuedAtOf = (document: Pick<TaxDocumentOfPayment, "createdAt">) =>
  TimestampMs(Date.parse(document.createdAt))

/**
 * A sale document's EET row: the sale with no `extraFrom` that reports its
 * settlement. While the payment has no such sale, `eetDue` says whether EET
 * is to report it (`eetReportsPayment`); a sale of another settlement means
 * EET reports none under this document.
 */
export const saleDocumentEet = (
  document: Pick<TaxDocumentOfPayment, "createdAt">,
  content: Pick<SaleDocumentContent, "settlement" | "number">,
  salesOfPayment: ReadonlyArray<EetSaleOfPayment>,
  eetDue: boolean
): DocumentEet => {
  const sales = salesOfPayment.filter((sale) => sale.extraFrom === null)
  const sale = saleOfDocument(content, sales)
  // The sale went out under another number, so its POK is not this
  // document's (tax-document/0032).
  if (sale !== undefined && saleNumberOf(sale, content) !== null) return noEet
  return documentEet({
    issuedAt: issuedAtOf(document),
    report: sale,
    reported: sales.length === 0 && eetDue,
  })
}

const saleOfDocument = (
  content: Pick<SaleDocumentContent, "settlement">,
  salesOfPayment: ReadonlyArray<EetSaleOfPayment>
): EetSaleOfPayment | undefined =>
  salesOfPayment.find(
    (sale) =>
      sale.extraFrom === null &&
      sale.accountTransactionId === content.settlement.accountTransactionId
  )

/**
 * The number EET has the document's sale under when it is not the
 * document's own (tax-document/0032): a device that did not yet see the
 * reservation the sale was sent under issued the document under another.
 * `null` when they agree, and for a sale sent before documents numbered EET,
 * under its payment's id (eet/0022).
 */
const saleNumberOf = (
  sale: EetSaleOfPayment,
  content: Pick<SaleDocumentContent, "number">
): string | null =>
  sale.sequenceNumber === content.number ||
  sale.sequenceNumber === sale.paymentId
    ? null
    : sale.sequenceNumber

/**
 * A corrective document's EET row: its refund's reversal, which is due
 * while its payment has a sale EET is sent (`eetRefundsToReverseQuery`). A
 * cancellation has no refund and no reversal.
 */
export const correctionEet = (
  document: Pick<TaxDocumentOfPayment, "createdAt" | "refundId">,
  salesOfPayment: ReadonlyArray<EetSaleOfPayment>,
  reversalsOfPayment: ReadonlyArray<EetReversalOfPayment>
): DocumentEet =>
  document.refundId === null
    ? noEet
    : documentEet({
        issuedAt: issuedAtOf(document),
        report: reversalsOfPayment.find(
          (reversal) => reversal.refundId === document.refundId
        ),
        reported: salesOfPayment.some(
          (sale) => sale.extraFrom === null && sale.unsupportedReason === null
        ),
      })

export interface IssuedDocument<
  Content extends TaxDocumentContent = TaxDocumentContent,
> {
  readonly id: TaxDocumentId
  readonly deviceId: DeviceId
  readonly content: Content
  readonly eet: DocumentEet
}

/**
 * One issued document as its own screen shows it (navigation/0020): its
 * content read back and its EET row (`saleDocumentEet`, `correctionEet`),
 * or `null` for a content this version cannot read.
 */
export const issuedDocumentOf = ({
  document,
  salesOfPayment,
  reversalsOfPayment,
  eetDue,
}: {
  readonly document: Pick<
    TaxDocumentOfPayment,
    "id" | "deviceId" | "contentJson" | "refundId" | "createdAt"
  >
  readonly salesOfPayment: ReadonlyArray<EetSaleOfPayment>
  readonly reversalsOfPayment: ReadonlyArray<EetReversalOfPayment>
  readonly eetDue: boolean
}): IssuedDocument | null => {
  const content = readDocumentContent(document.contentJson)
  if (content === null) return null
  return {
    id: document.id,
    deviceId: document.deviceId,
    content,
    eet: isCorrectiveDocument(content)
      ? correctionEet(document, salesOfPayment, reversalsOfPayment)
      : saleDocumentEet(document, content, salesOfPayment, eetDue),
  }
}

/**
 * What a document comes to, as its "Celkem" row prints it: a sale's goods,
 * a corrective document's negative difference.
 */
export const documentTotal = (content: TaxDocumentContent): number =>
  isCorrectiveDocument(content) ? content.total : content.goodsTotal

export interface DocumentOfPayment extends IssuedDocument<SaleDocumentContent> {
  readonly corrections: ReadonlyArray<IssuedDocument<CorrectiveDocumentContent>>
  readonly isCancellable: boolean
  readonly replacedByNumber: string | null
  /** Neither replaced nor cancelled: the document in force. */
  readonly isStanding: boolean
}

export interface TaxDocumentOfPayment {
  readonly id: TaxDocumentId
  readonly deviceId: DeviceId
  readonly contentJson: string
  /** When it was issued, the moment its EET wait counts from (eet/0023). */
  readonly createdAt: string
  readonly refundId: RefundId | null
  readonly originalDocumentId: TaxDocumentId | null
  readonly replacedDocumentId: TaxDocumentId | null
}

export type UnissuedDocumentView =
  | { readonly type: "none" }
  | DocumentDecisionState
  | { readonly type: "broughtLess"; readonly naming: ItemNaming | null }
  | { readonly type: "broughtNoGoods" }
  | { readonly type: "waits"; readonly wait: DocumentWait }
  | {
      readonly type: "notIssuedYet"
      readonly owner: DeviceId | null
      readonly issueHereFrom: TimestampMs | null
    }

export type ReceiptReplacement =
  | { readonly type: "none" }
  | { readonly type: "offered"; readonly receiptId: TaxDocumentId }
  | { readonly type: "issueOutsideApp" }
  | { readonly type: "correctOutsideApp" }

export type PaymentDocumentsView =
  | UnissuedDocumentView
  | {
      readonly type: "issued"
      readonly documents: ReadonlyArray<DocumentOfPayment>
      readonly standingDocuments: number
      readonly unreadableDocuments: number
      readonly moneyWithoutDocument: number
      readonly surplusCorrections: ReadonlyArray<string>
      /** Standing documents whose sale EET has under another number. */
      readonly eetNumberMismatches: ReadonlyArray<EetNumberMismatch>
      readonly owed: UnissuedDocumentView
      readonly receiptReplacement: ReceiptReplacement
    }

export interface EetNumberMismatch {
  readonly number: string
  readonly saleNumber: string
}

export const owedDocument = (
  view: PaymentDocumentsView
): UnissuedDocumentView => (view.type === "issued" ? view.owed : view)

export const cancelledDocumentIds = (
  documents: ReadonlyArray<
    Pick<TaxDocumentOfPayment, "refundId" | "originalDocumentId">
  >
): ReadonlySet<TaxDocumentId> =>
  new Set(
    documents.flatMap((document) =>
      document.originalDocumentId !== null && document.refundId === null
        ? [document.originalDocumentId]
        : []
    )
  )

const replacedDocumentIds = (
  documents: ReadonlyArray<Pick<TaxDocumentOfPayment, "replacedDocumentId">>
): ReadonlySet<TaxDocumentId> =>
  new Set(
    documents.flatMap((document) =>
      document.replacedDocumentId === null ? [] : [document.replacedDocumentId]
    )
  )

export const standingDocumentRows = <
  Row extends Pick<
    TaxDocumentOfPayment,
    "id" | "refundId" | "originalDocumentId" | "replacedDocumentId"
  >,
>(
  documents: ReadonlyArray<Row>
): ReadonlyArray<Row> => {
  const cancelled = cancelledDocumentIds(documents)
  const replaced = replacedDocumentIds(documents)
  return documents.filter(
    (document) =>
      document.originalDocumentId === null &&
      !cancelled.has(document.id) &&
      !replaced.has(document.id)
  )
}

export interface CorrectionOfDocument
  extends Pick<TaxDocumentOfPayment, "id" | "refundId"> {
  readonly content: CorrectiveDocumentContent
}

export const readCorrectionsOf = (
  originalId: TaxDocumentId,
  documents: ReadonlyArray<TaxDocumentOfPayment>
): ReadonlyArray<CorrectionOfDocument> | null => {
  const rows = documents.filter(
    (document) => document.originalDocumentId === originalId
  )
  const corrections = rows.flatMap((row) => {
    const content = readDocumentContent(row.contentJson)
    return content !== null && isCorrectiveDocument(content)
      ? [{ id: row.id, refundId: row.refundId, content }]
      : []
  })
  return corrections.length === rows.length ? corrections : null
}

/**
 * The standing documents staff may cancel (tax-document/0018): each one no
 * refund corrected, of a payment with two. Of documents issued under one
 * number (tax-document/0032) the first stays: the later ones are the copies.
 */
export const cancellableDocumentIds = (
  documents: ReadonlyArray<TaxDocumentOfPayment>
): ReadonlySet<TaxDocumentId> => {
  const standing = standingDocumentRows(documents)
  if (standing.length < 2) return new Set()
  const corrected = new Set(
    documents.map((document) => document.originalDocumentId)
  )
  const candidates = standing.flatMap((document) => {
    const content = readSaleDocumentContent(document.contentJson)
    return content === null || corrected.has(document.id)
      ? []
      : [{ document, number: content.number }]
  })
  const firstOfNumber = new Set(
    [...Map.groupBy(candidates, ({ number }) => number).values()].flatMap(
      (sameNumber) => {
        const [first, ...later] = sameNumber
          .map(({ document }) => document)
          .sort(
            (earlier, next) =>
              byCodeUnits(earlier.createdAt, next.createdAt) ||
              byCodeUnits(earlier.id, next.id)
          )
        return first === undefined || later.length === 0 ? [] : [first.id]
      }
    )
  )
  return new Set(
    candidates
      .map(({ document }) => document.id)
      .filter((id) => !firstOfNumber.has(id))
  )
}

interface StandingReceiptWithoutBuyer {
  readonly id: TaxDocumentId
  readonly content: SaleDocumentContent
  readonly isReplaceable: boolean
}

export const soleStandingReceiptWithoutBuyer = (
  documents: ReadonlyArray<TaxDocumentOfPayment>
): StandingReceiptWithoutBuyer | null => {
  const [receipt, ...otherStanding] = standingDocumentRows(documents)
  if (receipt === undefined || otherStanding.length > 0) return null
  const content = readSaleDocumentContent(receipt.contentJson)
  if (content?.kind !== "receiptWithoutBuyer") return null
  const isCorrected = documents.some(
    (document) => document.originalDocumentId === receipt.id
  )
  return { id: receipt.id, content, isReplaceable: !isCorrected }
}

export const draftTaxDocumentReplacing = (
  receipt: Pick<SaleDocumentContent, "number" | "goodsTotal">,
  facts: PaymentDocumentFacts,
  buyer: DocumentBuyer
): {
  readonly input: TaxDocumentInput
  readonly draft: SaleDocumentDraft
} | null => {
  if (facts.input === null) return null
  const input = { ...facts.input, buyer }
  const state = derivePaymentDocumentState({ ...facts, input })
  return state.type === "due" &&
    state.draft.kind === "fullTaxDocument" &&
    state.draft.goodsTotal === receipt.goodsTotal
    ? { input, draft: { ...state.draft, replacedNumber: receipt.number } }
    : null
}

const anyBuyer: DocumentBuyer = { name: "-", address: "-", vatNumber: null }

const deriveReceiptReplacement = (
  documents: ReadonlyArray<TaxDocumentOfPayment>,
  facts: PaymentDocumentFacts
): ReceiptReplacement => {
  const replaced = replacedDocumentIds(documents)
  const refundCorrectedAReplacedReceipt = documents.some(
    (document) =>
      document.refundId !== null &&
      document.originalDocumentId !== null &&
      replaced.has(document.originalDocumentId)
  )
  if (refundCorrectedAReplacedReceipt) return { type: "correctOutsideApp" }

  const receipt = soleStandingReceiptWithoutBuyer(documents)
  if (receipt === null) return { type: "none" }
  const saveAnswersToUpdateTheApp = facts.unreadableInput
  const canBeDrafted =
    draftTaxDocumentReplacing(receipt.content, facts, anyBuyer) !== null
  return receipt.isReplaceable && (canBeDrafted || saveAnswersToUpdateTheApp)
    ? { type: "offered", receiptId: receipt.id }
    : { type: "issueOutsideApp" }
}

export const byCodeUnits = (earlier: string, later: string): number =>
  earlier < later ? -1 : earlier > later ? 1 : 0

const inOrderOfIssue = (
  earlier: Pick<IssuedDocument, "id" | "content">,
  later: Pick<IssuedDocument, "id" | "content">
): number =>
  byCodeUnits(earlier.content.issuedOn, later.content.issuedOn) ||
  byCodeUnits(earlier.content.issuedAtTime, later.content.issuedAtTime) ||
  byCodeUnits(earlier.content.number, later.content.number) ||
  byCodeUnits(earlier.id, later.id)

export const surplusCorrectionIds = (
  documents: ReadonlyArray<TaxDocumentOfPayment>
): ReadonlySet<TaxDocumentId> => {
  const surplus = new Set<TaxDocumentId>()
  for (const document of documents) {
    if (document.originalDocumentId !== null) continue
    const original = readSaleDocumentContent(document.contentJson)
    const corrections = readCorrectionsOf(document.id, documents)
    if (original === null || corrections === null) continue
    const accepted: CorrectiveDocumentContent[] = []
    const correctedRefunds = new Set<RefundId>()
    let isCancelled = false
    for (const correction of [...corrections].sort(inOrderOfIssue)) {
      const correctsAgain =
        correction.refundId === null
          ? isCancelled
          : correctedRefunds.has(correction.refundId)
      if (
        correctsAgain ||
        holdingsOf(original, [...accepted, correction.content]).some(
          (holding) => holding.total < 0
        )
      ) {
        surplus.add(correction.id)
        continue
      }
      accepted.push(correction.content)
      if (correction.refundId === null) isCancelled = true
      else correctedRefunds.add(correction.refundId)
    }
  }
  return surplus
}

const readOriginal = (
  document: TaxDocumentOfPayment,
  salesOfPayment: ReadonlyArray<EetSaleOfPayment>,
  eetDue: boolean
): IssuedDocument<SaleDocumentContent> | null => {
  const content = readSaleDocumentContent(document.contentJson)
  return content === null
    ? null
    : {
        id: document.id,
        deviceId: document.deviceId,
        content,
        eet: saleDocumentEet(document, content, salesOfPayment, eetDue),
      }
}

export const readCorrection = (
  document: TaxDocumentOfPayment,
  salesOfPayment: ReadonlyArray<EetSaleOfPayment>,
  reversalsOfPayment: ReadonlyArray<EetReversalOfPayment>
): IssuedDocument<CorrectiveDocumentContent> | null => {
  const content = readDocumentContent(document.contentJson)
  return content === null || !isCorrectiveDocument(content)
    ? null
    : {
        id: document.id,
        deviceId: document.deviceId,
        content,
        eet: correctionEet(document, salesOfPayment, reversalsOfPayment),
      }
}

export const derivePaymentDocumentsView = ({
  documents,
  facts,
  salesOfPayment,
  reversalsOfPayment,
  eetDue,
  seenDueAt,
}: {
  readonly documents: ReadonlyArray<TaxDocumentOfPayment>
  readonly facts: PaymentDocumentFacts
  readonly salesOfPayment: ReadonlyArray<EetSaleOfPayment>
  readonly reversalsOfPayment: ReadonlyArray<EetReversalOfPayment>
  /** Whether EET is to report the payment (`eetReportsPayment`). */
  readonly eetDue: boolean
  readonly seenDueAt: TimestampMs | undefined
}): PaymentDocumentsView => {
  const owed = (): UnissuedDocumentView => {
    const state = derivePaymentDocumentState(facts)
    return state.type === "due"
      ? {
          type: "notIssuedYet",
          owner: state.owner,
          issueHereFrom: issueHereFrom(state.ownerCouldIssueAt, seenDueAt),
        }
      : state
  }
  if (documents.length === 0) return owed()

  const originals = documents.filter(
    (document) => document.originalDocumentId === null
  )
  const correctionRows = documents.filter(
    (document) => document.originalDocumentId !== null
  )
  const corrections = correctionRows.flatMap((document) => {
    const correction = readCorrection(
      document,
      salesOfPayment,
      reversalsOfPayment
    )
    return correction === null
      ? []
      : [{ originalDocumentId: document.originalDocumentId, correction }]
  })
  const cancellableIds = cancellableDocumentIds(documents)
  const standingIds = new Set(
    standingDocumentRows(documents).map((document) => document.id)
  )
  const numberOfReplacement = (receiptId: TaxDocumentId): string | null => {
    const replacements = originals.filter(
      (document) => document.replacedDocumentId === receiptId
    )
    const replacement =
      replacements.find((document) => standingIds.has(document.id)) ??
      replacements[0]
    return replacement === undefined
      ? null
      : (readSaleDocumentContent(replacement.contentJson)?.number ?? null)
  }
  const issued = originals.flatMap(
    (document): ReadonlyArray<DocumentOfPayment> => {
      const original = readOriginal(document, salesOfPayment, eetDue)
      return original === null
        ? []
        : [
            {
              ...original,
              corrections: corrections
                .filter((entry) => entry.originalDocumentId === document.id)
                .map((entry) => entry.correction)
                .sort(inOrderOfIssue),
              isCancellable: cancellableIds.has(document.id),
              replacedByNumber: numberOfReplacement(document.id),
              isStanding: standingIds.has(document.id),
            },
          ]
    }
  )
  const unreadableDocuments =
    originals.length -
    issued.length +
    correctionRows.length -
    corrections.length
  const readableStanding = issued.filter((document) =>
    standingIds.has(document.id)
  )
  const standingDocuments = standingIds.size
  const surplus = surplusCorrectionIds(documents)
  return {
    type: "issued",
    documents: issued,
    standingDocuments,
    unreadableDocuments,
    moneyWithoutDocument:
      unreadableDocuments > 0
        ? 0
        : moneyOutsideDocuments(
            facts.claims,
            readableStanding.flatMap(
              (document) => document.content.settlement.coveredTransactionIds
            )
          ),
    eetNumberMismatches: readableStanding.flatMap(({ content }) => {
      const sale = saleOfDocument(content, salesOfPayment)
      const saleNumber = sale === undefined ? null : saleNumberOf(sale, content)
      return saleNumber === null ? [] : [{ number: content.number, saleNumber }]
    }),
    surplusCorrections: issued.flatMap((document) =>
      document.corrections
        .filter((correction) => surplus.has(correction.id))
        .map((correction) => correction.content.number)
    ),
    owed: standingDocuments === 0 ? owed() : { type: "none" },
    receiptReplacement: deriveReceiptReplacement(documents, facts),
  }
}

/** `undecided`: its document waits on staff's answer (tax-document/0027). */
export type DocumentMark =
  | "waits"
  | "undecided"
  | "two"
  | "notIssued"
  | "surplusCorrection"

const standingMarkOfState: Partial<
  Record<PaymentDocumentState["type"], DocumentMark>
> = { waits: "waits", undecided: "undecided" }

export const derivePaymentDocumentMarks = ({
  undocumented,
  twiceDocumented,
  twiceCorrected,
  account,
}: {
  readonly undocumented: ReadonlyArray<PaymentDocumentFactsRow>
  readonly twiceDocumented: ReadonlyArray<{ readonly paymentId: PaymentId }>
  readonly twiceCorrected: ReadonlyArray<
    TaxDocumentOfPayment & { readonly paymentId: PaymentId }
  >
  readonly account: AccountDocumentFacts
}): ReadonlyMap<PaymentId, DocumentMark> =>
  new Map<PaymentId, DocumentMark>([
    ...undocumented.flatMap((payment) => {
      const mark =
        standingMarkOfState[
          derivePaymentDocumentState(toPaymentDocumentFacts(payment, account))
            .type
        ]
      return mark === undefined ? [] : [[payment.id, mark] as const]
    }),
    ...twiceDocumented.map(({ paymentId }) => [paymentId, "two"] as const),
    ...[...Map.groupBy(twiceCorrected, (document) => document.paymentId)]
      .filter(([, documents]) => surplusCorrectionIds(documents).size > 0)
      .map(([paymentId]) => [paymentId, "surplusCorrection"] as const),
  ])

export const countDocumentsStillWaiting = ({
  undocumented,
  account,
}: {
  readonly undocumented: ReadonlyArray<PaymentDocumentFactsRow>
  readonly account: AccountDocumentFacts
}): number =>
  undocumented.filter((payment) => {
    const { type } = derivePaymentDocumentState(
      toPaymentDocumentFacts(payment, account)
    )
    return type === "waits" || type === "due"
  }).length

export const deriveIssueHereFromByPayment = ({
  undocumented,
  account,
  seenDue,
}: {
  readonly undocumented: ReadonlyArray<PaymentDocumentFactsRow>
  readonly account: AccountDocumentFacts
  readonly seenDue: ReadonlyMap<DueDocumentKey, TimestampMs>
}): ReadonlyMap<PaymentId, TimestampMs> =>
  new Map(
    undocumented.flatMap((payment) => {
      const state = derivePaymentDocumentState(
        toPaymentDocumentFacts(payment, account)
      )
      const from =
        state.type === "due"
          ? issueHereFrom(state.ownerCouldIssueAt, seenDue.get(payment.id))
          : null
      return from === null ? [] : [[payment.id, from] as const]
    })
  )

/** The payments `marks` holds as undecided, for Activity's filter. */
export const undecidedPaymentIds = (
  marks: ReadonlyMap<PaymentId, DocumentMark>
): ReadonlyArray<PaymentId> =>
  [...marks].flatMap(([paymentId, mark]) =>
    mark === "undecided" ? [paymentId] : []
  )

export const documentMarksAt = (
  overview: {
    readonly standingMarks: ReadonlyMap<PaymentId, DocumentMark>
    readonly issueHereFromByPayment: ReadonlyMap<PaymentId, TimestampMs>
  },
  now: Date
): ReadonlyMap<PaymentId, DocumentMark> =>
  new Map<PaymentId, DocumentMark>([
    ...overview.standingMarks,
    ...[...overview.issueHereFromByPayment]
      .filter(([, from]) => offersIssueHere(from, now))
      .map(([paymentId]) => [paymentId, "notIssued"] as const),
  ])

export interface DocumentVatSummary {
  /** Per VAT rate, the base and the tax of the documents, highest rate first. */
  readonly rates: ReadonlyArray<{
    readonly ratePercentage: number
    readonly base: number
    readonly tax: number
  }>
  /** What the documents took outside any rate: tips and rounding. */
  readonly outside: number
}

/**
 * The VAT of a period's documents, as Activity's Documents tab heads its
 * list (navigation/0020): each rate's base and tax summed over the sales and
 * their corrections, which count negative, and the tips and rounding a sale
 * took outside them, but for a sale another listed document cancelled or
 * replaced (tax-document/0022): its cancel takes back its rates only, and a
 * replacement carries the same tip and rounding again.
 */
export const summarizeDocumentsVat = (
  documents: ReadonlyArray<
    Pick<
      TaxDocumentOfPayment,
      "id" | "refundId" | "originalDocumentId" | "replacedDocumentId"
    > & { readonly content: TaxDocumentContent }
  >
): DocumentVatSummary => {
  const recapRows = documents.flatMap(({ content }) => content.recap)
  const byRate = Map.groupBy(recapRows, (row) => row.ratePercentage)
  const cancelled = cancelledDocumentIds(documents)
  const replaced = replacedDocumentIds(documents)
  return {
    rates: [...byRate]
      .map(([ratePercentage, rows]) => ({
        ratePercentage,
        base: rows.reduce((sum, row) => sum + row.base, 0),
        tax: rows.reduce((sum, row) => sum + row.tax, 0),
      }))
      .sort((a, b) => b.ratePercentage - a.ratePercentage),
    outside: documents.reduce(
      (sum, { id, content }) =>
        isCorrectiveDocument(content) || cancelled.has(id) || replaced.has(id)
          ? sum
          : sum + content.tip + content.rounding,
      0
    ),
  }
}

export interface DocumentSeriesRange {
  /** The series' code letter, or its year for documents numbered before codes. */
  readonly label: string
  readonly first: number
  readonly last: number
  /** Serials between the first and the last that no listed document holds. */
  readonly missing: number
}

/**
 * Each series a period's documents were numbered in, with its first and last
 * serial and how many serials between them none of the documents holds
 * (navigation/0020): a series of one device's code and period, or before
 * codes (tax-document/0026) of one device's year.
 */
export const documentSeriesRanges = (
  documents: ReadonlyArray<{
    readonly deviceId: string
    readonly year: number | null
    readonly codeIndex: NumberingCodeIndex | null
    readonly period: string | null
    readonly serial: number | null
  }>
): ReadonlyArray<DocumentSeriesRange> => {
  const series = Map.groupBy(
    documents.filter((document) => document.serial !== null),
    (document) =>
      document.codeIndex === null
        ? `${document.deviceId}:${document.year}`
        : `${document.codeIndex}:${document.period}`
  )
  return [...series.values()].flatMap((members) => {
    const [first] = members
    if (first === undefined) return []
    const serials = new Set(members.map((member) => member.serial ?? 0))
    const low = Math.min(...serials)
    const high = Math.max(...serials)
    return [
      {
        label:
          first.codeIndex === null
            ? String(first.year ?? "")
            : codeLetter(first.codeIndex),
        first: low,
        last: high,
        missing: high - low + 1 - serials.size,
      },
    ]
  })
}
