import { documentMarkLabelKeys } from "@payky/app-shared/payment-documents"
import type { DocumentMark } from "@payky/core/modules/tax-document/tax-document-utils"
import { ActivityIssueBadges } from "@/features/activity/activity-row.tsx"
import { useTranslation } from "@/hooks/use-translation.ts"

export function PaymentDocumentMark({
  mark,
}: {
  readonly mark: DocumentMark | undefined
}) {
  const { t } = useTranslation()

  if (mark === undefined) return null

  return <ActivityIssueBadges issues={[t(documentMarkLabelKeys[mark])]} />
}
