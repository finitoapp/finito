import { formatDateTime } from "@payky/app-shared/format-date"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { useQuery } from "@tanstack/react-query"
import * as Updates from "expo-updates"
import Copy from "lucide-react-native/icons/copy"
import Download from "lucide-react-native/icons/download"
import RefreshCcw from "lucide-react-native/icons/refresh-ccw"
import { useState } from "react"
import { Text, YStack } from "tamagui"
import { DetailRow } from "../../../components/detail-row.tsx"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { OptionToggleGroup } from "../../../components/option-toggle-group.tsx"
import { Screen } from "../../../components/screen.tsx"
import { Section } from "../../../components/section.tsx"
import { Alert, AlertTitle } from "../../../components/ui/alert.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import { useCopyToClipboard } from "../../../hooks/use-copy-to-clipboard.ts"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"
import {
  fetchOtaUpdate,
  followOtaChannel,
  launchedOtaChannel,
  type OtaChannel,
  otaChannels,
  otaUpdatesEnabled,
  takeOtaUpdate,
} from "../../../platform/ota-updates"
import { fontSize } from "../../../theme/tokens.ts"

const channelDescriptionKeys = {
  production: "settings.otaUpdates.channel.production",
  edge: "settings.otaUpdates.channel.edge",
} satisfies Record<OtaChannel, TranslationKey>

const logMaxAgeMs = 24 * 60 * 60 * 1000

const formatLogEntry = (entry: Updates.UpdatesLogEntry): string =>
  [
    new Date(entry.timestamp).toISOString(),
    entry.level,
    entry.code,
    entry.updateId ?? "",
    entry.message,
  ]
    .filter(Boolean)
    .join(" ")

/**
 * Settings > About > Over-the-air updates (ota/0001): what the device runs,
 * the channel it follows, its last check and expo-updates' own log, which
 * covers the launch checks the app does not run itself. Native only, after
 * Linky's `OtaUpdatesScreen`.
 */
export function OtaUpdatesPage() {
  const { t } = useTranslation()
  return (
    <Screen>
      <FadeHeader title={t("settings.otaUpdates.title")} />
      {otaUpdatesEnabled() ? (
        <OtaUpdatesStatus />
      ) : (
        <Alert>
          <AlertTitle>{t("settings.otaUpdates.off")}</AlertTitle>
        </Alert>
      )}
    </Screen>
  )
}

function OtaUpdatesStatus() {
  const { t } = useTranslation()
  const locale = useLocale()
  const copyToClipboard = useCopyToClipboard()
  const updates = Updates.useUpdates()
  const [channel, setChannel] = useState(launchedOtaChannel)
  const log = useQuery({
    queryKey: ["ota-updates-log"],
    queryFn: async () =>
      (await Updates.readLogEntriesAsync(logMaxAgeMs)).toSorted(
        (a, b) => b.timestamp - a.timestamp
      ),
  })
  const busy = updates.isChecking || updates.isDownloading
  const failure = updates.downloadError ?? updates.checkError

  const checkNow = async () => {
    await fetchOtaUpdate()
    await log.refetch()
  }
  const follow = (next: OtaChannel) => {
    followOtaChannel(next)
    setChannel(next)
    void checkNow()
  }

  const state = updates.isChecking
    ? t("settings.otaUpdates.state.checking")
    : updates.isDownloading
      ? t("settings.otaUpdates.state.downloading", {
          percent: Math.round((updates.downloadProgress ?? 0) * 100),
        })
      : failure !== undefined
        ? t("settings.otaUpdates.state.failed", { message: failure.message })
        : updates.isUpdatePending
          ? t("settings.otaUpdates.state.pending")
          : updates.lastCheckForUpdateTimeSinceRestart === undefined
            ? t("settings.otaUpdates.state.notChecked")
            : t("settings.otaUpdates.state.upToDate")
  const running = Updates.isEmbeddedLaunch
    ? t("settings.otaUpdates.runningEmbedded")
    : (Updates.updateId ?? "")
  const logLines = (log.data ?? []).map(formatLogEntry)
  // For support: everything above and the log, as one JSON.
  const report = JSON.stringify(
    {
      channel,
      launchedChannel: Updates.channel,
      runtimeVersion: Updates.runtimeVersion,
      updateId: Updates.updateId,
      isEmbeddedLaunch: Updates.isEmbeddedLaunch,
      createdAt: Updates.createdAt?.toISOString(),
      isEmergencyLaunch: Updates.isEmergencyLaunch,
      emergencyLaunchReason: Updates.emergencyLaunchReason,
      lastCheckAt: updates.lastCheckForUpdateTimeSinceRestart?.toISOString(),
      checkError: updates.checkError?.message,
      downloadError: updates.downloadError?.message,
      downloadedUpdateId: updates.downloadedUpdate?.updateId,
      isUpdatePending: updates.isUpdatePending,
      log: logLines,
    },
    null,
    2
  )

  return (
    <YStack gap={24}>
      {Updates.isEmergencyLaunch ? (
        <Alert variant="destructive">
          <AlertTitle>{t("settings.otaUpdates.emergencyLaunch")}</AlertTitle>
        </Alert>
      ) : null}
      <Section title={t("settings.otaUpdates.status")}>
        <Card>
          <CardContent>
            <YStack gap="3">
              <DetailRow
                label={t("settings.otaUpdates.running")}
                value={running}
                mono={!Updates.isEmbeddedLaunch}
              />
              {Updates.createdAt === null ? null : (
                <DetailRow
                  label={t("settings.otaUpdates.createdAt")}
                  value={formatDateTime(Updates.createdAt, locale)}
                />
              )}
              <DetailRow
                label={t("settings.otaUpdates.runtimeVersion")}
                value={Updates.runtimeVersion ?? ""}
                mono
              />
              <DetailRow
                label={t("settings.otaUpdates.lastCheck")}
                value={
                  updates.lastCheckForUpdateTimeSinceRestart === undefined
                    ? state
                    : `${formatDateTime(updates.lastCheckForUpdateTimeSinceRestart, locale)} · ${state}`
                }
              />
            </YStack>
          </CardContent>
        </Card>
      </Section>
      <YStack gap={8}>
        <Button
          variant="outline"
          iconStart={RefreshCcw}
          label={t("settings.otaUpdates.checkNow")}
          pending={busy}
          disabled={busy}
          onPress={() => void checkNow()}
        />
        {updates.isUpdatePending ? (
          <Button
            iconStart={Download}
            label={t("settings.otaUpdates.installNow")}
            onPress={takeOtaUpdate}
          />
        ) : null}
        <Button
          variant="outline"
          iconStart={Copy}
          label={t("settings.otaUpdates.copyReport")}
          onPress={() =>
            void copyToClipboard(report, {
              copied: t("settings.debugConsole.copied"),
              failed: t("settings.debugConsole.copyFailed"),
            })
          }
        />
      </YStack>
      <Section
        title={t("settings.otaUpdates.channel.title")}
        footnote={t("settings.otaUpdates.channel.description")}
      >
        <Card>
          <CardContent>
            <OptionToggleGroup
              value={channel}
              options={otaChannels.map((value) => ({
                value,
                title: value,
                description: t(channelDescriptionKeys[value]),
              }))}
              onChange={follow}
            />
          </CardContent>
        </Card>
      </Section>
      <Section title={t("settings.otaUpdates.log")}>
        <Card>
          <CardContent>
            {/* Copy report carries the log too. */}
            <Text
              fontSize={fontSize.xs}
              lineHeight={fontSize.xs}
              color="muted-foreground"
              style={{ fontFamily: "monospace" }}
            >
              {logLines.length > 0
                ? logLines.join("\n")
                : t("settings.otaUpdates.logEmpty")}
            </Text>
          </CardContent>
        </Card>
      </Section>
    </YStack>
  )
}
