import { FadeHeader } from "../../../components/fade-header.tsx"
import { Screen } from "../../../components/screen.tsx"
import { Alert, AlertTitle } from "../../../components/ui/alert.tsx"
import { useTranslation } from "../../../hooks/use-translation.ts"

/** The PWA updates through its service worker, not over the air (ota/0004). */
export function OtaUpdatesPage() {
  const { t } = useTranslation()
  return (
    <Screen>
      <FadeHeader title={t("settings.otaUpdates.title")} />
      <Alert>
        <AlertTitle>{t("settings.otaUpdates.off.title")}</AlertTitle>
      </Alert>
    </Screen>
  )
}
