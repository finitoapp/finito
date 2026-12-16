import { useEetSending } from "@payky/app-shared/use-eet-sending"
import type { IssuedDocument } from "@payky/core/modules/tax-document/tax-document-utils"
import { Platform } from "react-native"
import { Button } from "../../components/ui/button.tsx"
import { useTranslation } from "../../hooks/use-translation.ts"
import { useHandOutDocument } from "../shared/use-hand-out-document.ts"

export function DocumentPrintoutButton({
  issued,
}: {
  readonly issued: IssuedDocument
}) {
  const { t } = useTranslation()
  const documentHandOut = useHandOutDocument()
  const sending = useEetSending(issued.eet)

  return (
    <Button
      flex={1}
      size="lg"
      variant="secondary"
      label={t(
        sending
          ? "paymentDetail.taxDocument.sendingToEet"
          : Platform.OS === "web"
            ? "paymentDetail.taxDocument.printInBrowser"
            : "paymentDetail.taxDocument.sharePdf"
      )}
      disabled={sending}
      pending={documentHandOut.isHandingOut}
      onPress={() => void documentHandOut.handOut(issued)}
    />
  )
}
