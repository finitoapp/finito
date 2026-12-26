import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import {
  cashCorrectionNoticeKeys,
  paymentDocumentNotices,
  paymentEetDue,
} from "@payky/app-shared/payment-documents"
import { useNow } from "@payky/app-shared/use-now"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { documentShowsEetCode } from "@payky/core/modules/app-settings/app-settings-utils"
import { devicesQuery } from "@payky/core/modules/device/device-queries"
import {
  eetReversalsByPaymentIdQuery,
  eetSalesByPaymentIdQuery,
  eetSettingsQuery,
} from "@payky/core/modules/eet/eet-queries"
import { establishmentQuery } from "@payky/core/modules/establishment/establishment-queries"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import { methodPolicyChangesQuery } from "@payky/core/modules/method-policy/method-policy-queries"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import {
  paymentDocumentFactsQuery,
  paymentReservedNumberQuery,
  taxDocumentsByPaymentIdQuery,
} from "@payky/core/modules/tax-document/tax-document-queries"
import {
  derivePaymentDocumentsView,
  offersIssueHere,
  owedDocument,
  type PaymentDocumentsView,
  paymentDocumentDecision,
  toPaymentDocumentFacts,
} from "@payky/core/modules/tax-document/tax-document-utils"
import { taxRatesQuery } from "@payky/core/modules/tax-rate/tax-rate-queries"
import { useAtomValue } from "jotai"
import { accountAtom } from "../../atoms/account.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useSeenDueDocuments } from "../../hooks/use-seen-due-documents.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import {
  type DocumentQuestion,
  documentQuestionOf,
} from "./document-question.ts"

const noDocuments: PaymentDocumentsView = { type: "none" }

/**
 * A payment's documents, their notices and the question it leaves open
 * (`documentQuestionOf`), from one read of `paymentDocumentsQueries`
 * and one set of document facts, so a screen showing both reads them once.
 */
export function usePaymentDocuments(paymentId: PaymentId): {
  readonly view: PaymentDocumentsView
  readonly notices: ReadonlyArray<string>
  readonly offersIssueHere: boolean
  readonly question: DocumentQuestion | null
  /** Whether EET is to report the payment (`paymentEetDue`). */
  readonly eetDue: boolean
  /** Whether documents show their POK (`documentShowsEetCode`). */
  readonly showsEetCode: boolean
  /** What correcting it to cash leaves as it is (`cashCorrectionNoticeKeys`). */
  readonly cashCorrectionNotices: ReadonlyArray<TranslationKey>
} {
  const { t } = useTranslation()
  const locale = useLocale()
  const account = useAtomValue(accountAtom)
  const documents = useEvoluQuery(taxDocumentsByPaymentIdQuery(paymentId)).data
  const [payment] = useEvoluQuery(paymentDocumentFactsQuery(paymentId)).data
  const [reserved] = useEvoluQuery(paymentReservedNumberQuery(paymentId)).data
  const salesOfPayment = useEvoluQuery(eetSalesByPaymentIdQuery(paymentId)).data
  const reversalsOfPayment = useEvoluQuery(
    eetReversalsByPaymentIdQuery(paymentId)
  ).data
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const documentPolicies = useEvoluQuery(
    methodPolicyChangesQuery("document")
  ).data
  const eetPolicies = useEvoluQuery(methodPolicyChangesQuery("eet")).data
  const [establishment] = useEvoluQuery(establishmentQuery).data
  const [settings] = useEvoluQuery(settingsQuery).data
  const taxRates = useEvoluQuery(taxRatesQuery).data
  const [eet] = useEvoluQuery(eetSettingsQuery).data
  const devices = useEvoluQuery(devicesQuery).data
  const seenDue = useSeenDueDocuments()

  const facts =
    account.demo !== null || payment === undefined
      ? null
      : toPaymentDocumentFacts(payment, {
          legalEntity,
          documentPolicies,
          establishment,
          settings,
          taxRates,
        })
  const eetFacts =
    eet === undefined
      ? undefined
      : { enabledAt: eet.enabledAt, policies: eetPolicies }
  const eetDue = facts !== null && paymentEetDue(facts, eetFacts)
  const showsEetCode = documentShowsEetCode(settings)
  const view =
    facts === null
      ? noDocuments
      : derivePaymentDocumentsView({
          documents,
          facts,
          salesOfPayment,
          reversalsOfPayment,
          eetDue,
          showsEetCode,
          seenDueAt: seenDue.get(paymentId),
        })
  const owed = owedDocument(view)
  const now = useNow([owed.type === "notIssuedYet" ? owed.issueHereFrom : null])
  return {
    view,
    notices: paymentDocumentNotices({
      view,
      reservedNumber: reserved?.number ?? null,
      now,
      thisDevice: account.device.id,
      deviceNames: new Map(devices.map((device) => [device.id, device.name])),
      t,
      formatMoney: (money) => formatMoney(money, locale),
    }),
    offersIssueHere:
      owed.type === "notIssuedYet" && offersIssueHere(owed.issueHereFrom, now),
    // An answer this version cannot read is refused, so it is not asked.
    question:
      facts === null || facts.unreadableInput
        ? null
        : documentQuestionOf({
            document: paymentDocumentDecision(facts),
            hasDocument: view.type === "issued",
            firstClaimedAt: facts.claims[0]?.claimedAt ?? null,
            eet: eetFacts,
            eetAnswer: facts.input?.eet,
            hasEetSale: salesOfPayment.some((sale) => sale.extraFrom === null),
          }),
    eetDue,
    showsEetCode,
    cashCorrectionNotices: cashCorrectionNoticeKeys({
      view,
      facts,
      eet: eetFacts,
      hasEetSale: salesOfPayment.some((sale) => sale.extraFrom === null),
    }),
  }
}
