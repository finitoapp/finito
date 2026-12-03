import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { devicesQuery } from "@payky/core/modules/device/device-queries"
import type { DeviceId } from "@payky/core/modules/device/device-types"
import { eetSalesByPaymentIdQuery } from "@payky/core/modules/eet/eet-queries"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { refundsByPaymentIdQuery } from "@payky/core/modules/refund/refund-queries"
import type { Money } from "@payky/core/modules/shared/money"
import { Integer } from "@payky/core/modules/shared/schema"
import type { DocumentWait } from "@payky/core/modules/tax-document/tax-document-content-utils"
import {
  type PaymentDocumentFactsRow,
  paymentDocumentFactsQuery,
  taxDocumentsByPaymentIdQuery,
} from "@payky/core/modules/tax-document/tax-document-queries"
import {
  type AccountDocumentFacts,
  type DocumentMark,
  derivePaymentDocumentsView,
  type EetSaleOfPayment,
  type PaymentDocumentsView,
  type TaxDocumentOfPayment,
  toPaymentDocumentFacts,
} from "@payky/core/modules/tax-document/tax-document-utils"
import { taxRatesQuery } from "@payky/core/modules/tax-rate/tax-rate-queries"
import { identityValueLabelKeys } from "./business-identity-form.ts"
import type { TranslationKey } from "./i18n/resources.ts"
import type { createTranslate } from "./i18n/translate.ts"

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
}: {
  readonly documents: ReadonlyArray<TaxDocumentOfPayment>
  readonly payment: PaymentDocumentFactsRow | undefined
  readonly salesOfPayment: ReadonlyArray<EetSaleOfPayment>
  readonly goodsRefunded: number
  readonly account: AccountDocumentFacts
}): PaymentDocumentsView =>
  payment === undefined
    ? { type: "none" }
    : derivePaymentDocumentsView({
        documents,
        facts: toPaymentDocumentFacts(payment, account),
        salesOfPayment,
        goodsRefunded,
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
          lines: wait.lineNames.join(", "),
        }),
        outsideApp,
      ]
    case "buyer":
      return [t("paymentDetail.taxDocument.wait.buyer"), outsideApp]
  }
}

export const paymentDocumentNotices = ({
  view,
  thisDevice,
  deviceNames,
  t,
  formatMoney,
}: {
  readonly view: PaymentDocumentsView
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
      if (view.owner === null) {
        return [t("paymentDetail.taxDocument.issuedBy.noDevice")]
      }
      if (view.owner === thisDevice) {
        return [t("paymentDetail.taxDocument.issuedBy.thisDevice")]
      }
      const device = deviceNames.get(view.owner)
      return [
        device === undefined
          ? t("paymentDetail.taxDocument.issuedBy.otherDevice")
          : t("paymentDetail.taxDocument.issuedBy.device", { device }),
      ]
    }
  }
}

export const documentMarkLabelKeys = {
  waits: "paymentHistory.documentWaits",
  two: "paymentHistory.twoDocuments",
} satisfies Record<DocumentMark, TranslationKey>
