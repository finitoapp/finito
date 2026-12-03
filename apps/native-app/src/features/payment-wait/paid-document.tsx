import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { Text, YStack } from "tamagui"
import { Button } from "../../components/ui/button.tsx"
import { useTranslation } from "../../hooks/use-translation.ts"
import { fontSize } from "../../theme/tokens.ts"
import { usePaymentDocuments } from "../shared/use-payment-documents.ts"
import { usePrintDocument } from "../shared/use-print-document.ts"

export function PaidDocument({ paymentId }: { readonly paymentId: PaymentId }) {
  const { t } = useTranslation()
  const { view, notices } = usePaymentDocuments(paymentId)
  const documentPrint = usePrintDocument()

  if (view.type === "waits") {
    return (
      <YStack gap={4} w="100%" testID="paid-document-waits">
        {notices.map((notice) => (
          <Text
            key={notice}
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color="muted-foreground"
            text="center"
          >
            {notice}
          </Text>
        ))}
      </YStack>
    )
  }
  if (view.type !== "issued" || documentPrint === null) return null

  return view.documents.map((issued) => (
    <Button
      key={issued.id}
      size="lg"
      variant="outline"
      h={48}
      w="100%"
      label={t("paymentDetail.taxDocument.print")}
      pending={documentPrint.isPrinting}
      onPress={() => void documentPrint.print(issued)}
    />
  ))
}
