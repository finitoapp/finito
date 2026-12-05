import { useAtomValue } from "jotai"
import { Text } from "tamagui"
import { accountAtom } from "../../../atoms/account.ts"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { Screen } from "../../../components/screen.tsx"
import { Section } from "../../../components/section.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize } from "../../../theme/tokens.ts"
import { TransportAddForm } from "../../shared/evolu-transports/transport-add-form.tsx"
import { TransportToggleList } from "../../shared/evolu-transports/transport-toggle-list.tsx"

/** Settings → Backends: the Evolu servers the active account syncs through, as web's. */
export function BackendsSettingsPage() {
  const { t } = useTranslation()
  const account = useAtomValue(accountAtom)
  const isDemo = account.demo !== null

  return (
    <Screen>
      <FadeHeader title={t("settings.backends.title")} />
      <Section
        title={t("settings.security.transports.title")}
        footnote={[
          t("settings.security.transports.description"),
          t("settings.security.transports.footer"),
        ]}
      >
        {isDemo ? (
          <Text
            px={4}
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color="muted-foreground"
          >
            {t("settings.security.transports.demo")}
          </Text>
        ) : null}
        <TransportToggleList
          key={account.id}
          accountId={account.id}
          disabled={isDemo}
        />
      </Section>
      {isDemo ? null : (
        <Card>
          <CardContent>
            <TransportAddForm accountId={account.id} />
          </CardContent>
        </Card>
      )}
    </Screen>
  )
}
