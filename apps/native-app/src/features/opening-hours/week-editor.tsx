import { openingWeekdays } from "@payky/core/modules/opening-hours/opening-hours-types"
import type { DateString } from "@payky/core/modules/shared/schema"
import Plus from "lucide-react-native/icons/plus"
import X from "lucide-react-native/icons/x"
import { Text, XStack, YStack } from "tamagui"
import { DateField, TimeField } from "../../components/date-time-field"
import { Button } from "../../components/ui/button.tsx"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "../../components/ui/field.tsx"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { fontSize } from "../../theme/tokens.ts"
import {
  type DraftDay,
  type DraftWeek,
  dayErrorKeys,
  midnight,
  newInterval,
  parseDraftDay,
} from "./opening-hours-form.ts"

/** Monday 1 January 2024 plus `index` days, for the weekday's name. */
const weekdayName = (index: number, locale: string): string => {
  const name = new Intl.DateTimeFormat(locale, { weekday: "long" }).format(
    new Date(2024, 0, 1 + index)
  )
  return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1)
}

/*
 * The editors the opening hours screens share: a week, a day's intervals and
 * a date range.
 */

/**
 * The seven days from Monday, each with its intervals; the base week's and a
 * season's. Weekday names come from `Intl`, in the device's locale.
 */
export function WeekEditor({
  value,
  onChange,
  disabled = false,
}: {
  readonly value: DraftWeek
  readonly onChange: (week: DraftWeek) => void
  readonly disabled?: boolean
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  return (
    <FieldGroup>
      {openingWeekdays.map((day, index) => (
        <Field key={day}>
          <DayEditor
            label={weekdayName(index, locale)}
            value={value[day]}
            disabled={disabled}
            onChange={(next) => onChange({ ...value, [day]: next })}
          />
        </Field>
      ))}
      <FieldDescription>{t("settings.openingHours.midnight")}</FieldDescription>
    </FieldGroup>
  )
}

/**
 * One day's intervals, each an opening and a closing time, under a row with
 * the day's `label`, Closed while there are none, and Add hours; the day's
 * error under them. A closing `00:00` is the day's end, `24:00`
 * (`midnight`).
 */
export function DayEditor({
  label,
  value,
  onChange,
  disabled = false,
}: {
  /** Already translated: the weekday, inside a `Field`. */
  readonly label?: string
  readonly value: DraftDay
  readonly onChange: (day: DraftDay) => void
  readonly disabled?: boolean
}) {
  const { t } = useTranslation()
  const parsed = parseDraftDay(value)
  return (
    <YStack gap={8}>
      <XStack items="center" gap={8}>
        <XStack flex={1} minW={0} items="center" gap={8}>
          {label === undefined ? null : <FieldLabel>{label}</FieldLabel>}
          {value.length === 0 ? (
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color="muted-foreground"
            >
              {t("settings.openingHours.closed")}
            </Text>
          ) : null}
        </XStack>
        <Button
          size="sm"
          variant="secondary"
          iconStart={Plus}
          label={t("settings.openingHours.addInterval")}
          disabled={disabled}
          onPress={() => onChange([...value, newInterval(value)])}
        />
      </XStack>
      {value.map((interval, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: an interval has no identity but its place, and its fields hold no state
        <XStack key={index} gap={8} items="center">
          <YStack flex={1} minW={0}>
            <TimeField
              value={interval.opens}
              label={t("settings.openingHours.opens")}
              disabled={disabled}
              onChange={(opens) =>
                onChange(value.with(index, { ...interval, opens }))
              }
            />
          </YStack>
          <Text color="muted-foreground">–</Text>
          <YStack flex={1} minW={0}>
            <TimeField
              value={interval.closes === "24:00" ? midnight : interval.closes}
              label={t("settings.openingHours.closes")}
              disabled={disabled}
              onChange={(closes) =>
                onChange(
                  value.with(index, {
                    ...interval,
                    closes: closes === midnight ? "24:00" : closes,
                  })
                )
              }
            />
          </YStack>
          <Button
            size="icon"
            variant="ghost"
            iconStart={X}
            aria-label={t("settings.openingHours.removeInterval")}
            disabled={disabled}
            onPress={() =>
              onChange(value.filter((_, other) => other !== index))
            }
          />
        </XStack>
      ))}
      <FieldError>
        {parsed.ok ? undefined : t(dayErrorKeys[parsed.error])}
      </FieldError>
    </YStack>
  )
}

/** From and To side by side, with To's error when it comes first. */
export function DateRangeFields({
  from,
  to,
  disabled,
  onFromChange,
  onToChange,
}: {
  readonly from: DateString | null
  readonly to: DateString | null
  readonly disabled: boolean
  readonly onFromChange: (date: DateString | null) => void
  readonly onToChange: (date: DateString | null) => void
}) {
  const { t } = useTranslation()
  const backwards = from !== null && to !== null && to < from
  return (
    <YStack gap={8}>
      <XStack gap={12}>
        <Field flex={1} minW={0}>
          <FieldLabel>{t("settings.openingHours.from")}</FieldLabel>
          <DateField
            value={from}
            label={t("settings.openingHours.from")}
            disabled={disabled}
            onChange={onFromChange}
          />
        </Field>
        <Field flex={1} minW={0}>
          <FieldLabel>{t("settings.openingHours.to")}</FieldLabel>
          <DateField
            value={to}
            label={t("settings.openingHours.to")}
            disabled={disabled}
            invalid={backwards}
            onChange={onToChange}
          />
        </Field>
      </XStack>
      <FieldError>
        {backwards ? t("settings.openingHours.rangeBackwards") : undefined}
      </FieldError>
    </YStack>
  )
}
