import type { Result } from "@evolu/common"
import type { Permission } from "@payky/core/modules/access/access-types"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { devicesQuery } from "@payky/core/modules/device/device-queries"
import type { DeviceId } from "@payky/core/modules/device/device-types"
import { eetSalesByPaymentIdQuery } from "@payky/core/modules/eet/eet-queries"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { refundsByPaymentIdQuery } from "@payky/core/modules/refund/refund-queries"
import type { Money } from "@payky/core/modules/shared/money"
import { Integer, type TimestampMs } from "@payky/core/modules/shared/schema"
import type { UnreadableDocumentInputError } from "@payky/core/modules/tax-document/tax-document-actions"
import type {
  DocumentWait,
  LineWithoutRate,
} from "@payky/core/modules/tax-document/tax-document-content-utils"
import {
  type PaymentDocumentFactsRow,
  paymentDocumentFactsQuery,
  taxDocumentsByPaymentIdQuery,
} from "@payky/core/modules/tax-document/tax-document-queries"
import type { GivenLineRate } from "@payky/core/modules/tax-document/tax-document-types"
import {
  type AccountDocumentFacts,
  type DocumentMark,
  derivePaymentDocumentsView,
  type EetSaleOfPayment,
  offersIssueHere,
  type PaymentDocumentsView,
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
    refundsByPaymentIdQuery(paymentId),
    legalEntityQuery,
    settingsQuery,
    taxRatesQuery,
    devicesQuery,
  ] as const

export const paymentDocumentsViewOf = ({
  documents,
  payment,
  salesOfPayment,
  goodsRefunded,
  account,
  seenDueAt,
}: {
  readonly documents: ReadonlyArray<TaxDocumentOfPayment>
  readonly payment: PaymentDocumentFactsRow | undefined
  readonly salesOfPayment: ReadonlyArray<EetSaleOfPayment>
  readonly goodsRefunded: number
  readonly account: AccountDocumentFacts
  readonly seenDueAt: TimestampMs | undefined
}): PaymentDocumentsView =>
  payment === undefined
    ? { type: "none" }
    : derivePaymentDocumentsView({
        documents,
        facts: toPaymentDocumentFacts(payment, account),
        salesOfPayment,
        goodsRefunded,
        seenDueAt,
      })

const waitNotices = (
  wait: DocumentWait,
  t: Translate
): ReadonlyArray<string> => {
  const outsideApp = t("paymentDetail.taxDocument.outsideApp")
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
      return [t("paymentDetail.taxDocument.wait.items"), outsideApp]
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
  now,
  thisDevice,
  deviceNames,
  t,
  formatMoney,
}: {
  readonly view: PaymentDocumentsView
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
        view.documents.length + view.unreadableDocuments > 1
          ? t("paymentDetail.taxDocument.two")
          : null,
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
        view.refundNeedsCorrection
          ? t("paymentDetail.taxDocument.refundCorrection")
          : null,
      ].filter((notice): notice is string => notice !== null)
    case "broughtLess":
      return [t("paymentDetail.taxDocument.broughtLess")]
    case "waits":
      return waitNotices(view.wait, t)
    case "notIssuedYet": {
      const keys = offersIssueHere(view.issueHereFrom, now)
        ? notIssuedByKeys
        : issuedByKeys
      if (view.owner === null) return [t(keys.noDevice)]
      if (view.owner === thisDevice) return [t(keys.thisDevice)]
      const device = deviceNames.get(view.owner)
      return [
        device === undefined ? t(keys.otherDevice) : t(keys.device, { device }),
      ]
    }
  }
}

type RequirePermission = (
  permission: Permission,
  action: TranslationKey
) => Promise<boolean>

export const pressBehindConfirm = async <T>({
  require,
  action,
  act,
}: {
  readonly require: RequirePermission
  readonly action: TranslationKey
  readonly act: () => Promise<T>
}): Promise<T | null> =>
  (await require("confirm", action)) ? await act() : null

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
  pressBehindConfirm({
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

const documentInputRefusalKeys = {
  UnreadableDocumentInput: "paymentDetail.taxDocument.inputFromNewerApp",
} satisfies Record<UnreadableDocumentInputError["type"], TranslationKey>

export const documentInputRefusal = (
  given: Result<unknown, UnreadableDocumentInputError>
): TranslationKey | undefined =>
  given.ok ? undefined : documentInputRefusalKeys[given.error.type]

export const documentMarkLabelKeys = {
  waits: "paymentHistory.documentWaits",
  two: "paymentHistory.twoDocuments",
  notIssued: "paymentHistory.documentNotIssued",
} satisfies Record<DocumentMark, TranslationKey>
