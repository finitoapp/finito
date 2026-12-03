import { createIdFromString } from "@evolu/common"
import { z } from "zod"

import { jsonCodec } from "../../zod-utils.ts"
import type { AccountTransactionId } from "../account-transaction/account-transaction-types.ts"
import type { AppSettingsRow } from "../app-settings/app-settings.ts"
import type { DeviceId } from "../device/device-types.ts"
import type { LegalEntityRow } from "../legal-entity/legal-entity.ts"
import {
  documentsAreOn,
  isVatPayer,
} from "../legal-entity/legal-entity-utils.ts"
import type { PaymentRow } from "../payment/payment.ts"
import { calculatePaymentBaseAmount } from "../payment/payment-tip-utils.ts"
import type { PaymentId } from "../payment/payment-types.ts"
import { toPaymentCurrencyAmount } from "../shared/claimed-amount.ts"
import type { NonNegativeInteger } from "../shared/schema.ts"
import type { TaxRateRow } from "../tax-rate/tax-rate.ts"
import {
  type DocumentWait,
  draftDocument,
} from "./tax-document-content-utils.ts"
import {
  type FrozenLine,
  lineKeypadPaymentPaid,
  linesBillPaymentPaid,
  withGivenRates,
} from "./tax-document-line-utils.ts"
import type { PaymentDocumentFactsRow } from "./tax-document-queries.ts"
import {
  derivePaymentSettlement,
  documentOwner,
  moneyOutsideDocuments,
  type Settlement,
  type SettlementClaim,
} from "./tax-document-settlement-utils.ts"
import {
  type TaxDocumentContent,
  TaxDocumentContentSchema,
  type TaxDocumentDraft,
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

export interface AccountDocumentFacts {
  readonly legalEntity: LegalEntityRow | undefined
  readonly settings:
    | Partial<Pick<AppSettingsRow, "fiatCurrency" | "taxDocumentsEnabled">>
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
    | "keypadTaxRateId"
  > &
    Pick<PaymentDocumentFactsRow, "createdAt">
  readonly claims: ReadonlyArray<SettlementClaim>
  readonly cashReceivedAmount: NonNegativeInteger | null
  readonly frozenLines: ReadonlyArray<FrozenLine>
  readonly otherDocumentsOfBill: ReadonlyArray<Pick<
    TaxDocumentContent,
    "lines" | "tipLines"
  > | null>
  readonly input: TaxDocumentInput | null
  readonly unreadableInput: boolean
}

export const toPaymentDocumentFacts = (
  payment: PaymentDocumentFactsRow,
  account: AccountDocumentFacts
): PaymentDocumentFacts => {
  const input = readDocumentInput(payment.inputJson)
  return {
    payment,
    claims: payment.claims.map((claim) => ({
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
    })),
    cashReceivedAmount: payment.cashReceivedAmount,
    frozenLines: payment.frozenLines,
    otherDocumentsOfBill: payment.documentsOfBill
      .filter((document) => document.paymentId !== payment.id)
      .map((document) => readDocumentContent(document.contentJson)),
    input,
    unreadableInput: payment.inputJson !== null && input === null,
    ...account,
  }
}

export type PaymentDocumentState =
  | { readonly type: "none" }
  | { readonly type: "broughtLess" }
  | { readonly type: "waits"; readonly wait: DocumentWait }
  | {
      readonly type: "due"
      readonly owner: DeviceId | null
      readonly settlement: Settlement
      readonly draft: TaxDocumentDraft
    }

export const derivePaymentDocumentState = (
  facts: PaymentDocumentFacts
): PaymentDocumentState => {
  const { payment, legalEntity, settings } = facts
  if (
    legalEntity === undefined ||
    legalEntity.documentsIssuedFrom === null ||
    !documentsAreOn(legalEntity, settings) ||
    payment.currency !== "CZK"
  ) {
    return { type: "none" }
  }
  const issuedFrom = legalEntity.documentsIssuedFrom

  const settlement = derivePaymentSettlement(payment, facts.claims)
  if (settlement.type === "notPaid") return { type: "none" }
  if (settlement.type === "broughtLess") {
    const moneyCameSinceDocumentsAreOn = facts.claims.some(
      (claim) => claim.claimedAt >= issuedFrom
    )
    return moneyCameSinceDocumentsAreOn
      ? { type: "broughtLess" }
      : { type: "none" }
  }
  if (settlement.settledAt < issuedFrom) return { type: "none" }

  const otherDocumentsOfBill = facts.otherDocumentsOfBill.filter(
    (document) => document !== null
  )
  if (otherDocumentsOfBill.length < facts.otherDocumentsOfBill.length) {
    return { type: "waits", wait: { reason: "items" } }
  }

  const lines =
    payment.billId === null
      ? lineKeypadPaymentPaid({
          goods: calculatePaymentBaseAmount(payment),
          keypadTaxRateId: payment.keypadTaxRateId,
        })
      : linesBillPaymentPaid(facts.frozenLines, otherDocumentsOfBill)
  const draft = draftDocument({
    payment,
    settlement,
    cashReceivedAmount: facts.cashReceivedAmount,
    lines: withGivenRates(lines, facts.input?.lineRates ?? []),
    identity: legalEntity,
    taxRates: facts.taxRates,
  })
  return draft.ok
    ? {
        type: "due",
        owner: documentOwner(payment, settlement, facts.input),
        settlement,
        draft: draft.value,
      }
    : { type: "waits", wait: draft.error }
}

export interface EetSaleOfPayment {
  readonly accountTransactionId: AccountTransactionId | null
  readonly extraFrom: number | null
  readonly pok: string | null
}

export const documentEetCode = (
  document: Pick<TaxDocumentContent, "settlement">,
  salesOfPayment: ReadonlyArray<EetSaleOfPayment>
): string | null =>
  salesOfPayment.find(
    (sale) =>
      sale.extraFrom === null &&
      sale.accountTransactionId === document.settlement.accountTransactionId
  )?.pok ?? null

export interface IssuedDocument {
  readonly id: TaxDocumentId
  readonly deviceId: DeviceId
  readonly content: TaxDocumentContent
  readonly eetCode: string | null
}

export interface TaxDocumentOfPayment {
  readonly id: TaxDocumentId
  readonly deviceId: DeviceId
  readonly contentJson: string
}

export type PaymentDocumentsView =
  | { readonly type: "none" }
  | {
      readonly type: "issued"
      readonly documents: ReadonlyArray<IssuedDocument>
      readonly unreadableDocuments: number
      readonly moneyWithoutDocument: number
      readonly refundNeedsCorrection: boolean
    }
  | { readonly type: "broughtLess" }
  | { readonly type: "waits"; readonly wait: DocumentWait }
  | { readonly type: "notIssuedYet"; readonly owner: DeviceId | null }

export const derivePaymentDocumentsView = ({
  documents,
  facts,
  salesOfPayment,
  goodsRefunded,
}: {
  readonly documents: ReadonlyArray<TaxDocumentOfPayment>
  readonly facts: PaymentDocumentFacts
  readonly salesOfPayment: ReadonlyArray<EetSaleOfPayment>
  readonly goodsRefunded: number
}): PaymentDocumentsView => {
  if (documents.length === 0) {
    const state = derivePaymentDocumentState(facts)
    return state.type === "due"
      ? { type: "notIssuedYet", owner: state.owner }
      : state
  }

  const issued = documents.flatMap(
    (document): ReadonlyArray<IssuedDocument> => {
      const content = readDocumentContent(document.contentJson)
      return content === null
        ? []
        : [
            {
              id: document.id,
              deviceId: document.deviceId,
              content,
              eetCode: documentEetCode(content, salesOfPayment),
            },
          ]
    }
  )
  const unreadableDocuments = documents.length - issued.length
  return {
    type: "issued",
    documents: issued,
    unreadableDocuments,
    moneyWithoutDocument:
      unreadableDocuments > 0
        ? 0
        : moneyOutsideDocuments(
            facts.claims,
            issued.flatMap(
              (document) => document.content.settlement.coveredTransactionIds
            )
          ),
    refundNeedsCorrection:
      goodsRefunded > 0 &&
      (issued.some(
        (document) => document.content.kind === "simplifiedTaxDocument"
      ) ||
        (unreadableDocuments > 0 && isVatPayer(facts.legalEntity))),
  }
}

export type DocumentMark = "waits" | "two"

export const derivePaymentDocumentMarks = ({
  undocumented,
  twiceDocumented,
  account,
}: {
  readonly undocumented: ReadonlyArray<PaymentDocumentFactsRow>
  readonly twiceDocumented: ReadonlyArray<{ readonly paymentId: PaymentId }>
  readonly account: AccountDocumentFacts
}): ReadonlyMap<PaymentId, DocumentMark> =>
  new Map<PaymentId, DocumentMark>([
    ...undocumented
      .filter(
        (payment) =>
          derivePaymentDocumentState(toPaymentDocumentFacts(payment, account))
            .type === "waits"
      )
      .map((payment) => [payment.id, "waits"] as const),
    ...twiceDocumented.map(({ paymentId }) => [paymentId, "two"] as const),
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
