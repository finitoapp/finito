import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import {
  pressBehindPermission,
  refundDocumentNotices,
  refundDocumentsViewOf,
} from "@payky/app-shared/payment-documents"
import { useNow } from "@payky/app-shared/use-now"
import type { Permission } from "@payky/core/modules/access/access-types"
import { settingsQuery } from "@payky/core/modules/app-settings/app-settings-queries"
import { documentShowsEetCode } from "@payky/core/modules/app-settings/app-settings-utils"
import { devicesQuery } from "@payky/core/modules/device/device-queries"
import {
  eetReversalByRefundIdQuery,
  eetSalesByPaymentIdQuery,
} from "@payky/core/modules/eet/eet-queries"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import type { RefundId } from "@payky/core/modules/refund/refund-types"
import { issueCorrectiveDocumentHere } from "@payky/core/modules/tax-document/tax-document-actions"
import { refundCorrectionFactsQuery } from "@payky/core/modules/tax-document/tax-document-queries"
import { createSeenDueDocumentsDep } from "@payky/core/modules/tax-document/tax-document-seen-due"
import { offersIssueHere } from "@payky/core/modules/tax-document/tax-document-utils"
import { useAtomValue } from "jotai"
import { Text } from "tamagui"
import { accountAtom } from "../../atoms/account.ts"
import { seenDueDocumentsStore } from "../../atoms/seen-due-documents.ts"
import { Section } from "../../components/section.tsx"
import { Button } from "../../components/ui/button.tsx"
import { Card, CardContent } from "../../components/ui/card.tsx"
import { useRequirePermission } from "../../core/use-access.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useSeenDueDocuments } from "../../hooks/use-seen-due-documents.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import { fontSize } from "../../theme/tokens.ts"
import { usePrintDocument } from "../shared/use-print-document.ts"
import { IssuedDocumentText } from "./payment-detail-documents.tsx"

export function RefundDetailDocuments({
  paymentId,
  refundId,
}: {
  readonly paymentId: PaymentId
  readonly refundId: RefundId
}) {
  const { t } = useTranslation()
  const account = useAtomValue(accountAtom)
  const [refund] = useEvoluQuery(refundCorrectionFactsQuery(refundId)).data
  const [reversal] = useEvoluQuery(eetReversalByRefundIdQuery(refundId)).data
  const salesOfPayment = useEvoluQuery(eetSalesByPaymentIdQuery(paymentId)).data
  const devices = useEvoluQuery(devicesQuery).data
  const [settings] = useEvoluQuery(settingsQuery).data
  const seenDue = useSeenDueDocuments()
  const documentPrint = usePrintDocument()

  const view = refundDocumentsViewOf({
    refund,
    salesOfPayment,
    reversal,
    showsEetCode: documentShowsEetCode(settings),
    seenDueAt: seenDue.get(refundId),
  })
  const now = useNow([view.type === "notIssuedYet" ? view.issueHereFrom : null])
  if (view.type === "none" || account.demo !== null) return null

  const notices = refundDocumentNotices({
    view,
    now,
    thisDevice: account.device.id,
    deviceNames: new Map(devices.map((device) => [device.id, device.name])),
    t,
  })

  return (
    <Section title={t("refundDetail.correction.title")}>
      <Card testID="refund-detail-document">
        <CardContent gap={16}>
          {notices.map((notice) => (
            <Text
              key={notice}
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color="muted-foreground"
            >
              {notice}
            </Text>
          ))}
          {view.type === "offered" ? (
            <IssueCorrectionButton
              refundId={refundId}
              permission="refund"
              action="access.action.issueCorrectiveDocument"
              label="refundDetail.correction.issue"
            />
          ) : null}
          {view.type === "notIssuedYet" &&
          offersIssueHere(view.issueHereFrom, now) ? (
            <IssueCorrectionButton
              refundId={refundId}
              permission="confirm"
              action="access.action.issueDocumentHere"
              label="paymentDetail.taxDocument.issueHere"
            />
          ) : null}
          {view.type === "issued"
            ? view.documents.map((issued) => (
                <IssuedDocumentText
                  key={issued.id}
                  issued={issued}
                  documentPrint={documentPrint}
                />
              ))
            : null}
        </CardContent>
      </Card>
    </Section>
  )
}

function IssueCorrectionButton({
  refundId,
  permission,
  action,
  label,
}: {
  readonly refundId: RefundId
  readonly permission: Permission
  readonly action: TranslationKey
  readonly label: TranslationKey
}) {
  const { t } = useTranslation()
  const account = useAtomValue(accountAtom)
  const { require } = useRequirePermission()
  const runToast = useRunToast()

  const issue = () =>
    pressBehindPermission({
      permission,
      require,
      action,
      act: () =>
        runToast(async (run) => {
          await using issuing = run.create({
            ...run.deps,
            deviceId: account.device.id,
            deviceAccountId: account.id,
            ...createSeenDueDocumentsDep(seenDueDocumentsStore),
          })
          await issuing.ok(issueCorrectiveDocumentHere(refundId))
        }),
    })

  return (
    <Button
      variant="outline"
      self="flex-start"
      label={t(label)}
      onPress={() => void issue()}
    />
  )
}
