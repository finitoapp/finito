import type { Result } from "@evolu/common"
import type { Permission } from "@payky/core/modules/access/access-types"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { devicesQuery } from "@payky/core/modules/device/device-queries"
import type { DeviceId } from "@payky/core/modules/device/device-types"
import {
  eetReversalByRefundIdQuery,
  eetReversalsByPaymentIdQuery,
  eetSalesByPaymentIdQuery,
  eetSettingsQuery,
} from "@payky/core/modules/eet/eet-queries"
import {
  eetCoversPayment,
  eetReportsPayment,
} from "@payky/core/modules/eet/eet-utils"
import { establishmentQuery } from "@payky/core/modules/establishment/establishment-queries"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import { methodPolicyChangesQuery } from "@payky/core/modules/method-policy/method-policy-queries"
import type { MethodPolicyChange } from "@payky/core/modules/method-policy/method-policy-utils"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import type { RefundId } from "@payky/core/modules/refund/refund-types"
import type { Money } from "@payky/core/modules/shared/money"
import { Integer, type TimestampMs } from "@payky/core/modules/shared/schema"
import type {
  DocumentNotCancellableError,
  NameItemsError,
  ReplaceReceiptError,
  UnreadableDocumentInputError,
} from "@payky/core/modules/tax-document/tax-document-actions"
import type {
  DocumentWait,
  LineWithoutRate,
} from "@payky/core/modules/tax-document/tax-document-content-utils"
import {
  deriveRefundDocumentsView,
  type RefundDocumentsView,
  toRefundCorrectionFacts,
} from "@payky/core/modules/tax-document/tax-document-correction-utils"
import type { ItemNaming } from "@payky/core/modules/tax-document/tax-document-line-utils"
import {
  type PaymentDocumentFactsRow,
  paymentDocumentFactsQuery,
  paymentReservedNumberQuery,
  type RefundCorrectionFactsRow,
  refundCorrectionFactsQuery,
  taxDocumentsByPaymentIdQuery,
} from "@payky/core/modules/tax-document/tax-document-queries"
import type { GivenLineRate } from "@payky/core/modules/tax-document/tax-document-types"
import {
  type AccountDocumentFacts,
  type DocumentMark,
  derivePaymentDocumentsView,
  type EetReversalOfPayment,
  type EetSaleOfPayment,
  offersIssueHere,
  type PaymentDocumentFacts,
  type PaymentDocumentsView,
  paymentDocumentDecision,
  type ReceiptReplacement,
  type TaxDocumentOfPayment,
  toPaymentDocumentFacts,
} from "@payky/core/modules/tax-document/tax-document-utils"
import { taxRatesQuery } from "@payky/core/modules/tax-rate/tax-rate-queries"
import type { TaxRateId } from "@payky/core/modules/tax-rate/tax-rate-types"
import { identityValueLabelKeys } from "./business-identity-form.ts"
import type { TranslationKey } from "./i18n/resources.ts"
import type { createTranslate } from "./i18n/translate.ts"
import type { TaxRatePrompt } from "./tax-rate-prompt.ts"

type Translate = ReturnType<typeof createTranslate>

export const paymentDocumentsQueries = (paymentId: PaymentId) =>
  [
    taxDocumentsByPaymentIdQuery(paymentId),
    paymentDocumentFactsQuery(paymentId),
    eetSalesByPaymentIdQuery(paymentId),
    eetReversalsByPaymentIdQuery(paymentId),
    legalEntityQuery,
    establishmentQuery,
    settingsQuery,
    taxRatesQuery,
    devicesQuery,
    methodPolicyChangesQuery("document"),
    // Whether EET is to report the payment (`paymentEetDue`), which Finito's
    // question on a paid payment reads too (`documentQuestionOf`).
    methodPolicyChangesQuery("eet"),
    eetSettingsQuery,
    // The number a document issued outside the app is to carry.
    paymentReservedNumberQuery(paymentId),
  ] as const

/** EET's settings and policy, as `paymentEetDue` reads them. */
export interface PaymentEetFacts {
  readonly enabledAt: TimestampMs | null
  /** The EET policy's changes, `methodPolicyChangesQuery("eet")`. */
  readonly policies: ReadonlyArray<MethodPolicyChange>
}

/**
 * Whether EET is to report a payment whose document is issued, as the EET
 * job decides it (`eetPaymentsToReportQuery`, `eetReportsPayment`): its
 * document then waits for the sale's POK (tax-document/0036).
 */
export const paymentEetDue = (
  facts: PaymentDocumentFacts,
  eet: PaymentEetFacts | undefined
): boolean =>
  eet !== undefined &&
  eetCoversPayment({
    enabledAt: eet.enabledAt,
    firstClaimedAt: facts.claims[0]?.claimedAt ?? null,
  }) &&
  eetReportsPayment({
    document: paymentDocumentDecision(facts),
    hasDocument: true,
    eetPolicies: eet.policies,
    input: facts.input,
  })

const cashCorrectionDocumentKeys = {
  none: null,
  issued: "paymentDetail.cashCorrection.documentIssued",
  undecided: "paymentDetail.cashCorrection.documentNone",
  declined: "paymentDetail.cashCorrection.documentNone",
  waits: "paymentDetail.cashCorrection.documentNotYet",
  notIssuedYet: "paymentDetail.cashCorrection.documentNotYet",
  broughtLess: "paymentDetail.cashCorrection.documentNotYet",
  broughtNoGoods: "paymentDetail.cashCorrection.documentNotYet",
} as const satisfies Record<PaymentDocumentsView["type"], TranslationKey | null>

/**
 * What staff are told about the document and EET before they correct a
 * payment to cash (payment/0044): the correction touches neither. A payment
 * that would be reported as cash and is not as it was confirmed is theirs to
 * report, in its detail (`documentQuestionOf`).
 */
export const cashCorrectionNoticeKeys = ({
  view,
  facts,
  eet,
  hasEetSale,
}: {
  readonly view: PaymentDocumentsView
  readonly facts: PaymentDocumentFacts | null
  readonly eet: PaymentEetFacts | undefined
  readonly hasEetSale: boolean
}): ReadonlyArray<TranslationKey> => {
  const eetKey = (): TranslationKey | null => {
    if (hasEetSale) return "paymentDetail.cashCorrection.eetUnchanged"
    if (
      facts === null ||
      eet === undefined ||
      !eetCoversPayment({
        enabledAt: eet.enabledAt,
        firstClaimedAt: facts.claims[0]?.claimedAt ?? null,
      })
    ) {
      return null
    }
    // The correction leaves the document's own decision as it is, whatever
    // cash's policy would say.
    const hasDocument =
      view.type === "issued" ||
      paymentDocumentDecision(facts)?.decision === "issue"
    const reports = (claims: PaymentDocumentFacts["claims"]): boolean =>
      eetReportsPayment({
        document: paymentDocumentDecision({ ...facts, claims }),
        hasDocument,
        eetPolicies: eet.policies,
        input: facts.input,
      })
    const paidInCash = facts.claims.map((claim) => ({
      ...claim,
      kind: "cashRegister" as const,
    }))
    return reports(paidInCash) && !reports(facts.claims)
      ? "paymentDetail.cashCorrection.eetByHand"
      : "paymentDetail.cashCorrection.eetUnchanged"
  }
  return [cashCorrectionDocumentKeys[view.type], eetKey()].filter(
    (key) => key !== null
  )
}

export const paymentDocumentsViewOf = ({
  documents,
  payment,
  salesOfPayment,
  reversalsOfPayment,
  account,
  eet,
  showsEetCode,
  seenDueAt,
}: {
  readonly documents: ReadonlyArray<TaxDocumentOfPayment>
  readonly payment: PaymentDocumentFactsRow | undefined
  readonly salesOfPayment: ReadonlyArray<EetSaleOfPayment>
  readonly reversalsOfPayment: ReadonlyArray<EetReversalOfPayment>
  readonly account: AccountDocumentFacts
  readonly eet: PaymentEetFacts | undefined
  /** `documentShowsEetCode` of the account's settings (tax-document/0036). */
  readonly showsEetCode: boolean
  readonly seenDueAt: TimestampMs | undefined
}): PaymentDocumentsView => {
  if (payment === undefined) return { type: "none" }
  const facts = toPaymentDocumentFacts(payment, account)
  return derivePaymentDocumentsView({
    documents,
    facts,
    salesOfPayment,
    reversalsOfPayment,
    eetDue: paymentEetDue(facts, eet),
    showsEetCode,
    seenDueAt,
  })
}

/**
 * A document the app cannot issue is issued outside it, under the number
 * reserved for it, which EET reports (tax-document/0032).
 */
const namedHereOrOutsideTheApp = (
  notice: string,
  naming: ItemNaming | null,
  reservedNumber: string | null,
  t: Translate
): ReadonlyArray<string> =>
  naming !== null
    ? [notice]
    : [
        notice,
        reservedNumber === null
          ? t("paymentDetail.taxDocument.outsideApp")
          : t("paymentDetail.taxDocument.outsideAppUnder", {
              number: reservedNumber,
            }),
      ]

const waitNotices = (
  wait: DocumentWait,
  reservedNumber: string | null,
  t: Translate
): ReadonlyArray<string> => {
  switch (wait.reason) {
    case "identity":
      return [
        t("paymentDetail.taxDocument.wait.identity", {
          values: wait.missing
            .map((value) => t(identityValueLabelKeys[value]))
            .join(", "),
        }),
      ]
    case "items":
      return namedHereOrOutsideTheApp(
        t("paymentDetail.taxDocument.wait.items"),
        wait.naming,
        reservedNumber,
        t
      )
    case "lineWithoutRate":
      return [
        t("paymentDetail.taxDocument.wait.lineWithoutRate", {
          lines: wait.lines.map((line) => line.name).join(", "),
        }),
      ]
    case "buyer":
      return [
        t("paymentDetail.taxDocument.wait.buyer"),
        t("paymentDetail.taxDocument.dueWithin15Days"),
      ]
  }
}

const receiptReplacementNoticeKeys = {
  none: [],
  offered: [
    "paymentDetail.taxDocument.afterReceipt.offer",
    "paymentDetail.taxDocument.dueWithin15Days",
  ],
  issueOutsideApp: ["paymentDetail.taxDocument.afterReceipt.issueOutsideApp"],
  correctOutsideApp: [
    "paymentDetail.taxDocument.afterReceipt.correctOutsideApp",
  ],
} satisfies Record<ReceiptReplacement["type"], ReadonlyArray<TranslationKey>>

const issuedByKeys = {
  noDevice: "paymentDetail.taxDocument.issuedBy.noDevice",
  thisDevice: "paymentDetail.taxDocument.issuedBy.thisDevice",
  device: "paymentDetail.taxDocument.issuedBy.device",
  otherDevice: "paymentDetail.taxDocument.issuedBy.otherDevice",
} as const

const notIssuedByKeys = {
  noDevice: "paymentDetail.taxDocument.notIssuedBy.noDevice",
  thisDevice: "paymentDetail.taxDocument.notIssuedBy.thisDevice",
  device: "paymentDetail.taxDocument.notIssuedBy.device",
  otherDevice: "paymentDetail.taxDocument.notIssuedBy.otherDevice",
} as const

export const paymentDocumentNotices = ({
  view,
  reservedNumber,
  now,
  thisDevice,
  deviceNames,
  t,
  formatMoney,
}: {
  readonly view: PaymentDocumentsView
  /** `paymentReservedNumberQuery`: the number its document is to carry. */
  readonly reservedNumber: string | null
  readonly now: Date
  readonly thisDevice: DeviceId
  readonly deviceNames: ReadonlyMap<DeviceId, string>
  readonly t: Translate
  readonly formatMoney: (money: Money) => string
}): ReadonlyArray<string> => {
  switch (view.type) {
    case "none":
      return []
    case "issued":
      return [
        view.standingDocuments > 1
          ? t(
              view.documents.some((issued) => issued.isCancellable)
                ? "paymentDetail.taxDocument.two"
                : "paymentDetail.taxDocument.twoNotCancellable"
            )
          : null,
        ...view.surplusCorrections.map((number) =>
          t("paymentDetail.taxDocument.surplusCorrection", { number })
        ),
        ...view.eetNumberMismatches.map(({ number, saleNumber }) =>
          t("paymentDetail.taxDocument.eetNumberMismatch", {
            number,
            saleNumber,
          })
        ),
        view.unreadableDocuments > 0
          ? t("paymentDetail.taxDocument.unreadable")
          : null,
        view.moneyWithoutDocument > 0
          ? t("paymentDetail.taxDocument.moneyAfter", {
              amount: formatMoney({
                value: Integer(view.moneyWithoutDocument),
                currency: "CZK",
              }),
            })
          : null,
        ...receiptReplacementNoticeKeys[view.receiptReplacement.type].map(
          (key) => t(key)
        ),
        ...paymentDocumentNotices({
          view: view.owed,
          reservedNumber,
          now,
          thisDevice,
          deviceNames,
          t,
          formatMoney,
        }),
      ].filter((notice): notice is string => notice !== null)
    case "broughtLess":
      return namedHereOrOutsideTheApp(
        t("paymentDetail.taxDocument.broughtLess"),
        view.naming,
        reservedNumber,
        t
      )
    case "waits":
      return waitNotices(view.wait, reservedNumber, t)
    case "notIssuedYet":
      return [
        notIssuedYetNotice({
          keys: offersIssueHere(view.issueHereFrom, now)
            ? notIssuedByKeys
            : issuedByKeys,
          owner: view.owner,
          thisDevice,
          deviceNames,
          t,
        }),
      ]
    case "broughtNoGoods":
      return [t("paymentDetail.taxDocument.broughtLess")]
    // Staff's answer has no screen yet, so neither says anything.
    case "undecided":
    case "declined":
      return []
  }
}

const notIssuedYetNotice = ({
  keys,
  owner,
  thisDevice,
  deviceNames,
  t,
}: {
  readonly keys: Readonly<
    Record<"noDevice" | "thisDevice" | "device" | "otherDevice", TranslationKey>
  >
  readonly owner: DeviceId | null
  readonly thisDevice: DeviceId
  readonly deviceNames: ReadonlyMap<DeviceId, string>
  readonly t: Translate
}): string => {
  if (owner === null) return t(keys.noDevice)
  if (owner === thisDevice) return t(keys.thisDevice)
  const device = deviceNames.get(owner)
  return device === undefined ? t(keys.otherDevice) : t(keys.device, { device })
}

export const refundDocumentsQueries = (
  refundId: RefundId,
  paymentId: PaymentId
) =>
  [
    refundCorrectionFactsQuery(refundId),
    eetReversalByRefundIdQuery(refundId),
    devicesQuery,
    // Whether the refund's reversal is due (`correctionEet`).
    eetSalesByPaymentIdQuery(paymentId),
    // Whether its document shows the POK (`documentShowsEetCode`).
    settingsQuery,
  ] as const

export const refundDocumentsViewOf = ({
  refund,
  salesOfPayment,
  reversal,
  showsEetCode,
  seenDueAt,
}: {
  readonly refund: RefundCorrectionFactsRow | undefined
  readonly salesOfPayment: ReadonlyArray<EetSaleOfPayment>
  readonly reversal: EetReversalOfPayment | undefined
  /** `documentShowsEetCode` of the account's settings (tax-document/0036). */
  readonly showsEetCode: boolean
  readonly seenDueAt: TimestampMs | undefined
}): RefundDocumentsView =>
  refund === undefined
    ? { type: "none" }
    : deriveRefundDocumentsView({
        facts: toRefundCorrectionFacts(refund),
        salesOfPayment,
        reversalsOfPayment: reversal === undefined ? [] : [reversal],
        showsEetCode,
        seenDueAt,
      })

const correctionIssuedByKeys = {
  noDevice: "refundDetail.correction.issuedBy.noDevice",
  thisDevice: "refundDetail.correction.issuedBy.thisDevice",
  device: "refundDetail.correction.issuedBy.device",
  otherDevice: "refundDetail.correction.issuedBy.otherDevice",
} as const

const correctionNotIssuedByKeys = {
  noDevice: "refundDetail.correction.notIssuedBy.noDevice",
  thisDevice: "refundDetail.correction.notIssuedBy.thisDevice",
  device: "refundDetail.correction.notIssuedBy.device",
  otherDevice: "refundDetail.correction.notIssuedBy.otherDevice",
} as const

export const refundDocumentNotices = ({
  view,
  now,
  thisDevice,
  deviceNames,
  t,
}: {
  readonly view: RefundDocumentsView
  readonly now: Date
  readonly thisDevice: DeviceId
  readonly deviceNames: ReadonlyMap<DeviceId, string>
  readonly t: Translate
}): ReadonlyArray<string> => {
  switch (view.type) {
    case "none":
      return []
    case "issued":
      return [
        ...view.surplusCorrections.map((number) =>
          t("paymentDetail.taxDocument.surplusCorrection", { number })
        ),
        ...(view.unreadableDocuments > 0
          ? [t("refundDetail.correction.unreadable")]
          : []),
      ]
    case "offered":
      return [t("refundDetail.correction.offered")]
    case "notIssuedYet":
      return [
        notIssuedYetNotice({
          keys: offersIssueHere(view.issueHereFrom, now)
            ? correctionNotIssuedByKeys
            : correctionIssuedByKeys,
          owner: view.owner,
          thisDevice,
          deviceNames,
          t,
        }),
      ]
  }
}

type RequirePermission = (
  permission: Permission,
  action: TranslationKey
) => Promise<boolean>

export const pressBehindPermission = async <T>({
  permission,
  require,
  action,
  act,
}: {
  readonly permission: Permission
  readonly require: RequirePermission
  readonly action: TranslationKey
  readonly act: () => Promise<T>
}): Promise<T | null> =>
  (await require(permission, action)) ? await act() : null

export const chooseLineRates = ({
  lines,
  require,
  askTaxRate,
  t,
}: {
  readonly lines: ReadonlyArray<LineWithoutRate>
  readonly require: RequirePermission
  readonly askTaxRate: (
    prompt: Omit<TaxRatePrompt, "resolve">
  ) => Promise<TaxRateId | null>
  readonly t: Translate
}): Promise<ReadonlyArray<GivenLineRate> | null> =>
  pressBehindPermission({
    permission: "confirm",
    require,
    action: "access.action.giveDocumentRates",
    act: async () => {
      const lineRates: GivenLineRate[] = []
      for (const line of lines) {
        const taxRateId = await askTaxRate({
          title: t("taxRatePrompt.line.title"),
          description: t("paymentDetail.taxDocument.rateOfLine", {
            name: line.name,
          }),
        })
        if (taxRateId === null) return null
        lineRates.push({ itemId: line.itemId, taxRateId })
      }
      return lineRates
    },
  })

const cancelRefusalKeys = {
  DocumentNotCancellable: "paymentDetail.taxDocument.notCancellable",
} satisfies Record<DocumentNotCancellableError["type"], TranslationKey>

export const cancelRefusal = (
  cancel: Result<unknown, DocumentNotCancellableError>
): TranslationKey | undefined =>
  cancel.ok ? undefined : cancelRefusalKeys[cancel.error.type]

const documentInputRefusalKeys = {
  UnreadableDocumentInput: "paymentDetail.taxDocument.inputFromNewerApp",
} satisfies Record<UnreadableDocumentInputError["type"], TranslationKey>

export const documentInputRefusal = (
  given: Result<unknown, UnreadableDocumentInputError>
): TranslationKey | undefined =>
  given.ok ? undefined : documentInputRefusalKeys[given.error.type]

const replaceReceiptRefusalKeys = {
  ...documentInputRefusalKeys,
  ReceiptNotReplaceable:
    "paymentDetail.taxDocument.afterReceipt.notReplaceable",
} satisfies Record<ReplaceReceiptError["type"], TranslationKey>

export const replaceReceiptRefusal = (
  replaced: Result<unknown, ReplaceReceiptError>
): TranslationKey | undefined =>
  replaced.ok ? undefined : replaceReceiptRefusalKeys[replaced.error.type]

const namedItemsRefusalKeys = {
  ...documentInputRefusalKeys,
  MalformedItemChoice: "app.saveFailed",
  NoItemsToName: "paymentDetail.taxDocument.items.noneToName",
  ItemPaidByAnotherPayment:
    "paymentDetail.taxDocument.items.paidByAnotherPayment",
  NamedItemsDoNotAddUp: "paymentDetail.taxDocument.items.doNotAddUp",
} satisfies Record<NameItemsError["type"], TranslationKey>

export const namedItemsRefusal = (
  named: Result<unknown, NameItemsError>
): TranslationKey | undefined =>
  named.ok ? undefined : namedItemsRefusalKeys[named.error.type]

export const documentMarkLabelKeys = {
  waits: "paymentHistory.documentWaits",
  undecided: "paymentHistory.documentUndecided",
  two: "paymentHistory.twoDocuments",
  notIssued: "paymentHistory.documentNotIssued",
  surplusCorrection: "paymentHistory.surplusCorrection",
} satisfies Record<DocumentMark, TranslationKey>
