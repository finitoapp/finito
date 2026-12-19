import { useEetSending } from "@payky/app-shared/use-eet-sending"
import type { IssuedDocument } from "@payky/core/modules/tax-document/tax-document-utils"
import FileDown from "lucide-react-native/icons/file-down"
import Share2 from "lucide-react-native/icons/share-2"
import { Platform } from "react-native"
import { Button } from "../../components/ui/button.tsx"
import { useTranslation } from "../../hooks/use-translation.ts"
import { useHandOutDocument } from "../shared/use-hand-out-document.ts"

export function DocumentPrintoutButton({
  issued,
  tile = false,
}: {
  readonly issued: IssuedDocument
  /** A tile, icon over label, in the document detail's footer (document-link/0009). */
  readonly tile?: boolean
}) {
  const { t } = useTranslation()
  const documentHandOut = useHandOutDocument()
  const sending = useEetSending(issued)

  return (
    <Button
      flex={1}
      {...(tile
        ? {
            h: 80,
            flexDirection: "column",
            iconStart: Platform.OS === "web" ? FileDown : Share2,
          }
        : {})}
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
