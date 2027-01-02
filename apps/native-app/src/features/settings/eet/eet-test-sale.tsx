import { SettingsTile } from "../../../components/settings-tile.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { EetTestResult, useEetTestMessage } from "./eet-connection-row.tsx"

/**
 * The sandbox's test sale, a row of its tools (eet/0034): sends one and says
 * how it ended, with the way to it in the log. Never touches a real sale, so
 * a failure here cannot block checkout.
 */
export function EetTestSale() {
  const { t } = useTranslation()
  const { pending, attempt, run } = useEetTestMessage("sale")
  const passed = attempt?.outcome === "accepted"

  return (
    <SettingsTile
      title={t("settings.eet.test.sale.title")}
      description={
        attempt === null || pending ? (
          t("settings.eet.test.sale.description")
        ) : (
          <EetTestResult
            attemptId={attempt.id}
            label={t(
              passed
                ? "settings.eet.test.outcome.accepted"
                : "settings.eet.test.outcome.failed"
            )}
            passed={passed}
          />
        )
      }
      trailing={
        <Button
          variant="secondary"
          size="sm"
          label={t("settings.eet.test.sale.send")}
          aria-label={t("settings.eet.test.sale")}
          pending={pending}
          onPress={run}
        />
      }
    />
  )
}
