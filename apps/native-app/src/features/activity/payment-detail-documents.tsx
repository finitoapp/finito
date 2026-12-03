import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import {
  documentRecapColumns,
  documentText,
} from "@payky/core/modules/tax-document/tax-document-text"
import type { IssuedDocument } from "@payky/core/modules/tax-document/tax-document-utils"
import { Text, XStack, YStack } from "tamagui"
import { DetailRow } from "../../components/detail-row.tsx"
import { Section } from "../../components/section.tsx"
import { Button } from "../../components/ui/button.tsx"
import { Card, CardContent } from "../../components/ui/card.tsx"
import { useTranslation } from "../../hooks/use-translation.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"
import { usePaymentDocuments } from "../shared/use-payment-documents.ts"
import {
  type DocumentPrint,
  usePrintDocument,
} from "../shared/use-print-document.ts"

const smallText = {
  fontSize: fontSize.xs,
  lineHeight: fontSize.xs,
  color: "muted-foreground",
} as const

export function PaymentDetailDocuments({
  paymentId,
}: {
  readonly paymentId: PaymentId
}) {
  const { t } = useTranslation()
  const { view, notices } = usePaymentDocuments(paymentId)
  const documentPrint = usePrintDocument()

  if (view.type === "none") return null

  return (
    <Section title={t("paymentDetail.taxDocument.title")}>
      <Card testID="payment-detail-document">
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

function IssuedDocumentText({
  issued,
  documentPrint,
}: {
  readonly issued: IssuedDocument
  readonly documentPrint: DocumentPrint | null
}) {
  const { t } = useTranslation()
  const text = documentText(issued.content, issued.eetCode)

  return (
    <YStack gap={12} testID={`document-${issued.content.number}`}>
      <YStack gap={2}>
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          fontWeight={fontWeight.semibold}
          color="foreground"
        >
          {text.heading}
        </Text>
        {text.seller.map((line) => (
          <Text key={line} {...smallText}>
            {line}
          </Text>
        ))}
      </YStack>
      <YStack gap={8}>
        {text.facts.map((fact) => (
          <DetailRow key={fact.label} label={fact.label} value={fact.value} />
        ))}
      </YStack>
      <YStack gap={8}>
        {text.lines.map((line) => (
          <YStack key={line.id} gap={2}>
            <XStack justify="space-between" items="baseline" gap={8}>
              <Text
                flex={1}
                numberOfLines={1}
                fontSize={fontSize.sm}
                lineHeight={fontSize.sm}
                color="foreground"
              >
                {`${line.quantity}× ${line.name}`}
              </Text>
              <Text
                fontSize={fontSize.sm}
                lineHeight={fontSize.sm}
                color="foreground"
              >
                {line.amount}
              </Text>
            </XStack>
            {line.discount === null ? null : (
              <XStack justify="space-between" gap={8}>
                <Text {...smallText}>{line.discount.label}</Text>
                <Text {...smallText}>{line.discount.value}</Text>
              </XStack>
            )}
            {line.rate === null && line.exemption === null ? null : (
              <Text {...smallText}>{line.rate ?? line.exemption}</Text>
            )}
          </YStack>
        ))}
      </YStack>
      {text.recap.length === 0 ? null : (
        <YStack gap={4}>
          {text.recap.map((row) => (
            <YStack key={row.rate} gap={2}>
              <XStack justify="space-between" gap={8}>
                <Text {...smallText}>{row.rate}</Text>
                <Text {...smallText}>{row.total}</Text>
              </XStack>
              {row.base === null || row.vat === null ? null : (
                <Text {...smallText}>
                  {`${documentRecapColumns.base} ${row.base} · ${documentRecapColumns.vat} ${row.vat}`}
                </Text>
              )}
            </YStack>
          ))}
        </YStack>
      )}
      <YStack gap={8}>
        {[
          ...text.totals,
          text.paymentMethod,
          ...(text.eetCode === null ? [] : [text.eetCode]),
        ].map((row) => (
          <DetailRow key={row.label} label={row.label} value={row.value} />
        ))}
      </YStack>
      {documentPrint === null ? null : (
        <Button
          variant="outline"
          label={t("paymentDetail.taxDocument.print")}
          pending={documentPrint.isPrinting}
          onPress={() => void documentPrint.print(issued)}
        />
      )}
    </YStack>
  )
}
