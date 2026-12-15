import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import Constants from "expo-constants"
import * as Updates from "expo-updates"
import { useAtomValue } from "jotai"
import type { LucideIcon } from "lucide-react-native"
import CircleAlert from "lucide-react-native/icons/circle-alert"
import CircleCheck from "lucide-react-native/icons/circle-check"
import Download from "lucide-react-native/icons/download"
import RefreshCw from "lucide-react-native/icons/refresh-cw"
import Share2 from "lucide-react-native/icons/share-2"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { useState } from "react"
import { Text, View, XStack, YStack } from "tamagui"
import { applyUpdateAtom } from "../../../components/app/pwa-update-banner.tsx"
import { DetailRow } from "../../../components/detail-row.tsx"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { OptionToggleGroup } from "../../../components/option-toggle-group.tsx"
import { Screen } from "../../../components/screen.tsx"
import { Section } from "../../../components/section.tsx"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "../../../components/ui/alert.tsx"
import { Badge } from "../../../components/ui/badge.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import { Icon } from "../../../components/ui/icon.tsx"
import { VerticalNav } from "../../../components/vertical-nav.tsx"
import { useRequirePermission } from "../../../core/use-access.ts"
import { useConfirm } from "../../../hooks/use-confirm.ts"
import { useToast } from "../../../hooks/use-toast.ts"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"
import {
  checkForOtaUpdate,
  type OtaChannel,
  otaChannel,
  otaUpdatesEnabled,
  runningCommit,
  runningOtaChannel,
  setOtaChannel,
} from "../../../platform/ota-updates"
import { shareFile } from "../../../platform/share-file"
import { fontSize, fontWeight } from "../../../theme/tokens.ts"

const channelKeys = {
  production: "settings.otaUpdates.channel.production.title",
  edge: "settings.otaUpdates.channel.edge.title",
} as const satisfies Record<OtaChannel, TranslationKey>

/**
 * `/settings/about/updates`: what runs, the state of the next update, the
 * channel and a report to share (ota/0004). A build that takes no updates
 * (a debug or e2e build) says so, as the PWA does.
 */
export function OtaUpdatesPage() {
  const { t } = useTranslation()
  return (
    <Screen>
      <FadeHeader title={t("settings.otaUpdates.title")} />
      {otaUpdatesEnabled() ? (
        <OtaUpdates />
      ) : (
        <Alert>
          <AlertTitle>{t("settings.otaUpdates.off.title")}</AlertTitle>
          <AlertDescription>
            {t("settings.otaUpdates.off.native")}
          </AlertDescription>
        </Alert>
      )}
    </Screen>
  )
}

type UpdateState =
  | "checking"
  | "downloading"
  | "failed"
  | "pending"
  | "upToDate"
  | "unchecked"

const stateLooks = {
  checking: { icon: RefreshCw, bg: "neutral-soft", color: "foreground" },
  downloading: { icon: Download, bg: "primary-20", color: "accent-text" },
  failed: { icon: CircleAlert, bg: "destructive-10", color: "destructive" },
  pending: { icon: Download, bg: "primary-20", color: "accent-text" },
  upToDate: { icon: CircleCheck, bg: "success-10", color: "success" },
  unchecked: { icon: RefreshCw, bg: "neutral-soft", color: "foreground" },
} as const satisfies Record<
  UpdateState,
  { readonly icon: LucideIcon; readonly bg: string; readonly color: string }
>

const stateTitleKeys = {
  checking: "settings.otaUpdates.state.checking",
  downloading: "settings.otaUpdates.state.downloading",
  failed: "settings.otaUpdates.state.failed",
  pending: "settings.otaUpdates.state.pending",
  upToDate: "settings.otaUpdates.state.upToDate",
  unchecked: "settings.otaUpdates.state.unchecked",
} as const satisfies Record<UpdateState, TranslationKey>

const shortId = (id: string) => id.slice(0, 8)

function OtaUpdates() {
  const { t } = useTranslation()
  const locale = useLocale()
  const toast = useToast()
  const confirm = useConfirm()
  const { require } = useRequirePermission()
  const updates = Updates.useUpdates()
  // Set by the update check at the root while a downloaded update waits;
  // the banner offers the same restart (ota/0002).
  const install = useAtomValue(applyUpdateAtom)
  const [channel, setChannel] = useState(otaChannel)
  const busy = updates.isChecking || updates.isDownloading
  const error = updates.checkError ?? updates.downloadError

  // Anyone may look for an update and install it; only the owner changes
  // what the device follows (ota/0004).
  const check = async () => {
    try {
      await checkForOtaUpdate()
    } catch {
      // `useUpdates` holds the error, which the state above shows.
    }
  }

  const follow = async (next: OtaChannel) => {
    if (!(await require("admin", "settings.otaUpdates.title"))) return
    if (next === "edge") {
      const confirmed = await confirm({
        title: t("settings.otaUpdates.edgeConfirm.title"),
        description: t("settings.otaUpdates.edgeConfirm.description"),
        confirmLabel: t("settings.otaUpdates.edgeConfirm.confirm"),
        cancelLabel: t("settings.otaUpdates.edgeConfirm.cancel"),
      })
      if (!confirmed) return
    }
    setOtaChannel(next)
    setChannel(next)
    await check()
  }

  const state: UpdateState = updates.isChecking
    ? "checking"
    : updates.isDownloading
      ? "downloading"
      : error !== undefined
        ? "failed"
        : updates.isUpdatePending
          ? "pending"
          : updates.lastCheckForUpdateTimeSinceRestart !== undefined
            ? "upToDate"
            : "unchecked"
  const lastCheck = updates.lastCheckForUpdateTimeSinceRestart
  const pendingId = updates.downloadedUpdate?.updateId
  const subline =
    state === "failed"
      ? error?.message
      : state === "pending" && pendingId !== undefined
        ? t("settings.otaUpdates.state.pendingUpdate", {
            id: shortId(pendingId),
          })
        : lastCheck === undefined
          ? undefined
          : t("settings.otaUpdates.state.lastCheck", {
              time: lastCheck.toLocaleString(locale, {
                dateStyle: "medium",
                timeStyle: "short",
              }),
            })
  const look = stateLooks[state]

  const shareReport = async () => {
    try {
      const outcome = await shareFile({
        filename: "finito-ota-report.json",
        mimeType: "application/json",
        bytes: new TextEncoder().encode(
          JSON.stringify(await otaReport(channel, updates), null, 2)
        ),
      })
      if (outcome === "unavailable")
        toast.error(t("settings.otaUpdates.report.failed"))
    } catch {
      toast.error(t("settings.otaUpdates.report.failed"))
    }
  }

  return (
    <YStack gap={24}>
      {Updates.isEmergencyLaunch ? (
        <Alert variant="warning">
          <XStack gap={10}>
            <Icon icon={TriangleAlert} size={20} color="warning" />
            <YStack flex={1} gap={4}>
              <AlertTitle>
                {t("settings.otaUpdates.emergency.title")}
              </AlertTitle>
              <AlertDescription>
                {t("settings.otaUpdates.emergency.description")}
              </AlertDescription>
            </YStack>
          </XStack>
        </Alert>
      ) : null}

      <YStack items="center" gap={12} pt={8}>
        <View
          w={64}
          h={64}
          rounded={999}
          bg={look.bg}
          items="center"
          justify="center"
        >
          <Icon icon={look.icon} size={28} color={look.color} />
        </View>
        <Text
          fontSize={fontSize.xl}
          lineHeight={fontSize.xl}
          fontWeight={fontWeight.bold}
          text="center"
        >
          {t(stateTitleKeys[state])}
        </Text>
        {subline === undefined ? null : (
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color="muted-foreground"
            text="center"
          >
            {subline}
          </Text>
        )}
        <YStack self="stretch" pt={8} gap={8}>
          {state === "downloading" ? (
            <DownloadProgress value={updates.downloadProgress ?? 0} />
          ) : state === "pending" && install !== null ? (
            <>
              <Button
                size="lg"
                iconStart={RefreshCw}
                label={t("settings.otaUpdates.install")}
                onPress={install}
              />
              <Text
                fontSize={fontSize.xs}
                lineHeight={fontSize.xs}
                color="muted-foreground"
                text="center"
              >
                {t("settings.otaUpdates.installHint")}
              </Text>
            </>
          ) : (
            <Button
              size="lg"
              variant="secondary"
              iconStart={RefreshCw}
              label={t("settings.otaUpdates.checkNow")}
              pending={busy}
              disabled={busy}
              onPress={() => void check()}
            />
          )}
        </YStack>
      </YStack>

      <Section
        title={t("settings.otaUpdates.channel.title")}
        footnote={t("settings.otaUpdates.channel.hint")}
      >
        <OptionToggleGroup<OtaChannel>
          value={channel}
          options={[
            {
              value: "production",
              title: t(channelKeys.production),
              description: t(
                "settings.otaUpdates.channel.production.description"
              ),
            },
            {
              value: "edge",
              title: t(channelKeys.edge),
              description: t("settings.otaUpdates.channel.edge.description"),
            },
          ]}
          disabled={busy}
          onChange={(next) => void follow(next)}
        />
      </Section>

      <RunningVersion />

      <VerticalNav
        items={[
          {
            kind: "button",
            onPress: () => void shareReport(),
            icon: <Icon icon={Share2} color="muted-foreground" />,
            label: (
              <YStack gap={4}>
                <Text
                  fontSize={fontSize.sm}
                  lineHeight={fontSize.sm}
                  fontWeight={fontWeight.semibold}
                >
                  {t("settings.otaUpdates.report.title")}
                </Text>
                <Text
                  fontSize={fontSize.xs}
                  lineHeight={fontSize.xs}
                  color="muted-foreground"
                >
                  {t("settings.otaUpdates.report.description")}
                </Text>
              </YStack>
            ),
          },
        ]}
      />
    </YStack>
  )
}

function DownloadProgress({ value }: { readonly value: number }) {
  const percent = Math.round(value * 100)
  return (
    <XStack items="center" gap={12} h={48}>
      <View flex={1} h={6} rounded={999} bg="neutral-soft" overflow="hidden">
        <View h={6} rounded={999} bg="primary" w={`${percent}%`} />
      </View>
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        fontWeight={fontWeight.semibold}
      >
        {`${percent} %`}
      </Text>
    </XStack>
  )
}

/** The bundle this launch runs: the APK's own, or a signed update (ota/0003). */
function RunningVersion() {
  const { t } = useTranslation()
  const locale = useLocale()
  const running = runningOtaChannel()
  const version = Constants.expoConfig?.version
  const versionCode = Constants.expoConfig?.android?.versionCode
  const embedded = Updates.isEmbeddedLaunch || Updates.isEmergencyLaunch
  const server = Constants.expoConfig?.updates?.url

  return (
    <Section title={t("settings.otaUpdates.running.title")}>
      <Card>
        <CardContent gap={12}>
          <XStack items="center" gap={12}>
            <YStack flex={1} minW={0} gap={4}>
              <Text
                fontSize={fontSize.base}
                lineHeight={fontSize.base}
                fontWeight={fontWeight.semibold}
              >
                {[t("settings.about.app.title"), version]
                  .filter((part) => part !== undefined)
                  .join(" ")}
              </Text>
              {versionCode === undefined ? null : (
                <Text
                  fontSize={fontSize.xs}
                  lineHeight={fontSize.xs}
                  color="muted-foreground"
                >
                  {t("settings.otaUpdates.running.versionCode", {
                    code: versionCode,
                  })}
                </Text>
              )}
            </YStack>
            <Badge
              variant={running === "edge" ? "default" : "secondary"}
              label={
                running === undefined
                  ? t("settings.otaUpdates.unknown")
                  : t(channelKeys[running])
              }
            />
          </XStack>
          {embedded || Updates.updateId === null ? (
            <DetailRow
              label={t("settings.otaUpdates.running.update")}
              value={t("settings.otaUpdates.running.embedded")}
            />
          ) : (
            <DetailRow
              mono
              label={t("settings.otaUpdates.running.update")}
              value={Updates.updateId}
            />
          )}
          {embedded || Updates.createdAt === null ? null : (
            <DetailRow
              label={t("settings.otaUpdates.running.createdAt")}
              value={Updates.createdAt.toLocaleString(locale, {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            />
          )}
          {runningCommit === undefined ? null : (
            <DetailRow
              mono
              label={t("settings.otaUpdates.running.commit")}
              value={runningCommit}
            />
          )}
          {Updates.runtimeVersion === null ? null : (
            <DetailRow
              mono
              label={t("settings.otaUpdates.running.runtime")}
              value={Updates.runtimeVersion}
            />
          )}
          {server === undefined ? null : (
            <DetailRow
              label={t("settings.otaUpdates.running.server")}
              value={new URL(server).host}
            />
          )}
        </CardContent>
      </Card>
    </Section>
  )
}

const reportLogAge = 24 * 60 * 60 * 1000

/**
 * What the shared report holds: what runs, what the device follows, the
 * state of the last check and expo-updates' own log of the last day, which
 * covers the launch checks the app does not run itself. No account data.
 */
async function otaReport(
  channel: OtaChannel,
  updates: ReturnType<typeof Updates.useUpdates>
) {
  const log = await Updates.readLogEntriesAsync(reportLogAge).catch(
    (): ReadonlyArray<Updates.UpdatesLogEntry> => []
  )
  return {
    channel,
    runningChannel: runningOtaChannel() ?? null,
    version: Constants.expoConfig?.version,
    versionCode: Constants.expoConfig?.android?.versionCode,
    commit: runningCommit,
    runtimeVersion: Updates.runtimeVersion,
    updateId: Updates.updateId,
    createdAt: Updates.createdAt?.toISOString(),
    isEmbeddedLaunch: Updates.isEmbeddedLaunch,
    isEmergencyLaunch: Updates.isEmergencyLaunch,
    emergencyLaunchReason: Updates.emergencyLaunchReason,
    serverUrl: Constants.expoConfig?.updates?.url,
    lastCheckAt: updates.lastCheckForUpdateTimeSinceRestart?.toISOString(),
    checkError: updates.checkError?.message,
    downloadError: updates.downloadError?.message,
    availableUpdateId: updates.availableUpdate?.updateId,
    downloadedUpdateId: updates.downloadedUpdate?.updateId,
    isUpdatePending: updates.isUpdatePending,
    log: [...log]
      .sort((a, b) => b.timestamp - a.timestamp)
      .map((entry) =>
        [
          new Date(entry.timestamp).toISOString(),
          entry.level,
          entry.code,
          entry.updateId ?? "",
          entry.message,
        ]
          .filter((part) => part !== "")
          .join(" ")
      ),
  }
}
