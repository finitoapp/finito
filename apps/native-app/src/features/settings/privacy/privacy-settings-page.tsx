import { Platform } from "react-native"
import { Text } from "tamagui"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { Screen } from "../../../components/screen.tsx"
import { Section } from "../../../components/section.tsx"
import { SettingsTileList } from "../../../components/settings-tile.tsx"
import { SwitchRow } from "../../../components/switch-row.tsx"
import {
  Card,
  CardContent,
  CardDescription,
} from "../../../components/ui/card.tsx"
import { appBrand } from "../../../core/app-brand.ts"
import { useRequirePermission } from "../../../core/use-access.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize } from "../../../theme/tokens.ts"
import { AiAssistantCard } from "./ai-assistant-card.tsx"
import { usePrivacySettings } from "./use-privacy-settings.ts"

/**
 * The device's consents, as web's `PrivacySettingsPage`: they come first,
 * one list of switches that save at once. A switch's label is the consent's
 * title and its description what the consent sends, so no status badge or
 * Enable/Disable button repeats its state, as web's consent cards do.
 */
export function PrivacySettingsPage() {
  const { t } = useTranslation()
  const settings = usePrivacySettings()
  const { require } = useRequirePermission()
  const reporting = settings.errorReportingEnabled
  const lookup = settings.productLookupEnabled
  const proxy = settings.serviceProxyEnabled

  return (
    <Screen>
      <FadeHeader title={t("settings.about.privacy.title")} />
      <Section
        // The APK calls the banks directly; the PWA is what the proxy is for.
        footnote={
          Platform.OS === "web"
            ? undefined
            : t("settings.privacy.serviceProxy.nativeNote")
        }
      >
        <SettingsTileList>
          <SwitchRow
            label={t("settings.privacy.errorReporting.title")}
            description={t("settings.privacy.errorReporting.description")}
            checked={reporting}
            onCheckedChange={(enabled) =>
              settings.setErrorReportingEnabled(enabled)
            }
          />
          <SwitchRow
            label={t("settings.privacy.serviceProxy.title")}
            description={t("settings.privacy.serviceProxy.description")}
            checked={proxy}
            // On or off, it decides where the bank tokens go, on a `free` page:
            // `admin` either way, as the AI data access (service-proxy/0001).
            onCheckedChange={(enabled) => {
              void (async () => {
                if (await require("admin", "access.action.serviceProxy")) {
                  settings.setServiceProxyEnabled(enabled)
                }
              })()
            }}
          />
        </SettingsTileList>
      </Section>
      <Section>
        <SettingsTileList>
          <SwitchRow
            label={t("settings.privacy.productLookup.title")}
            description={t("settings.privacy.productLookup.description")}
            checked={lookup}
            onCheckedChange={(enabled) =>
              settings.setProductLookupEnabled(enabled)
            }
          />
        </SettingsTileList>
      </Section>
      <AiAssistantCard />
      <Section title={t("settings.about.privacy.heading")}>
        <Card>
          <CardContent gap={8}>
            <CardDescription>
              {t("settings.about.privacy.summary")}
            </CardDescription>
            <Text
              color="muted-foreground"
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
            >
              {t("settings.about.privacy.body", {
                websiteUrl: appBrand.websiteUrl,
              })}
            </Text>
          </CardContent>
        </Card>
      </Section>
    </Screen>
  )
}
