import type { ShardOwner } from "@evolu/common"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import {
  optionalTextCodec,
  positiveIntegerCodec,
} from "@payky/app-shared/inline-edit-codecs"
import { useNow } from "@payky/app-shared/use-now"
import {
  deleteReservation,
  type ReservationEndsBeforeStartError,
  saveReservation,
} from "@payky/core/modules/reservation/reservation-actions"
import {
  reservationByIdQuery,
  reservationsBetweenQuery,
} from "@payky/core/modules/reservation/reservation-queries"
import {
  type Reservation,
  ReservationApprovalSchema,
  type ReservationBooking,
  ReservationId,
  type ReservationKind,
  type ReservationSource,
  ReservationVisitSchema,
} from "@payky/core/modules/reservation/reservation-types"
import {
  decodeReservation,
  decodeReservations,
  defaultReservationMinutes,
  type ReservationIssue,
  reservationIssues,
} from "@payky/core/modules/reservation/reservation-utils"
import { dateToDateString } from "@payky/core/modules/shared/date-string-utils"
import {
  NonEmptyString255Schema,
  type TimestampMs,
  TimestampMsSchema,
} from "@payky/core/modules/shared/schema"
import type { TableRow } from "@payky/core/modules/table/table"
import { tablesQuery } from "@payky/core/modules/table/table-queries"
import type { TableId } from "@payky/core/modules/table/table-types"
import { Redirect, router, useLocalSearchParams } from "expo-router"
import { useAtomValue } from "jotai"
import Table2 from "lucide-react-native/icons/table-2"
import Trash2 from "lucide-react-native/icons/trash-2"
import TriangleAlert from "lucide-react-native/icons/triangle-alert"
import { Suspense, useState } from "react"
import { View, XStack, YStack } from "tamagui"
import { z } from "zod"
import { reservationOwnerAtom } from "../../atoms/reservation.ts"
import { DateField, TimeField } from "../../components/date-time-field"
import { FadeHeader } from "../../components/fade-header.tsx"
import { InlineEditField } from "../../components/inline-edit-field.tsx"
import { NotFoundCard } from "../../components/not-found-card.tsx"
import { Screen, ScreenDialogFooter } from "../../components/screen.tsx"
import { Section } from "../../components/section.tsx"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "../../components/ui/alert.tsx"
import { Button } from "../../components/ui/button.tsx"
import { Card, CardContent, CardFooter } from "../../components/ui/card.tsx"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "../../components/ui/field.tsx"
import { Input } from "../../components/ui/input.tsx"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "../../components/ui/toggle-group.tsx"
import {
  useDetailDialog,
  useDetailDialogWidth,
} from "../../core/master-pane.ts"
import { useConfirmedRun } from "../../hooks/use-confirmed-run.ts"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { useFeatureEnabled } from "../../hooks/use-feature-enabled.ts"
import { useInlineChoice } from "../../hooks/use-inline-choice.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import {
  dayBounds,
  defaultStartAt,
  fromReservationTimes,
  type ReservationTimesDraft,
  reservationDurations,
  toReservationTimes,
} from "./reservation-day.ts"
import { approvalBadges, visitBadges } from "./reservation-status.ts"
import { ReservationTableDialog } from "./reservation-table-dialog.tsx"
import { useOpeningHours } from "./use-opening-hours.ts"
import { useReservationStatus } from "./use-reservation-status.ts"

const saveErrorKeys = {
  ReservationEndsBeforeStart: "reservations.endsBeforeStart",
} as const satisfies Record<
  ReservationEndsBeforeStartError["type"],
  TranslationKey
>

/** The sources staff choose from; `web` is only ever written by online booking. */
const sourceLabels = {
  phone: "reservations.source.phone",
  manual: "reservations.source.manual",
} as const satisfies Record<Exclude<ReservationSource, "web">, TranslationKey>

/** An optional e-mail: blank is none, anything else a valid address. */
const optionalEmailCodec = z.codec(
  z.string(),
  z.email().pipe(NonEmptyString255Schema).nullable(),
  {
    decode: (value) => (value.trim() === "" ? null : value.trim()),
    encode: (value) => value ?? "",
  }
)

/**
 * A new reservation, Finito only (reservation/0003): a booking or a block,
 * as `kind` says, on the table `tableId` names and from `startAt` (epoch
 * ms) when given, else from the next half hour today. Off, it sends the
 * user home.
 */
export function NewReservationPage() {
  const params = useLocalSearchParams<{
    kind?: string
    tableId?: string
    startAt?: string
  }>()
  const { t } = useTranslation()
  if (!useFeatureEnabled("reservationEnabled")) return <Redirect href="/" />
  const kind: ReservationKind = params.kind === "block" ? "block" : "booking"
  const startAt =
    TimestampMsSchema.safeParse(Number(params.startAt)).data ??
    defaultStartAt(dateToDateString(new Date()), new Date())
  return (
    <Screen>
      <FadeHeader
        title={t(
          kind === "block"
            ? "reservations.form.newBlock"
            : "reservations.form.new"
        )}
      />
      <NewReservation
        kind={kind}
        tableId={params.tableId ?? null}
        startAt={startAt}
      />
    </Screen>
  )
}

function NewReservation({
  kind,
  tableId,
  startAt,
}: {
  readonly kind: ReservationKind
  readonly tableId: string | null
  readonly startAt: TimestampMs
}) {
  const owner = useAtomValue(reservationOwnerAtom)
  const tables = useEvoluQuery(tablesQuery).data
  return (
    <ReservationForm
      owner={owner}
      tables={tables}
      reservation={null}
      initial={{
        kind,
        // Only a table that is there.
        tableId: tables.find((table) => table.id === tableId)?.id ?? null,
        times: fromReservationTimes({
          startAt,
          endAt: TimestampMsSchema.parse(
            startAt + defaultReservationMinutes * 60_000
          ),
        }),
      }}
    />
  )
}

/**
 * One reservation, Finito only (reservation/0003), from the Reservations
 * tab and beside it on a wide window (navigation/0002): what needs a look
 * about it, its details saved together, a booking's approval and visit,
 * each saved as it is picked, and Delete. Off, it sends the user home.
 */
export function ReservationPage() {
  const { reservationId } = useLocalSearchParams<{ reservationId: string }>()
  if (!useFeatureEnabled("reservationEnabled")) return <Redirect href="/" />
  const parsed = ReservationId.safeParse(reservationId)
  return parsed.success ? (
    <ReservationLoader id={parsed.data} />
  ) : (
    <ReservationNotFound />
  )
}

function ReservationNotFound() {
  const { t } = useTranslation()
  return (
    <Screen>
      <FadeHeader title={t("reservations.title")} />
      <NotFoundCard messageKey="reservations.notFound" />
    </Screen>
  )
}

function ReservationLoader({ id }: { readonly id: ReservationId }) {
  const owner = useAtomValue(reservationOwnerAtom)
  const byIdQuery = reservationByIdQuery(owner.id, id)
  usePreloadEvoluQueries([byIdQuery, tablesQuery])
  const [row] = useEvoluQuery(byIdQuery).data
  const tables = useEvoluQuery(tablesQuery).data
  const reservation = row === undefined ? null : decodeReservation(row)
  // A booking in a dialog: its form beside what needs a look and its status.
  const inDialog = useDetailDialog() !== null
  const sideBySide = inDialog && reservation?.kind === "booking"
  useDetailDialogWidth(sideBySide ? bookingDialogWidth : null)
  if (reservation === null) return <ReservationNotFound />
  const issues = (
    // Its own boundary: the day's reservations load after the row.
    <Suspense fallback={null}>
      <ReservationIssues
        owner={owner}
        reservation={reservation}
        tables={tables}
      />
    </Suspense>
  )
  const form = (
    <ReservationForm
      key={reservation.id}
      owner={owner}
      tables={tables}
      reservation={reservation}
      initial={{
        kind: reservation.kind,
        tableId: reservation.tableId,
        times: fromReservationTimes(reservation),
      }}
    />
  )
  const status =
    reservation.kind === "booking" ? (
      <BookingStatus booking={reservation} />
    ) : null
  return (
    <Screen>
      <FadeHeader title={reservation.name} />
      {sideBySide ? (
        <XStack gap={32} items="flex-start">
          <YStack flex={1} minW={0}>
            {form}
          </YStack>
          <YStack w={bookingSideWidth} shrink={0} gap={24}>
            {issues}
            {status}
          </YStack>
        </XStack>
      ) : (
        <>
          {issues}
          {form}
          {status}
        </>
      )}
      {/* In a dialog, Delete sits in its footer beside Save. */}
      {inDialog ? null : (
        <DeleteReservation owner={owner} reservation={reservation} />
      )}
    </Screen>
  )
}

/** A booking's dialog, its form beside its side column (navigation/0011). */
const bookingDialogWidth = 920

/** The side column of a booking's dialog: what needs a look and its status. */
const bookingSideWidth = 360

/**
 * What needs a look about the reservation as saved, among its day's
 * (reservation/0006); nothing when all is well.
 */
function ReservationIssues({
  owner,
  reservation,
  tables,
}: {
  readonly owner: ShardOwner
  readonly reservation: Reservation
  readonly tables: ReadonlyArray<TableRow>
}) {
  const { t } = useTranslation()
  const { from, to } = dayBounds(
    dateToDateString(new Date(reservation.startAt))
  )
  const dayQuery = reservationsBetweenQuery(owner.id, from, to)
  usePreloadEvoluQueries([dayQuery])
  // Before the day's read suspends, so the hours load with it.
  const openingHours = useOpeningHours()
  const reservations = decodeReservations(useEvoluQuery(dayQuery).data)
  const now = useNow([reservation.endAt]).getTime()
  const names = new Map(reservations.map((r) => [r.id, r.name]))
  const tableNames = new Map(tables.map((table) => [table.id, table.name]))
  const describe = (issue: ReservationIssue): string => {
    switch (issue.type) {
      case "overlap": {
        const [other] = issue.reservationIds.filter(
          (id) => id !== reservation.id
        )
        return t("reservations.issue.overlapWith", {
          table: tableNames.get(issue.tableId) ?? "",
          other: other === undefined ? "" : (names.get(other) ?? ""),
        })
      }
      case "tooManyGuests":
        return t("reservations.issue.tooManyGuests", {
          name: reservation.name,
          table: tableNames.get(issue.tableId) ?? "",
          partySize: issue.partySize,
          seatCount: issue.seatCount,
        })
      case "noTable":
        return t("reservations.issue.noTable", { name: reservation.name })
      case "outsideOpeningHours":
        return t("reservations.issue.outsideOpeningHours", {
          name: reservation.name,
        })
    }
  }
  const lines = reservationIssues({ reservations, tables, openingHours, now })
    .filter((issue) => issueReservationIds(issue).includes(reservation.id))
    .map(describe)
  if (lines.length === 0) return null
  return (
    <Alert variant="warning" icon={TriangleAlert}>
      <AlertTitle>{t("reservations.issues.title")}</AlertTitle>
      <AlertDescription>{lines}</AlertDescription>
    </Alert>
  )
}

const issueReservationIds = (
  issue: ReservationIssue
): ReadonlyArray<ReservationId> =>
  issue.type === "overlap" ? issue.reservationIds : [issue.reservationId]

interface FormInitial {
  readonly kind: ReservationKind
  readonly tableId: TableId | null
  readonly times: ReservationTimesDraft
}

/**
 * The details saved together: a booking's guest or a block's label (the
 * kind is the route's, chosen once, reservation/0002), the date, start and
 * length, the table, which a block needs, and a note. A new booking starts
 * approved and upcoming, as the staff entering it have taken it.
 */
function ReservationForm({
  owner,
  tables,
  reservation,
  initial,
}: {
  readonly owner: ShardOwner
  readonly tables: ReadonlyArray<TableRow>
  readonly reservation: Reservation | null
  readonly initial: FormInitial
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const runToast = useRunToast()
  const booking = reservation?.kind === "booking" ? reservation : null
  const [name, setName] = useState(reservation?.name ?? "")
  const [phone, setPhone] = useState(booking?.phone ?? "")
  const [email, setEmail] = useState(booking?.email ?? "")
  const [partySize, setPartySize] = useState(
    booking === null ? "" : String(booking.partySize)
  )
  const [source, setSource] = useState<ReservationSource>(
    booking?.source ?? "phone"
  )
  const [date, setDate] = useState(initial.times.date)
  const [time, setTime] = useState(initial.times.time)
  const [minutes, setMinutes] = useState(initial.times.minutes)
  const [tableId, setTableId] = useState(initial.tableId)
  const [note, setNote] = useState(reservation?.note ?? "")
  const [picking, setPicking] = useState(false)
  const [pending, setPending] = useState(false)
  // In a dialog its actions sit in the dialog's footer, not the card's.
  const inDialog = useDetailDialog() !== null

  const isBooking = initial.kind === "booking"
  const parsedName = NonEmptyString255Schema.safeParse(name)
  const parsedPhone = z.safeDecode(optionalTextCodec, phone)
  const parsedEmail = z.safeDecode(optionalEmailCodec, email)
  const parsedPartySize = z.safeDecode(positiveIntegerCodec, partySize)
  const parsedNote = z.safeDecode(optionalTextCodec, note)
  const times = toReservationTimes({ date, time, minutes })
  const tableMissing = !isBooking && tableId === null
  const canSave =
    parsedName.success &&
    parsedNote.success &&
    times !== null &&
    (isBooking
      ? parsedPhone.success && parsedEmail.success && parsedPartySize.success
      : tableId !== null)

  const save = async () => {
    if (!parsedName.success || !parsedNote.success || times === null) return
    const common = {
      owner,
      ...(reservation === null ? {} : { id: reservation.id }),
      ...times,
      name: parsedName.data,
      note: parsedNote.data,
    }
    const input = isBooking
      ? parsedPhone.success && parsedEmail.success && parsedPartySize.success
        ? {
            ...common,
            kind: "booking" as const,
            tableId,
            partySize: parsedPartySize.data,
            phone: parsedPhone.data,
            email: parsedEmail.data,
            source,
          }
        : null
      : tableId === null
        ? null
        : { ...common, kind: "block" as const, tableId }
    if (input === null) return
    setPending(true)
    const saved = await runToast(async (run) => {
      const result = await run(saveReservation(input))
      if (!result.ok) return saveErrorKeys[result.error.type]
    })
    setPending(false)
    if (saved) router.back()
  }

  const durations = reservationDurations.includes(minutes)
    ? reservationDurations
    : [...reservationDurations, minutes].sort((a, b) => a - b)
  const hours = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 })
  const table = tables.find((row) => row.id === tableId)

  const saveButton = (
    <Button
      label={t("reservations.save")}
      pending={pending}
      disabled={!canSave}
      onPress={() => void save()}
    />
  )

  return (
    <Card>
      <CardContent>
        <FieldGroup>
          <TextField
            label={t(
              isBooking ? "reservations.name.label" : "reservations.label.label"
            )}
            placeholder={t(
              isBooking
                ? "reservations.name.placeholder"
                : "reservations.label.placeholder"
            )}
            value={name}
            disabled={pending}
            error={
              name.trim() === "" || parsedName.success
                ? undefined
                : t("reservations.tooLong")
            }
            onChange={setName}
          />
          {isBooking ? (
            <>
              <TextField
                label={t("reservations.partySize.label")}
                value={partySize}
                disabled={pending}
                keyboardType="number-pad"
                error={
                  partySize.trim() === "" || parsedPartySize.success
                    ? undefined
                    : t("reservations.partySize.invalid")
                }
                onChange={setPartySize}
              />
              <TextField
                label={t("reservations.phone.label")}
                value={phone}
                disabled={pending}
                keyboardType="phone-pad"
                error={
                  parsedPhone.success ? undefined : t("reservations.tooLong")
                }
                onChange={setPhone}
              />
              <TextField
                label={t("reservations.email.label")}
                value={email}
                disabled={pending}
                keyboardType="email-address"
                error={
                  parsedEmail.success
                    ? undefined
                    : t("reservations.email.invalid")
                }
                onChange={setEmail}
              />
              <Field>
                <FieldLabel>{t("reservations.source.label")}</FieldLabel>
                <ToggleGroup
                  value={source}
                  variant="outline"
                  columns={2}
                  disabled={pending}
                  aria-label={t("reservations.source.label")}
                  onValueChange={setSource}
                >
                  {(["phone", "manual"] as const).map((value) => (
                    <ToggleGroupItem key={value} value={value}>
                      {t(sourceLabels[value])}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </Field>
            </>
          ) : null}
          <XStack gap={8}>
            <YStack flex={1} minW={0}>
              <Field>
                <FieldLabel>{t("reservations.date.label")}</FieldLabel>
                <DateField
                  value={date}
                  label={t("reservations.date.label")}
                  disabled={pending}
                  invalid={date === null}
                  onChange={setDate}
                />
              </Field>
            </YStack>
            <YStack flex={1} minW={0}>
              <Field>
                <FieldLabel>{t("reservations.start.label")}</FieldLabel>
                <TimeField
                  value={time}
                  label={t("reservations.start.label")}
                  disabled={pending}
                  invalid={time === null}
                  onChange={setTime}
                />
              </Field>
            </YStack>
          </XStack>
          <Field>
            <FieldLabel>{t("reservations.duration.label")}</FieldLabel>
            <ToggleGroup
              value={String(minutes)}
              variant="outline"
              columns={4}
              disabled={pending}
              aria-label={t("reservations.duration.label")}
              onValueChange={(next) => setMinutes(Number(next))}
            >
              {durations.map((value) => (
                <ToggleGroupItem key={value} value={String(value)}>
                  {t("reservations.duration.hours", {
                    value: hours.format(value / 60),
                  })}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Field>
          <Field>
            <FieldLabel>{t("reservations.table.label")}</FieldLabel>
            <Button
              variant="secondary"
              iconStart={Table2}
              justify="flex-start"
              disabled={pending}
              label={
                table?.name ??
                t(
                  isBooking
                    ? "reservations.table.none"
                    : "reservations.table.choose"
                )
              }
              onPress={() => setPicking(true)}
            />
            <FieldError>
              {tableMissing ? t("reservations.table.required") : undefined}
            </FieldError>
          </Field>
          <TextField
            label={t("reservations.note.label")}
            placeholder={t("reservations.note.placeholder")}
            value={note}
            disabled={pending}
            error={parsedNote.success ? undefined : t("reservations.tooLong")}
            onChange={setNote}
          />
        </FieldGroup>
      </CardContent>
      {inDialog ? (
        <ScreenDialogFooter>
          {reservation === null ? null : (
            <DeleteReservation owner={owner} reservation={reservation} />
          )}
          <View flex={1} />
          {saveButton}
        </ScreenDialogFooter>
      ) : (
        <CardFooter justify="flex-end">{saveButton}</CardFooter>
      )}
      <ReservationTableDialog
        open={picking}
        owner={owner}
        tables={tables}
        during={times}
        exceptId={reservation?.id ?? null}
        selected={tableId}
        allowNone={isBooking}
        onSelect={setTableId}
        onClose={() => setPicking(false)}
      />
    </Card>
  )
}

/** A labelled one-line field with what is wrong with it under it. */
function TextField({
  label,
  placeholder,
  value,
  disabled,
  keyboardType,
  error,
  onChange,
}: {
  readonly label: string
  readonly placeholder?: string
  readonly value: string
  readonly disabled: boolean
  readonly keyboardType?: "number-pad" | "phone-pad" | "email-address"
  /** Already translated; `undefined` while the value is fine. */
  readonly error: string | undefined
  readonly onChange: (value: string) => void
}) {
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <Input
        value={value}
        disabled={disabled}
        aria-label={label}
        placeholder={placeholder}
        keyboardType={keyboardType}
        autoCapitalize={keyboardType === "email-address" ? "none" : undefined}
        invalid={error !== undefined}
        onChangeText={onChange}
      />
      <FieldError>{error}</FieldError>
    </Field>
  )
}

/**
 * A booking's approval and visit (reservation/0002), each written as it is
 * picked, and why it was rejected or canceled.
 */
function BookingStatus({ booking }: { readonly booking: ReservationBooking }) {
  const { t } = useTranslation()
  const { setApproval, setVisit } = useReservationStatus()
  const closed =
    booking.approval === "rejected" || booking.approval === "canceled"
  const approval = useInlineChoice(booking.approval, (next) =>
    // A reason stays while the booking stays off, as for one rejected and
    // then canceled; approving it again drops it.
    setApproval(
      booking,
      next,
      next === "rejected" || next === "canceled" ? booking.statusReason : null
    )
  )
  const visit = useInlineChoice(booking.visit, (next) =>
    setVisit(booking, next)
  )
  return (
    <Section title={t("reservations.status.title")}>
      <Card>
        <CardContent>
          <FieldGroup>
            <StatusField
              label={t("reservations.status.approval")}
              value={approval.value}
              disabled={approval.saving}
              options={ReservationApprovalSchema.options}
              labels={approvalBadges}
              onChange={(next) => void approval.choose(next)}
            />
            <StatusField
              label={t("reservations.status.visit")}
              value={visit.value}
              disabled={visit.saving}
              options={ReservationVisitSchema.options}
              labels={visitBadges}
              onChange={(next) => void visit.choose(next)}
            />
            {closed ? (
              <InlineEditField
                key={booking.approval}
                label={t("reservations.reason.label")}
                placeholder={t("reservations.reason.placeholder")}
                defaultValue={booking.statusReason}
                codec={optionalTextCodec}
                errorKey="reservations.tooLong"
                onSave={(reason) =>
                  setApproval(booking, booking.approval, reason)
                }
              />
            ) : null}
          </FieldGroup>
        </CardContent>
      </Card>
    </Section>
  )
}

function StatusField<Value extends string>({
  label,
  value,
  disabled,
  options,
  labels,
  onChange,
}: {
  readonly label: string
  readonly value: Value
  readonly disabled: boolean
  readonly options: ReadonlyArray<Value>
  readonly labels: Readonly<
    Record<Value, { readonly labelKey: TranslationKey }>
  >
  readonly onChange: (value: Value) => void
}) {
  const { t } = useTranslation()
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <ToggleGroup
        value={value}
        variant="outline"
        columns={2}
        disabled={disabled}
        aria-label={label}
        onValueChange={onChange}
      >
        {options.map((option) => (
          <ToggleGroupItem key={option} value={option}>
            {t(labels[option].labelKey)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </Field>
  )
}

function DeleteReservation({
  owner,
  reservation,
}: {
  readonly owner: ShardOwner
  readonly reservation: Reservation
}) {
  const { t } = useTranslation()
  const confirmedRun = useConfirmedRun()
  const inDialog = useDetailDialog() !== null
  const remove = async () => {
    const deleted = await confirmedRun(
      {
        title: t("reservations.delete.confirm.title", {
          name: reservation.name,
        }),
        description: t("reservations.delete.confirm.description"),
        confirmLabel: t("reservations.delete"),
        cancelLabel: t("reservations.back"),
        variant: "destructive",
      },
      deleteReservation({ owner, id: reservation.id })
    )
    if (deleted) router.back()
  }
  return (
    <Button
      // A text button closing the screen (design/0005); a filled one in the
      // dialog's footer beside Save.
      variant={inDialog ? "destructive" : "ghost"}
      labelColor={inDialog ? undefined : "destructive"}
      iconStart={Trash2}
      label={t("reservations.delete")}
      onPress={() => void remove()}
    />
  )
}
