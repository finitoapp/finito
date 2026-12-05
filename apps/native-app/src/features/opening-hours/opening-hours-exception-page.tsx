import type { SharedOwner } from "@evolu/common"
import { optionalTextCodec } from "@payky/app-shared/inline-edit-codecs"
import {
  deleteOpeningHoursException,
  saveOpeningHoursException,
} from "@payky/core/modules/opening-hours/opening-hours-actions"
import { openingHoursExceptionsQuery } from "@payky/core/modules/opening-hours/opening-hours-queries"
import type { OpeningHoursException } from "@payky/core/modules/opening-hours/opening-hours-types"
import { decodeOpeningHours } from "@payky/core/modules/opening-hours/opening-hours-utils"
import type { DateString } from "@payky/core/modules/shared/schema"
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
import {
  ToggleGroup,
  ToggleGroupItem,
} from "../../components/ui/toggle-group.tsx"
import { useConfirmedRun } from "../../hooks/use-confirmed-run.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useFeatureEnabled } from "../../hooks/use-feature-enabled.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import {
  type DraftDay,
  newInterval,
  parseDraftDay,
  parseRange,
  today,
} from "./opening-hours-form.ts"
import { DateRangeFields, DayEditor } from "./week-editor.tsx"

/**
 * An exception: other hours, or closed, on every day of a date range
 * (opening-hours/0002), beating holidays, seasons and the week.
 * `exceptions/new` adds one for today; `exceptions/<id>` edits or deletes it.
 * Off, it sends the user back to Settings.
 */
export function OpeningHoursExceptionPage() {
  const { t } = useTranslation()
  const { exceptionId } = useLocalSearchParams<{ exceptionId?: string }>()
  const account = useAtomValue(accountAtom)
  if (!useFeatureEnabled("openingHoursEnabled"))
    return <Redirect href="/settings" />
  return (
    <Screen>
      <FadeHeader
        title={t(
          exceptionId === undefined
            ? "settings.openingHours.exception.new"
            : "settings.openingHours.exception.edit"
        )}
      />
      <ExceptionLoader key={account.id} exceptionId={exceptionId ?? null} />
    </Screen>
  )
}

function ExceptionLoader({
  exceptionId,
}: {
  readonly exceptionId: string | null
}) {
  const owner = useAtomValue(openingHoursOwnerAtom)
  const exceptions = useEvoluQuery(openingHoursExceptionsQuery(owner.id)).data
  if (exceptionId === null)
    return <ExceptionForm owner={owner} exception={null} />
  const exception = decodeOpeningHours({
    openingHours: [],
    seasons: [],
    exceptions,
  }).exceptions.find((row) => row.id === exceptionId)
  if (exception === undefined)
    return (
      <NotFoundCard messageKey="settings.openingHours.exception.notFound" />
    )
  return (
    <ExceptionForm key={exception.id} owner={owner} exception={exception} />
  )
}

type ExceptionMode = "closed" | "hours"

function ExceptionForm({
  owner,
  exception,
}: {
  readonly owner: SharedOwner
  readonly exception: OpeningHoursException | null
}) {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const confirmedRun = useConfirmedRun()
  const [dateFrom, setDateFrom] = useState<DateString | null>(
    exception?.dateFrom ?? today()
  )
  const [dateTo, setDateTo] = useState<DateString | null>(
    exception?.dateTo ?? today()
  )
  // A one-day exception by default: To follows From until it is picked.
  const [toPicked, setToPicked] = useState(
    exception !== null && exception.dateTo !== exception.dateFrom
  )
  const [mode, setMode] = useState<ExceptionMode>(
    exception === null || exception.intervals.length === 0 ? "closed" : "hours"
  )
  const [intervals, setIntervals] = useState<DraftDay>(
    exception?.intervals ?? []
  )
  const [note, setNote] = useState<string>(exception?.note ?? "")
  const [pending, setPending] = useState(false)

  const range = parseRange(dateFrom, dateTo)
  const parsedIntervals = parseDraftDay(mode === "closed" ? [] : intervals)
  const decodedNote = z.safeDecode(optionalTextCodec, note)
  const canSave = range !== null && parsedIntervals.ok && decodedNote.success

  const save = async () => {
    if (range === null || !parsedIntervals.ok || !decodedNote.success) return
    setPending(true)
    const saved = await runToast(async (run) => {
      await run.ok(
        saveOpeningHoursException({
          owner,
          ...(exception === null ? {} : { id: exception.id }),
          dateFrom: range.from,
          dateTo: range.to,
          intervals: parsedIntervals.value,
          note: decodedNote.data,
        })
      )
    })
    setPending(false)
    if (saved) router.back()
  }

  const remove = async (id: OpeningHoursException["id"]) => {
    const deleted = await confirmedRun(
      {
        title: t("settings.openingHours.exception.delete.title"),
        description: t("settings.openingHours.exception.delete.description"),
        confirmLabel: t("settings.openingHours.delete"),
        cancelLabel: t("settings.openingHours.cancel"),
        variant: "destructive",
      },
      deleteOpeningHoursException({ owner, id })
    )
    if (deleted) router.back()
  }

  return (
    <>
      <Card>
        <CardContent>
          <FieldGroup>
            <DateRangeFields
              from={dateFrom}
              to={dateTo}
              disabled={pending}
              onFromChange={(date) => {
                setDateFrom(date)
                if (!toPicked) setDateTo(date)
              }}
              onToChange={(date) => {
                setDateTo(date)
                setToPicked(true)
              }}
            />
            <ToggleGroup
              value={mode}
              variant="outline"
              columns={2}
              disabled={pending}
              aria-label={t("settings.openingHours.exception.mode")}
              onValueChange={(next) => {
                setMode(next)
                if (next === "hours" && intervals.length === 0)
                  setIntervals([newInterval([])])
              }}
            >
              <ToggleGroupItem value="closed">
                {t("settings.openingHours.closed")}
              </ToggleGroupItem>
              <ToggleGroupItem value="hours">
                {t("settings.openingHours.exception.otherHours")}
              </ToggleGroupItem>
            </ToggleGroup>
            {mode === "closed" ? null : (
              <DayEditor
                value={intervals}
                disabled={pending}
                onChange={setIntervals}
              />
            )}
            <Field>
              <FieldLabel>
                {t("settings.openingHours.exception.note")}
              </FieldLabel>
              <Input
                value={note}
                disabled={pending}
                placeholder={t(
                  "settings.openingHours.exception.notePlaceholder"
                )}
                invalid={!decodedNote.success}
                onChangeText={setNote}
              />
              <FieldDescription>
                {t("settings.openingHours.exception.noteDescription")}
              </FieldDescription>
              <FieldError>
                {decodedNote.success
                  ? undefined
                  : t("settings.openingHours.tooLong")}
              </FieldError>
            </Field>
          </FieldGroup>
        </CardContent>
        <CardFooter justify="flex-end">
          <Button
            label={t("settings.openingHours.save")}
            pending={pending}
            disabled={!canSave}
            onPress={() => void save()}
          />
        </CardFooter>
      </Card>
      {exception === null ? null : (
        <Button
          label={t("settings.openingHours.exception.delete")}
          iconStart={Trash}
          variant="ghost"
          labelColor="destructive"
          disabled={pending}
          onPress={() => void remove(exception.id)}
        />
      )}
    </>
  )
}
