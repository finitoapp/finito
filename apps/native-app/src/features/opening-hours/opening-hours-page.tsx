import type { SharedOwner } from "@evolu/common"
import { legalEntityQuery } from "@payky/core/modules/legal-entity/legal-entity-queries"
import type { CountryCode } from "@payky/core/modules/legal-entity/legal-entity-types"
import { saveOpeningHours } from "@payky/core/modules/opening-hours/opening-hours-actions"
import {
  openingHoursExceptionsQuery,
  openingHoursQuery,
  openingHoursSeasonsQuery,
} from "@payky/core/modules/opening-hours/opening-hours-queries"
import type { OpeningHoursData } from "@payky/core/modules/opening-hours/opening-hours-types"
import {
  type DayOpeningHours,
  decodeOpeningHours,
  openingHoursOn,
} from "@payky/core/modules/opening-hours/opening-hours-utils"
import { DateStringSchema } from "@payky/core/modules/shared/schema"
import { addDays, format, parseISO } from "date-fns"
import { Redirect } from "expo-router"
import { useAtomValue } from "jotai"
import Plus from "lucide-react-native/icons/plus"
import { useState } from "react"
import { Text, XStack, YStack } from "tamagui"
import { accountAtom } from "../../atoms/account.ts"
import { openingHoursOwnerAtom } from "../../atoms/opening-hours.ts"
import { FadeHeader } from "../../components/fade-header.tsx"
import { Screen } from "../../components/screen.tsx"
import { Section } from "../../components/section.tsx"
import { Button } from "../../components/ui/button.tsx"
import { Card, CardContent, CardFooter } from "../../components/ui/card.tsx"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select.tsx"
import { VerticalNavRow } from "../../components/vertical-nav.tsx"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { useFeatureEnabled } from "../../hooks/use-feature-enabled.ts"
import { useInlineChoice } from "../../hooks/use-inline-choice.ts"
import { useOpenDetail } from "../../hooks/use-open-detail.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"
import { formatIntervals } from "../shared/format-opening-intervals.ts"
import {
  type DraftWeek,
  formatDateRange,
  parseDraftWeek,
  today,
} from "./opening-hours-form.ts"
import { WeekEditor } from "./week-editor.tsx"

/**
 * The business's opening hours, Finito only, once the account's switch is
 * on (opening-hours/0004): the week, the public holidays it closes on, the
 * seasons and exceptions still to come, and the next two weeks as they
 * resolve (`openingHoursOn`). Written under the account's opening hours
 * owner (`openingHoursOwnerAtom`); off, it sends the user back to Settings.
 */
export function OpeningHoursPage() {
  const { t } = useTranslation()
  const account = useAtomValue(accountAtom)
  if (!useFeatureEnabled("openingHoursEnabled"))
    return <Redirect href="/settings" />
  return (
    <Screen>
      <FadeHeader title={t("settings.openingHours.title")} />
      <OpeningHoursSettings key={account.id} />
    </Screen>
  )
}

function OpeningHoursSettings() {
  const owner = useAtomValue(openingHoursOwnerAtom)
  const hoursQuery = openingHoursQuery(owner.id)
  const seasonsQuery = openingHoursSeasonsQuery(owner.id)
  const exceptionsQuery = openingHoursExceptionsQuery(owner.id)
  usePreloadEvoluQueries([
    hoursQuery,
    seasonsQuery,
    exceptionsQuery,
    legalEntityQuery,
  ])
  const openingHours = useEvoluQuery(hoursQuery).data
  const seasons = useEvoluQuery(seasonsQuery).data
  const exceptions = useEvoluQuery(exceptionsQuery).data
  const [legalEntity] = useEvoluQuery(legalEntityQuery).data
  const data = decodeOpeningHours({ openingHours, seasons, exceptions })
  // Preselected from the business's country until the row is saved.
  const country =
    openingHours.length === 0
      ? (legalEntity?.country ?? null)
      : data.publicHolidaysCountry
  return (
    <>
      <WeekCard owner={owner} saved={data.week} country={country} />
      <HolidaysCard owner={owner} data={data} country={country} />
      <SeasonsCard data={data} />
      <ExceptionsCard data={data} />
      <NextDaysCard data={data} />
    </>
  )
}

/**
 * The base week, saved whole with Save. It shows the saved week until it is
 * edited, so a week that syncs in after the screen opened (a second device)
 * is the one edited, never an empty one saved over it.
 */
function WeekCard({
  owner,
  saved,
  country,
}: {
  readonly owner: SharedOwner
  readonly saved: DraftWeek
  readonly country: CountryCode | null
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const [draft, setDraft] = useState<DraftWeek | null>(null)
  const [pending, setPending] = useState(false)
  const week = parseDraftWeek(draft ?? saved)

  const save = async () => {
    if (week === null) return
    setPending(true)
    await runToast(async (run) => {
      await run.ok(
        saveOpeningHours({ owner, week, publicHolidaysCountry: country })
      )
    })
    setPending(false)
  }

  return (
    <Section
      title={t("settings.openingHours.week.title")}
      footnote={t("settings.openingHours.week.description")}
    >
      <Card>
        <CardContent>
          <WeekEditor
            value={draft ?? saved}
            disabled={pending}
            onChange={setDraft}
          />
        </CardContent>
        <CardFooter justify="flex-end">
          <Button
            label={t("settings.openingHours.save")}
            pending={pending}
            disabled={week === null}
            onPress={() => void save()}
          />
        </CardFooter>
      </Card>
    </Section>
  )
}

type HolidayChoice = CountryCode | "none"

/** Written the moment it is chosen, beside the saved week. */
function HolidaysCard({
  owner,
  data,
  country,
}: {
  readonly owner: SharedOwner
  readonly data: OpeningHoursData
  readonly country: CountryCode | null
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const choice = useInlineChoice<HolidayChoice>(country ?? "none", (next) =>
    runToast(async (run) => {
      await run.ok(
        saveOpeningHours({
          owner,
          week: data.week,
          publicHolidaysCountry: next === "none" ? null : next,
        })
      )
    })
  )
  const items = {
    none: t("settings.openingHours.holidays.none"),
    CZ: t("country.cz"),
    SK: t("country.sk"),
  } satisfies Record<HolidayChoice, string>
  return (
    <Section
      title={t("settings.openingHours.holidays.title")}
      footnote={t("settings.openingHours.holidays.description")}
    >
      <Card>
        <CardContent>
          <Select
            value={choice.value}
            items={items}
            disabled={choice.saving}
            onValueChange={(next) => void choice.choose(next)}
          >
            <SelectTrigger
              fullWidth
              aria-label={t("settings.openingHours.holidays.title")}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent title={t("settings.openingHours.holidays.title")}>
              <SelectGroup>
                {(["none", "CZ", "SK"] as const).map((value) => (
                  <SelectItem key={value} value={value}>
                    {items[value]}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>
    </Section>
  )
}

/** A list row's title over its lines, as the settings rows draw text. */
function RowLabel({
  title,
  lines,
}: {
  readonly title: string
  readonly lines: ReadonlyArray<string>
}) {
  return (
    <YStack gap={2}>
      <Text
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        fontWeight={fontWeight.medium}
      >
        {title}
      </Text>
      {lines.map((line) => (
        <Text
          key={line}
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          color="muted-foreground"
        >
          {line}
        </Text>
      ))}
    </YStack>
  )
}

/** Seasons that have not ended; an ended one stays stored, unlisted. */
function SeasonsCard({ data }: { readonly data: OpeningHoursData }) {
  const { t } = useTranslation()
  const locale = useLocale()
  const openDetail = useOpenDetail()
  const from = today()
  const seasons = data.seasons.filter((season) => season.validTo >= from)
  return (
    <Section
      title={t("settings.openingHours.seasons.title")}
      footnote={t("settings.openingHours.seasons.description")}
    >
      <Card>
        {seasons.length === 0 ? null : (
          <YStack>
            {seasons.map((season, index) => {
              const title =
                season.name ?? t("settings.openingHours.season.unnamed")
              const range = formatDateRange(
                season.validFrom,
                season.validTo,
                locale
              )
              return (
                <VerticalNavRow
                  key={season.id}
                  item={{
                    kind: "link",
                    href: `/settings/opening-hours/seasons/${season.id}`,
                    accessibilityLabel: `${title}, ${range}`,
                    label: <RowLabel title={title} lines={[range]} />,
                  }}
                  first={index === 0}
                />
              )
            })}
          </YStack>
        )}
        <CardFooter>
          <Button
            variant="secondary"
            iconStart={Plus}
            label={t("settings.openingHours.seasons.add")}
            onPress={() => openDetail("/settings/opening-hours/seasons/new")}
          />
        </CardFooter>
      </Card>
    </Section>
  )
}

/** Exceptions that have not ended; an ended one stays stored, unlisted. */
function ExceptionsCard({ data }: { readonly data: OpeningHoursData }) {
  const { t } = useTranslation()
  const locale = useLocale()
  const openDetail = useOpenDetail()
  const from = today()
  const exceptions = data.exceptions.filter(
    (exception) => exception.dateTo >= from
  )
  return (
    <Section
      title={t("settings.openingHours.exceptions.title")}
      footnote={t("settings.openingHours.exceptions.description")}
    >
      <Card>
        {exceptions.length === 0 ? null : (
          <YStack>
            {exceptions.map((exception, index) => {
              const range = formatDateRange(
                exception.dateFrom,
                exception.dateTo,
                locale
              )
              const lines = [
                exception.intervals.length === 0
                  ? t("settings.openingHours.closed")
                  : formatIntervals(exception.intervals),
                ...(exception.note === null ? [] : [exception.note]),
              ]
              return (
                <VerticalNavRow
                  key={exception.id}
                  item={{
                    kind: "link",
                    href: `/settings/opening-hours/exceptions/${exception.id}`,
                    accessibilityLabel: [range, ...lines].join(", "),
                    label: <RowLabel title={range} lines={lines} />,
                  }}
                  first={index === 0}
                />
              )
            })}
          </YStack>
        )}
        <CardFooter>
          <Button
            variant="secondary"
            iconStart={Plus}
            label={t("settings.openingHours.exceptions.add")}
            onPress={() => openDetail("/settings/opening-hours/exceptions/new")}
          />
        </CardFooter>
      </Card>
    </Section>
  )
}

const sourceLabel = (
  day: DayOpeningHours,
  t: ReturnType<typeof useTranslation>["t"]
): string | null => {
  switch (day.source) {
    case "exception":
      return day.note === null
        ? t("settings.openingHours.source.exception")
        : t("settings.openingHours.source.exceptionNote", { note: day.note })
    case "publicHoliday":
      return t("settings.openingHours.source.holiday")
    case "season":
      return day.name ?? t("settings.openingHours.season.unnamed")
    case "week":
      return null
  }
}

/** The merchant's check that holidays, seasons and exceptions do what they expect. */
function NextDaysCard({ data }: { readonly data: OpeningHoursData }) {
  const { t } = useTranslation()
  const locale = useLocale()
  const dayFormat = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    month: "numeric",
  })
  const first = parseISO(today())
  const days = Array.from({ length: 14 }, (_, index) => {
    const date = addDays(first, index)
    const day = openingHoursOn(
      DateStringSchema.parse(format(date, "yyyy-MM-dd")),
      data
    )
    return { key: index, label: dayFormat.format(date), day }
  })
  return (
    <Section
      title={t("settings.openingHours.nextDays.title")}
      footnote={t("settings.openingHours.nextDays.description")}
    >
      <Card>
        <CardContent gap={12}>
          {days.map(({ key, label, day }) => {
            const source = sourceLabel(day, t)
            return (
              <XStack key={key} gap={12} items="flex-start">
                <Text
                  w={96}
                  fontSize={fontSize.sm}
                  lineHeight={fontSize.sm}
                  color="muted-foreground"
                >
                  {label}
                </Text>
                <YStack flex={1} minW={0} gap={2}>
                  <Text fontSize={fontSize.sm} lineHeight={fontSize.sm}>
                    {day.intervals.length === 0
                      ? t("settings.openingHours.closed")
                      : formatIntervals(day.intervals)}
                  </Text>
                  {source === null ? null : (
                    <Text
                      fontSize={fontSize.xs}
                      lineHeight={fontSize.xs}
                      color="muted-foreground"
                    >
                      {source}
                    </Text>
                  )}
                </YStack>
              </XStack>
            )
          })}
        </CardContent>
      </Card>
    </Section>
  )
}
