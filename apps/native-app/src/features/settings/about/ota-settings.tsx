import * as Updates from "expo-updates"
import { useState } from "react"
import { OptionToggleGroup } from "../../../components/option-toggle-group.tsx"
import { Section } from "../../../components/section.tsx"
import { Button } from "../../../components/ui/button.tsx"
import { useRequirePermission } from "../../../core/use-access.ts"
import { useConfirm } from "../../../hooks/use-confirm.ts"
import { useToast } from "../../../hooks/use-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import {
  checkForOtaUpdate,
  type OtaChannel,
  otaChannel,
  otaUpdatesEnabled,
  runningCommit,
  runningOtaChannel,
  setOtaChannel,
} from "../../../platform/ota-updates"

export function OtaSettings() {
  return otaUpdatesEnabled() ? <UpdateControls /> : null
}

function UpdateControls() {
  const { t } = useTranslation()
  const toast = useToast()
  const confirm = useConfirm()
  const running = runningOtaChannel()
  const labels = {
    production: t("settings.otaUpdates.channel.production.title"),
    edge: t("settings.otaUpdates.channel.edge.title"),
  }
  const name = running ? labels[running] : t("settings.otaUpdates.unknown")
  const { require } = useRequirePermission()
  const [channel, setChannel] = useState(otaChannel)
  const { isChecking, isDownloading } = Updates.useUpdates()
  const busy = isChecking || isDownloading

  const check = async (next?: OtaChannel) => {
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
    try {
      if (next) {
        setOtaChannel(next)
        setChannel(next)
      }
      const downloaded = await checkForOtaUpdate()
      toast.success(
        t(
          downloaded
            ? "settings.otaUpdates.state.pending"
            : "settings.otaUpdates.state.upToDate"
        )
      )
    } catch {
      toast.error(t("settings.otaUpdates.channel.failed"))
    }
  }

  return (
    <Section
      title={t("settings.otaUpdates.title")}
      footnote={t("settings.otaUpdates.running", {
        version: runningCommit ? `${name} (${runningCommit})` : name,
      })}
    >
      <OptionToggleGroup<OtaChannel>
        value={channel}
        options={[
          {
            value: "production",
            title: labels.production,
          },
          {
            value: "edge",
            title: labels.edge,
            description: t("settings.otaUpdates.channel.edge.description"),
          },
        ]}
        disabled={busy}
        onChange={(next) => void check(next)}
      />
      <Button
        variant="outline"
        label={t("settings.otaUpdates.checkNow")}
        pending={busy}
        disabled={busy}
        onPress={() => void check()}
      />
    </Section>
  )
}
