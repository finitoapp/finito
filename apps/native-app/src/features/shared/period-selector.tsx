import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import {
  type StatsSearch,
  statsPeriodKinds,
} from "@payky/app-shared/stats-search"
import type {
  StatsPeriod,
  StatsRange,
} from "@payky/core/modules/sales-stats/sales-stats-types"
import {
  businessDayOf,
  businessDayStart,
} from "@payky/core/modules/shared/business-day"
import { subMilliseconds } from "date-fns"
import { useState } from "react"
import { Text, XStack, YStack } from "tamagui"
import { z } from "zod"
import { Input } from "../../components/ui/input.tsx"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "../../components/ui/toggle-group.tsx"
import { useTranslation } from "../../hooks/use-translation.ts"

const periodLabelKeys = {
  today: "stats.period.today",
  yesterday: "stats.period.yesterday",
  last7Days: "stats.period.last7Days",
  monthToDate: "stats.period.monthToDate",
  custom: "stats.period.custom",
} satisfies Record<StatsPeriod["kind"], TranslationKey>

/**
 * A range for the caption under the period: whole days as dates, a to-date
 * range (it stops at the same time a week or month earlier) with its end time.
 * `dayEndHour` is the one the range was made with.
 */
export const formatStatsRange = (
  range: StatsRange,
  locale: string,
  dayEndHour = 0
) => {
  const from = new Date(range.fromIso)
  const to = new Date(range.toIso)
  const wholeDays = businessDayStart(to, dayEndHour).getTime() === to.getTime()
  const format = new Intl.DateTimeFormat(
    locale,
    wholeDays
      ? { dateStyle: "medium" }
      : { dateStyle: "medium", timeStyle: "short" }
  )
  // Hermes has no `Intl.DateTimeFormat.formatRange`: join the two ends.
  const start = format.format(from)
  const end = format.format(
    wholeDays ? businessDayOf(subMilliseconds(to, 1), dayEndHour) : to
  )
  return start === end ? start : `${start} – ${end}`
}

/**
 * Today / Yesterday / 7 days / Month / Custom, for the statistics and the
 * EET log. Custom takes two typed days
 * (`yyyy-mm-dd`, both inclusive, no limit on the span); a field applies once
 * it holds a real day.
 */
export function PeriodSelector({
  period,
  onChange,
}: {
  readonly period: StatsPeriod
  readonly onChange: (search: StatsSearch) => void
}) {
  const { t } = useTranslation()

  return (
    <YStack gap="3" aria-label={t("stats.period.label")}>
      <ToggleGroup
        value={period.kind}
        variant="outline"
        size="sm"
        spacing={1}
        columns={5}
        onValueChange={(kind) => {
          if (period.kind !== kind) onChange({ period: kind })
        }}
      >
        {statsPeriodKinds.map((kind) => (
          <ToggleGroupItem key={kind} value={kind}>
            {t(periodLabelKeys[kind])}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {period.kind === "custom" ? (
        <XStack gap="3">
          <YStack flex={1}>
            <DayField
              label={t("stats.period.from")}
              value={period.from}
              onDay={(from) =>
                onChange({ period: "custom", from, to: period.to })
              }
            />
          </YStack>
          <YStack flex={1}>
            <DayField
              label={t("stats.period.to")}
              value={period.to}
              onDay={(to) =>
                onChange({ period: "custom", from: period.from, to })
              }
            />
          </YStack>
        </XStack>
      ) : null}
    </YStack>
  )
}

function DayField({
  label,
  value,
  onDay,
}: {
  readonly label: string
  readonly value: string
  readonly onDay: (day: string) => void
}) {
  const [draft, setDraft] = useState(value)

  return (
    <YStack gap="1">
      <Text fontSize="xs" lineHeight="xs" color="muted-foreground">
        {label}
      </Text>
      <Input
        aria-label={label}
        value={draft}
        placeholder="yyyy-mm-dd"
        keyboardType="numbers-and-punctuation"
        maxLength={10}
        onChangeText={(next) => {
          setDraft(next)
          if (z.iso.date().safeParse(next).success) onDay(next)
        }}
      />
    </YStack>
  )
}
