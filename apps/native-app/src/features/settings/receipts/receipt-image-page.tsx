import { FadeHeader } from "../../../components/fade-header.tsx"
import { Screen } from "../../../components/screen.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { DocumentImageField } from "./document-image-field.tsx"

/** The image every document prints at its top (tax-document/0015), on a screen of its own (settings/0011). */
export function ReceiptImagePage() {
  const { t } = useTranslation()
  return (
    <Screen>
      <FadeHeader title={t("settings.receipts.logo.title")} />
      <Card>
        <CardContent>
          <DocumentImageField />
        </CardContent>
      </Card>
    </Screen>
  )
}
