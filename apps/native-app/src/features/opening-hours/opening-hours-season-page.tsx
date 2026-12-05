import type { SharedOwner } from "@evolu/common"
import { optionalTextCodec } from "@payky/app-shared/inline-edit-codecs"
import {
  deleteOpeningHoursSeason,
  saveOpeningHoursSeason,
} from "@payky/core/modules/opening-hours/opening-hours-actions"
import {
  openingHoursQuery,
  openingHoursSeasonsQuery,
} from "@payky/core/modules/opening-hours/opening-hours-queries"
import type {
  OpeningHoursSeason,
  OpeningWeek,
} from "@payky/core/modules/opening-hours/opening-hours-types"
import { decodeOpeningHours } from "@payky/core/modules/opening-hours/opening-hours-utils"
import { Redirect, router, useLocalSearchParams } from "expo-router"
import { useAtomValue } from "jotai"
import Trash from "lucide-react-native/icons/trash"
import { useState } from "react"
import { z } from "zod"
import { accountAtom } from "../../atoms/account.ts"
import { openingHoursOwnerAtom } from "../../atoms/opening-hours.ts"
import { FadeHeader } from "../../components/fade-header.tsx"
import { NotFoundCard } from "../../components/not-found-card.tsx"
import { Screen } from "../../components/screen.tsx"
import { Section } from "../../components/section.tsx"
import { Button } from "../../components/ui/button.tsx"
import { Card, CardContent, CardFooter } from "../../components/ui/card.tsx"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "../../components/ui/field.tsx"
import { Input } from "../../components/ui/input.tsx"
import { useConfirmedRun } from "../../hooks/use-confirmed-run.ts"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { useFeatureEnabled } from "../../hooks/use-feature-enabled.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import {
  type DraftWeek,
  parseDraftWeek,
  parseRange,
} from "./opening-hours-form.ts"
import { DateRangeFields, WeekEditor } from "./week-editor.tsx"

/**
 * A season: a week that replaces the base week between two dates
 * (opening-hours/0002). `seasons/new` adds one, starting from the base week;
 * `seasons/<id>` edits or deletes it. Off, it sends the user back to Settings.
 */
export function OpeningHoursSeasonPage() {
  const { t } = useTranslation()
  const { seasonId } = useLocalSearchParams<{ seasonId?: string }>()
  const account = useAtomValue(accountAtom)
  if (!useFeatureEnabled("openingHoursEnabled"))
    return <Redirect href="/settings" />
  return (
    <Screen>
      <FadeHeader
        title={t(
          seasonId === undefined
            ? "settings.openingHours.season.new"
            : "settings.openingHours.season.edit"
        )}
      />
      <SeasonLoader key={account.id} seasonId={seasonId ?? null} />
    </Screen>
  )
}

function SeasonLoader({ seasonId }: { readonly seasonId: string | null }) {
  const owner = useAtomValue(openingHoursOwnerAtom)
  const hoursQuery = openingHoursQuery(owner.id)
  const seasonsQuery = openingHoursSeasonsQuery(owner.id)
  usePreloadEvoluQueries([hoursQuery, seasonsQuery])
  const openingHours = useEvoluQuery(hoursQuery).data
  const seasons = useEvoluQuery(seasonsQuery).data
  const data = decodeOpeningHours({ openingHours, seasons, exceptions: [] })
  if (seasonId === null)
    return <SeasonForm owner={owner} season={null} baseWeek={data.week} />
  const season = data.seasons.find((row) => row.id === seasonId)
  if (season === undefined)
    return <NotFoundCard messageKey="settings.openingHours.season.notFound" />
  return (
    <SeasonForm
      key={season.id}
      owner={owner}
      season={season}
      baseWeek={data.week}
    />
  )
}

function SeasonForm({
  owner,
  season,
  baseWeek,
}: {
  readonly owner: SharedOwner
  readonly season: OpeningHoursSeason | null
  readonly baseWeek: OpeningWeek
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const confirmedRun = useConfirmedRun()
  const [name, setName] = useState<string>(season?.name ?? "")
  const [validFrom, setValidFrom] = useState(season?.validFrom ?? null)
  const [validTo, setValidTo] = useState(season?.validTo ?? null)
  // A new season shows the base week until edited, as it arrives.
  const [week, setWeek] = useState<DraftWeek | null>(season?.week ?? null)
  const [pending, setPending] = useState(false)

  const decodedName = z.safeDecode(optionalTextCodec, name)
  const range = parseRange(validFrom, validTo)
  const parsedWeek = parseDraftWeek(week ?? baseWeek)

  const save = async () => {
    if (!decodedName.success || range === null || parsedWeek === null) return
    setPending(true)
    const saved = await runToast(async (run) => {
      await run.ok(
        saveOpeningHoursSeason({
          owner,
          ...(season === null ? {} : { id: season.id }),
          name: decodedName.data,
          validFrom: range.from,
          validTo: range.to,
          week: parsedWeek,
        })
      )
    })
    setPending(false)
    if (saved) router.back()
  }

  const remove = async (id: OpeningHoursSeason["id"]) => {
    const deleted = await confirmedRun(
      {
        title: t("settings.openingHours.season.delete.title"),
        description: t("settings.openingHours.season.delete.description"),
        confirmLabel: t("settings.openingHours.delete"),
        cancelLabel: t("settings.openingHours.cancel"),
        variant: "destructive",
      },
      deleteOpeningHoursSeason({ owner, id })
    )
    if (deleted) router.back()
  }

  return (
    <>
      <Card>
        <CardContent>
          <FieldGroup>
            <Field>
              <FieldLabel>{t("settings.openingHours.season.name")}</FieldLabel>
              <Input
                value={name}
                disabled={pending}
                placeholder={t("settings.openingHours.season.namePlaceholder")}
                invalid={!decodedName.success}
                onChangeText={setName}
              />
              <FieldDescription>
                {t("settings.openingHours.season.nameDescription")}
              </FieldDescription>
              <FieldError>
                {decodedName.success
                  ? undefined
                  : t("settings.openingHours.tooLong")}
              </FieldError>
            </Field>
            <DateRangeFields
              from={validFrom}
              to={validTo}
              disabled={pending}
              onFromChange={setValidFrom}
              onToChange={setValidTo}
            />
          </FieldGroup>
        </CardContent>
      </Card>
      <Section title={t("settings.openingHours.week.title")}>
        <Card>
          <CardContent>
            <WeekEditor
              value={week ?? baseWeek}
              disabled={pending}
              onChange={setWeek}
            />
          </CardContent>
          <CardFooter justify="flex-end">
            <Button
              label={t("settings.openingHours.save")}
              pending={pending}
              disabled={
                !decodedName.success || range === null || parsedWeek === null
              }
              onPress={() => void save()}
            />
          </CardFooter>
        </Card>
      </Section>
      {season === null ? null : (
        <Button
          label={t("settings.openingHours.season.delete")}
          iconStart={Trash}
          variant="ghost"
          labelColor="destructive"
          disabled={pending}
          onPress={() => void remove(season.id)}
        />
      )}
    </>
  )
}
