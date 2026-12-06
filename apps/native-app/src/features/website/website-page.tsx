import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { connectBusinessSite } from "@payky/core/modules/business-site/business-site-actions"
import {
  type BusinessSiteConnectionQueryRow,
  businessSiteConnectionsQuery,
} from "@payky/core/modules/business-site/business-site-queries"
import { Redirect } from "expo-router"
import { useAtomValue } from "jotai"
import Globe from "lucide-react-native/icons/globe"
import Plus from "lucide-react-native/icons/plus"
import { useState } from "react"
import { Text, XStack, YStack } from "tamagui"
import { evoluAtom } from "../../atoms/evolu.ts"
import { EmptyState } from "../../components/empty-state.tsx"
import { FadeHeader } from "../../components/fade-header.tsx"
import { MenuBarSpacer } from "../../components/menu-nav.tsx"
import { Screen } from "../../components/screen.tsx"
import { Badge } from "../../components/ui/badge.tsx"
import { Button } from "../../components/ui/button.tsx"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog.tsx"
import { Field, FieldError, FieldLabel } from "../../components/ui/field.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import { Input } from "../../components/ui/input.tsx"
import { VerticalNav } from "../../components/vertical-nav.tsx"
import { nativeEnv } from "../../core/native-env.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useFeatureEnabled } from "../../hooks/use-feature-enabled.ts"
import { useOpenDetail } from "../../hooks/use-open-detail.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"
import { siteConnectionName } from "../shared/site-connection.ts"
import { connectErrorKey, siteStatusBadges } from "./site-form.ts"
import { useSiteStatus } from "./use-site-status.ts"

/**
 * The Website tab, Finito only: the business sites the account is connected
 * to, each opening its form, and Connect a site as their last row (or the
 * empty state's button), which takes the pairing link the site's admin
 * handed out. A tab's root screen, so no Back, with the bar
 * under it, and only while the account's website switch is on
 * (navigation/0007); off, or in a demo account, it sends the user home.
 */
export function WebsitePage() {
  if (!useFeatureEnabled("websiteEnabled")) return <Redirect href="/" />
  return <Website />
}

function Website() {
  const { t } = useTranslation()
  const ownerId = useAtomValue(evoluAtom).appOwner.id
  const { data: connections } = useEvoluQuery(
    businessSiteConnectionsQuery(ownerId)
  )
  const [connecting, setConnecting] = useState(false)
  const connect = () => setConnecting(true)

  return (
    <Screen footer={<MenuBarSpacer />}>
      <FadeHeader title={t("settings.website.title")} startAddon={null} />
      {connections.length === 0 ? (
        <EmptyState
          icon={Globe}
          title={t("settings.website.empty.title")}
          description={t("settings.website.empty.description")}
          action={
            <Button
              label={t("settings.website.connect")}
              iconStart={Plus}
              onPress={connect}
            />
          }
        />
      ) : (
        <VerticalNav
          items={[
            ...connections.map((connection) => ({
              kind: "link" as const,
              id: connection.id,
              href: `/website/${connection.id}` as const,
              accessibilityLabel: siteConnectionName(connection),
              label: <SiteRow connection={connection} />,
            })),
            {
              kind: "button",
              id: "connect",
              icon: <Icon icon={Plus} color="muted-foreground" />,
              label: t("settings.website.connect"),
              onPress: connect,
            },
          ]}
        />
      )}
      <ConnectDialog open={connecting} onClose={() => setConnecting(false)} />
    </Screen>
  )
}

function SiteRow({
  connection,
}: {
  readonly connection: BusinessSiteConnectionQueryRow
}) {
  const { t } = useTranslation()
  const status = useSiteStatus(connection)
  const badge = status === undefined ? null : siteStatusBadges[status]
  return (
    <XStack items="center" gap={8}>
      <YStack flex={1} minW={0} gap={2}>
        <Text
          numberOfLines={1}
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          fontWeight={fontWeight.medium}
        >
          {siteConnectionName(connection)}
        </Text>
        <Text
          numberOfLines={1}
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          color="muted-foreground"
        >
          {connection.url}
        </Text>
      </YStack>
      {badge === null ? null : (
        <Badge variant={badge.variant} label={t(badge.labelKey)} />
      )}
    </XStack>
  )
}

/** Asks for a pairing link and connects the site it names. */
function ConnectDialog({
  open,
  onClose,
}: {
  readonly open: boolean
  readonly onClose: () => void
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      {open ? <ConnectForm onClose={onClose} /> : null}
    </Dialog>
  )
}

function ConnectForm({ onClose }: { readonly onClose: () => void }) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const openDetail = useOpenDetail()
  const [link, setLink] = useState("")
  const [error, setError] = useState<TranslationKey | null>(null)
  const [pending, setPending] = useState(false)

  const submit = async () => {
    setPending(true)
    await runToast(async (run) => {
      const connected = await run(
        connectBusinessSite({
          link,
          sitesUrl: nativeEnv.EXPO_PUBLIC_FINITO_SITES_URL,
        })
      )
      if (!connected.ok) {
        setError(connectErrorKey(connected.error))
        return
      }
      onClose()
      openDetail(`/website/${connected.value}`)
    })
    setPending(false)
  }

  return (
    <DialogContent closeLabel={t("dialog.close")}>
      <DialogHeader>
        <DialogTitle>{t("settings.website.connect")}</DialogTitle>
        <DialogDescription>
          {t("settings.website.connect.description")}
        </DialogDescription>
      </DialogHeader>
      <Field>
        <FieldLabel>{t("settings.website.connect.link")}</FieldLabel>
        <Input
          value={link}
          disabled={pending}
          invalid={error !== null}
          autoFocus
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          onChangeText={(next) => {
            setLink(next)
            setError(null)
          }}
          onSubmitEditing={() => void submit()}
        />
        <FieldError>{error === null ? undefined : t(error)}</FieldError>
      </Field>
      <DialogFooter>
        <Button
          label={t("settings.website.cancel")}
          variant="ghost"
          disabled={pending}
          onPress={onClose}
        />
        <Button
          label={t("settings.website.connect.submit")}
          pending={pending}
          disabled={link.trim() === ""}
          onPress={() => void submit()}
        />
      </DialogFooter>
    </DialogContent>
  )
}
