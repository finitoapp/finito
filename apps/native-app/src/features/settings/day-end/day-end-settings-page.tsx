import { setDayEndHour } from "@payky/core/modules/app-settings/app-settings-actions"
import { dayEndHours } from "@payky/core/modules/app-settings/app-settings-types"
import { FadeHeader } from "../../../components/fade-header.tsx"
import { Screen } from "../../../components/screen.tsx"
import { Section } from "../../../components/section.tsx"
import { Card, CardContent } from "../../../components/ui/card.tsx"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../../components/ui/select.tsx"
import { useDayEndHour } from "../../../hooks/use-day-end-hour.ts"
import { useInlineChoice } from "../../../hooks/use-inline-choice.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../../hooks/use-translation.ts"
import { dayEndLabel } from "./day-end-label.ts"

/**
 * The hour the business day ends at (settings/0014), saved the moment it is
 * picked. The footnote says what goes by it and what keeps calendar days.
 */
export function DayEndSettingsPage() {
  const { t } = useTranslation()
  const locale = useLocale()
  const runToast = useRunToast()
  const hour = useInlineChoice(useDayEndHour(), (next) =>
    runToast(async (run) => {
      await run.ok(setDayEndHour(next))
    })
  )
  const title = t("settings.dayEnd.title")

  return (
    <Screen>
      <FadeHeader title={title} />
      <Section
        footnote={[
          t("settings.dayEnd.description"),
          t("settings.dayEnd.calendarDays"),
        ]}
      >
        <Card>
          <CardContent>
            <Select
              value={String(hour.value)}
              disabled={hour.saving}
              onValueChange={(value) => {
                const next = dayEndHours.find((item) => String(item) === value)
                if (next !== undefined) void hour.choose(next)
              }}
              items={Object.fromEntries(
                dayEndHours.map((item) => [item, dayEndLabel(item, t, locale)])
              )}
            >
              <SelectTrigger fullWidth aria-label={title}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent title={title}>
                <SelectGroup>
                  {dayEndHours.map((item) => (
                    <SelectItem key={item} value={String(item)}>
                      {dayEndLabel(item, t, locale)}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </CardContent>
        </Card>
      </Section>
    </Screen>
  )
}
