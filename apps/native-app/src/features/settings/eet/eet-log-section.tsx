import { useNow } from "@payky/app-shared/use-now"
import { saveEetLogSyncEnabled } from "@payky/core/modules/eet/eet-actions"
import { eetAttemptSummaryQuery } from "@payky/core/modules/eet/eet-attempt-queries"
import { isEetLogSyncEnabled } from "@payky/core/modules/eet/eet-utils"
import { statsPeriodRanges } from "@payky/core/modules/sales-stats/sales-stats-utils"
import { TimestampMs } from "@payky/core/modules/shared/schema"
import { startOfTomorrow } from "date-fns"
import { Text, XStack } from "tamagui"
import { Section } from "../../../components/section.tsx"
import { SettingsTileList } from "../../../components/settings-tile.tsx"
import { SwitchRow } from "../../../components/switch-row.tsx"
import { VerticalNavRow } from "../../../components/vertical-nav.tsx"
import { useEetLogOwnerId } from "../../../hooks/use-eet-log-owner-id.ts"
import { useEvoluQuery } from "../../../hooks/use-evolu-query.ts"
import { useInlineChoice } from "../../../hooks/use-inline-choice.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"
import { fontSize, fontWeight } from "../../../theme/tokens.ts"
import { useEetSettings } from "../../shared/use-eet-settings.ts"

/**
 * The EET log on the EET screen (eet/0017): a row opening every request
 * sent, with how many the last 7 days hold, and the account's switch that
 * syncs the log between its devices, off until set.
 */
export function EetLogSection() {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const ownerId = useEetLogOwnerId()
  const { settings } = useEetSettings()
  const now = useNow([TimestampMs(startOfTomorrow().getTime())])
  const { range } = statsPeriodRanges({ kind: "last7Days" }, now)
  const [summary] = useEvoluQuery(
    eetAttemptSummaryQuery(
      ownerId,
      TimestampMs(Date.parse(range.fromIso)),
      TimestampMs(Date.parse(range.toIso))
    )
  ).data
  const sync = useInlineChoice(isEetLogSyncEnabled(settings), (checked) =>
    runToast(async (run) => {
      await run.ok(saveEetLogSyncEnabled(checked))
    })
  )

  const title = t("settings.eet.log.title")
  const count =
    summary === undefined
      ? null
      : t("settings.eet.log.nav.count", { count: summary.total })

  return (
    <Section title={title}>
      <SettingsTileList>
        <VerticalNavRow
          item={{
            kind: "link",
            href: "/settings/eet/log",
            accessibilityLabel: [title, count]
              .filter((part) => part !== null)
              .join(", "),
            label: (
              <XStack items="center" gap={8}>
                <Text
                  fontSize={fontSize.sm}
                  lineHeight={fontSize.sm}
                  fontWeight={fontWeight.medium}
                >
                  {title}
                </Text>
                {count === null ? null : (
                  <Text
                    fontSize={fontSize.sm}
                    lineHeight={fontSize.sm}
                    color="muted-foreground"
                    numberOfLines={1}
                    ml="auto"
                    shrink={1}
                  >
                    {count}
                  </Text>
                )}
              </XStack>
            ),
          }}
          borderBottomLeftRadius={0}
          borderBottomRightRadius={0}
        />
        <SwitchRow
          label={t("settings.eet.log.sync.label")}
          description={t(
            sync.value
              ? "settings.eet.log.sync.on"
              : "settings.eet.log.sync.off"
          )}
          checked={sync.value}
          disabled={sync.saving}
          onCheckedChange={(checked) => {
            void sync.choose(checked)
          }}
        />
      </SettingsTileList>
    </Section>
  )
}
