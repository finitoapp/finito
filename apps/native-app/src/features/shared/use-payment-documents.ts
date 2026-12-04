import {
  paymentDocumentNotices,
  paymentDocumentsViewOf,
} from "@payky/app-shared/payment-documents"
import { useNow } from "@payky/app-shared/use-now"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { devicesQuery } from "@payky/core/modules/device/device-queries"
import { eetSalesByPaymentIdQuery } from "@payky/core/modules/eet/eet-queries"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { refundsByPaymentIdQuery } from "@payky/core/modules/refund/refund-queries"
import { sumGoodsRefundAmounts } from "@payky/core/modules/refund/refund-utils"
import {
  paymentDocumentFactsQuery,
  taxDocumentsByPaymentIdQuery,
} from "@payky/core/modules/tax-document/tax-document-queries"
import {
  offersIssueHere,
  type PaymentDocumentsView,
} from "@payky/core/modules/tax-document/tax-document-utils"
import { taxRatesQuery } from "@payky/core/modules/tax-rate/tax-rate-queries"
import { useAtomValue } from "jotai"
import { accountAtom } from "../../atoms/account.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useSeenDueDocuments } from "../../hooks/use-seen-due-documents.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"

const noDocuments: PaymentDocumentsView = { type: "none" }

export function usePaymentDocuments(paymentId: PaymentId): {
  readonly view: PaymentDocumentsView
  readonly notices: ReadonlyArray<string>
  readonly offersIssueHere: boolean
} {
  const { t } = useTranslation()
  const locale = useLocale()
  const account = useAtomValue(accountAtom)
  const documents = useEvoluQuery(taxDocumentsByPaymentIdQuery(paymentId)).data
  const [payment] = useEvoluQuery(paymentDocumentFactsQuery(paymentId)).data
  const salesOfPayment = useEvoluQuery(eetSalesByPaymentIdQuery(paymentId)).data
  const refunds = useEvoluQuery(refundsByPaymentIdQuery(paymentId)).data
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const [settings] = useEvoluQuery(settingsQuery).data
  const taxRates = useEvoluQuery(taxRatesQuery).data
  const devices = useEvoluQuery(devicesQuery).data
  const seenDue = useSeenDueDocuments()

  const view =
    account.demo !== null
      ? noDocuments
      : paymentDocumentsViewOf({
          documents,
          payment,
          salesOfPayment,
          goodsRefunded: sumGoodsRefundAmounts(refunds),
          account: { legalEntity, settings, taxRates },
          seenDueAt: seenDue.get(paymentId),
        })
  const now = useNow([view.type === "notIssuedYet" ? view.issueHereFrom : null])
  return {
    view,
    notices: paymentDocumentNotices({
      view,
      now,
      thisDevice: account.device.id,
      deviceNames: new Map(devices.map((device) => [device.id, device.name])),
      t,
      formatMoney: (money) => formatMoney(money, locale),
    }),
    offersIssueHere:
      view.type === "notIssuedYet" && offersIssueHere(view.issueHereFrom, now),
  }
}
