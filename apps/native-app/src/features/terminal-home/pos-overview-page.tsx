import { formatTime } from "@payky/app-shared/format-date"
import { formatElapsed } from "@payky/app-shared/format-elapsed"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import {
  type BillWithStats,
  billPaymentState,
  buildBillRows,
  elapsedSeverity,
  groupBillRowsByTableId,
  matchesTableFilter,
  sumBillRows,
  type TableFilter,
  TableFilterSchema,
  tablePaymentState,
} from "@payky/app-shared/pos-overview"
import type { OpenBillRow } from "@payky/core/modules/bill/bill-queries"
import { openBillsQuery } from "@payky/core/modules/bill/bill-queries"
import {
  type BillId,
  createRandomBillId,
} from "@payky/core/modules/bill/bill-types"
import { reservationsBetweenQuery } from "@payky/core/modules/reservation/reservation-queries"
import type { ReservationBooking } from "@payky/core/modules/reservation/reservation-types"
import {
  decodeReservations,
  nextReservationByTable,
} from "@payky/core/modules/reservation/reservation-utils"
import { TimestampMsSchema } from "@payky/core/modules/shared/schema"
import type { TableRow } from "@payky/core/modules/table/table"
import { tablesQuery } from "@payky/core/modules/table/table-queries"
import type { TableId } from "@payky/core/modules/table/table-types"
import { addDays, startOfDay } from "date-fns"
import { router, useFocusEffect } from "expo-router"
import { atom, useAtom, useAtomValue } from "jotai"
import CalendarClock from "lucide-react-native/icons/calendar-clock"
import Plus from "lucide-react-native/icons/plus"
import Users from "lucide-react-native/icons/users"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { FlatList, Pressable, ScrollView, View } from "react-native"
import { Text, XStack, YStack } from "tamagui"
import { reservationOwnerAtom } from "../../atoms/reservation.ts"
import { screenPaddingX } from "../../components/screen.tsx"
import { TableTileShell } from "../../components/table-tile-shell.tsx"
import { Button } from "../../components/ui/button.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "../../components/ui/toggle-group.tsx"
import { useColumnScroll } from "../../components/web-column.tsx"
import {
  useEvoluQuery,
  useOptionalEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { useFeatureEnabled } from "../../hooks/use-feature-enabled.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { viewStateAtom } from "../../platform/view-state-atom.ts"
import {
  control,
  edge,
  fontSize,
  fontWeight,
  radius,
} from "../../theme/tokens.ts"
import { usePreloadBill } from "../shared/use-preload-bill.ts"

const tableFilterLabelKeys = {
  all: "home.pos.filter.all",
  occupied: "home.pos.filter.occupied",
  free: "home.pos.filter.free",
} as const satisfies Record<TableFilter, TranslationKey>

const elapsedColors = {
  normal: "muted-foreground",
  long: "warning",
  veryLong: "destructive",
} as const satisfies Record<ReturnType<typeof elapsedSeverity>, string>

type TFn = ReturnType<typeof useTranslation>["t"]

const billLabel = (bill: OpenBillRow, t: TFn) =>
  bill.label ?? t("bill.list.label", { number: bill.displayNumber })

/** Per-device view state under web's `localStorage` key, as web does. */
const tableFilterAtom = viewStateAtom<TableFilter>(
  "payky.posTableFilter",
  TableFilterSchema,
  "all"
)

/** Opens an open bill, its screen's data loading as the press lands. */
function useOpenBill(): (billId: BillId) => void {
  const preloadBill = usePreloadBill()
  return (billId) => {
    preloadBill(billId)
    router.push({ pathname: "/bill", params: { billId } })
  }
}

/**
 * The id is minted once per visit of home, as web's `NewBillLink` mints it
 * once per mounted link, so taps before leaving open one bill and a bill
 * left empty is reopened rather than abandoned. Web's home unmounts behind
 * the bill and mints anew on return; native's stays mounted under the
 * stack, so it mints anew once the home loses focus — otherwise the next
 * "New bill" reopened the bill just charged. A ref, not state: only the
 * press reads it, and a state update on blur rendered every table tile
 * again while the bill's screen was mounting.
 */
function useNewBill(tableId: TableId | undefined) {
  const billIdRef = useRef<BillId | null>(null)
  useFocusEffect(
    useCallback(
      () => () => {
        billIdRef.current = null
      },
      []
    )
  )
  const preloadBill = usePreloadBill()
  return () => {
    // Not `??=`, which React Compiler cannot compile.
    const billId = billIdRef.current ?? createRandomBillId()
    billIdRef.current = billId
    preloadBill(billId)
    router.push({
      pathname: "/bill",
      params: tableId === undefined ? { billId } : { billId, tableId },
    })
  }
}

/** A free table's rows: one array, so its tile's props stay equal. */
const noRows: ReadonlyArray<BillWithStats> = []

/** Read while reservations are off, so their owner neither loads nor syncs. */
const noReservationOwnerAtom = atom(null)

/**
 * Web's POS home screen, home's Sales mode (navigation/0004): floor
 * stats with a free/occupied filter, a "no table" strip that starts a quick
 * bill, and one tile per table. Finito's tile also names its table's next
 * reservation today while the account's reservations are on
 * (reservation/0005).
 */
export function PosOverviewPage() {
  // Home's SafeAreaView pads the screen's sides.
  const column = useColumnScroll(screenPaddingX)
  const { t } = useTranslation()
  const locale = useLocale()
  // ponytail: 30 s tick, as web — an expired invoice's "paying" state can
  // outlive `expiresAt` by up to that.
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [])
  const reservationsOn = useFeatureEnabled("reservationEnabled")
  const reservationOwner = useAtomValue(
    reservationsOn ? reservationOwnerAtom : noReservationOwnerAtom
  )
  // Today from its midnight, so the query stays one all day; the ones over
  // are left out below as `now` passes their end.
  const today = startOfDay(now)
  const reservationsQuery =
    reservationOwner === null
      ? null
      : reservationsBetweenQuery(
          reservationOwner.id,
          TimestampMsSchema.parse(today.getTime()),
          TimestampMsSchema.parse(addDays(today, 1).getTime())
        )
  // In numpad mode home has not read these: all in one round trip.
  usePreloadEvoluQueries([tablesQuery, openBillsQuery, reservationsQuery])
  const tables = useEvoluQuery(tablesQuery).data
  const openBills = useEvoluQuery(openBillsQuery).data
  const reservationRows = useOptionalEvoluQuery(reservationsQuery).data
  const [tableFilter, setTableFilter] = useAtom(tableFilterAtom)

  // Decoded once per change, so a tile's reservation keeps its identity
  // across the clock's ticks and the tile skips them.
  const reservations = useMemo(
    () => decodeReservations(reservationRows),
    [reservationRows]
  )
  const nextReservations = nextReservationByTable(reservations, now)
  const rows = useMemo(() => buildBillRows(openBills), [openBills])
  const rowsByTableId = useMemo(() => groupBillRowsByTableId(rows), [rows])
  const tiles = tables.map((table) => ({
    table,
    rows: rowsByTableId.get(table.id) ?? noRows,
  }))
  const occupiedCount = tiles.filter((tile) => tile.rows.length > 0).length
  const visibleTiles = tiles.filter((tile) =>
    matchesTableFilter(tableFilter, tile.rows.length > 0)
  )
  const floorTotal = sumBillRows(rows)

  return (
    <FlatList
      style={[{ flex: 1 }, column.style]}
      contentContainerStyle={{ paddingHorizontal: column.padding }}
      numColumns={2}
      data={visibleTiles}
      keyExtractor={(tile) => tile.table.id}
      ListHeaderComponent={
        <YStack gap={12} pb={8}>
          <XStack
            flexWrap="wrap"
            items="flex-end"
            justify="space-between"
            gap={12}
            px={4}
          >
            <XStack gap={24}>
              {tables.length > 0 && (
                <FloorStat
                  label={t("home.pos.stats.tables")}
                  value={`${occupiedCount} / ${tables.length}`}
                />
              )}
              <FloorStat
                label={t("home.pos.stats.bills")}
                value={rows.length}
              />
              {floorTotal !== undefined && (
                <FloorStat
                  label={t("home.pos.stats.total")}
                  value={formatMoney(floorTotal, locale)}
                />
              )}
            </XStack>
            {tables.length > 0 && (
              <ToggleGroup
                value={tableFilter}
                onValueChange={setTableFilter}
                variant="outline"
              >
                {TableFilterSchema.options.map((filter) => (
                  <ToggleGroupItem key={filter} value={filter} h={40} px={16}>
                    {t(tableFilterLabelKeys[filter])}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            )}
          </XStack>
          <NoTableStrip rows={rowsByTableId.get(null) ?? noRows} now={now} />
        </YStack>
      }
      ListEmptyComponent={
        tables.length === 0 ? (
          <Text
            px={4}
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color="muted-foreground"
          >
            {`${t("home.pos.noTables")} `}
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              fontWeight={fontWeight.medium}
              textDecorationLine="underline"
              role="link"
              cursor="web:pointer"
              onPress={() => router.push("/settings/tables")}
            >
              {t("home.pos.addTables")}
            </Text>
          </Text>
        ) : (
          <Text
            px={4}
            py={24}
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color="muted-foreground"
            text="center"
          >
            {t(
              tableFilter === "free"
                ? "home.pos.noneFree"
                : "home.pos.noneOccupied"
            )}
          </Text>
        )
      }
      renderItem={({ item }) => (
        <View style={{ width: "50%", padding: 4 }}>
          <TableTile
            table={item.table}
            rows={item.rows}
            // A free table shows no time: its tile skips the clock's ticks.
            now={item.rows.length > 0 ? now : 0}
            nextReservation={nextReservations.get(item.table.id)}
          />
        </View>
      )}
    />
  )
}

function FloorStat({
  label,
  value,
}: {
  readonly label: string
  readonly value: string | number
}) {
  return (
    <YStack>
      <Text
        fontSize={fontSize.xs}
        lineHeight={fontSize.xs}
        color="muted-foreground"
      >
        {label}
      </Text>
      <Text
        fontSize={fontSize.lg}
        lineHeight={fontSize.lg}
        fontWeight={fontWeight.semibold}
        fontVariant={["tabular-nums"]}
      >
        {value}
      </Text>
    </YStack>
  )
}

/** The open bills on no table, and the quick bill that starts another. */
function NoTableStrip({
  rows,
  now,
}: {
  readonly rows: ReadonlyArray<BillWithStats>
  readonly now: number
}) {
  const { t } = useTranslation()
  const newBill = useNewBill(undefined)

  return (
    <XStack
      testID="no-table-tile"
      items="center"
      gap={12}
      p={8}
      pl={16}
      rounded={radius.xl}
      bg="card"
      {...edge("block")}
    >
      <Text
        shrink={0}
        fontSize={fontSize.sm}
        lineHeight={fontSize.sm}
        fontWeight={fontWeight.semibold}
      >
        {t("bill.table.dialog.none")}
      </Text>
      <View style={{ flex: 1, minWidth: 0 }}>
        {rows.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <XStack gap={6}>
              {rows.map((row) => (
                <BillChip key={row.bill.id} {...row} now={now} />
              ))}
            </XStack>
          </ScrollView>
        ) : (
          <Text
            numberOfLines={1}
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color="muted-foreground"
          >
            {t("home.pos.noTable.empty")}
          </Text>
        )}
      </View>
      <Button
        size="lg"
        h={control.md}
        minH={control.md}
        shrink={0}
        iconStart={Plus}
        label={t("tables.tile.newBill")}
        onPress={newBill}
      />
    </XStack>
  )
}

/**
 * One table: its name, then on an occupied one the running total, how long it
 * has been open, the pieces and where payment stands. A free tile starts a
 * bill anywhere it is tapped and a tile with one bill opens it; with several,
 * each is a chip. The "+" starts another bill on the same table (a split check).
 * Under it, the table's next reservation today, muted while it waits for
 * approval.
 */
function TableTile({
  table,
  rows,
  now,
  nextReservation,
}: {
  readonly table: TableRow
  readonly rows: ReadonlyArray<BillWithStats>
  readonly now: number
  readonly nextReservation: ReservationBooking | undefined
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const newBill = useNewBill(table.id)
  const openBill = useOpenBill()
  const occupied = rows.length > 0
  const onlyBill = rows.length === 1 ? rows[0]?.bill : undefined
  const total = sumBillRows(rows)
  const elapsedMs =
    now -
    Math.min(...rows.map(({ bill }) => new Date(bill.createdAt).getTime()))
  const itemCount = rows.reduce((sum, { stats }) => sum + stats.itemCount, 0)
  const paymentState = tablePaymentState(rows, now)
  const reservationLine =
    nextReservation === undefined
      ? null
      : [
          formatTime(new Date(nextReservation.startAt), locale),
          nextReservation.name,
          nextReservation.partySize,
        ].join(" · ")
  const reservationColor =
    nextReservation?.approval === "pending" ? "muted-foreground" : "color"

  const tile = (
    <TableTileShell
      name={table.name}
      occupied={occupied}
      attention={paymentState !== undefined}
      // A minimum, not a fixed height: a row grows together when one tile
      // lists several bills.
      minH={96}
      justify="space-between"
      gap={8}
      icon={
        occupied ? (
          <Button
            variant="ghost"
            size="icon"
            m={-6}
            rounded={radius.full}
            fillColors={{ rest: "background-60", pressed: "background" }}
            iconStart={Plus}
            aria-label={t("tables.tile.newBill")}
            onPress={newBill}
          />
        ) : (
          <Icon icon={Plus} size={20} color="muted-foreground" />
        )
      }
    >
      {rows.length > 1 && (
        // flexShrink 0: React Native Web's ScrollView shrinks in a column
        // when the tile is short, down to a few pixels.
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0, flexShrink: 0 }}
        >
          <XStack gap={6}>
            {rows.map((row) => (
              <BillChip
                key={row.bill.id}
                {...row}
                now={now}
                showElapsed={false}
              />
            ))}
          </XStack>
        </ScrollView>
      )}
      <YStack gap={2}>
        {total !== undefined && (
          <Text
            fontSize={fontSize.xl}
            lineHeight={fontSize.xl}
            fontWeight={fontWeight.bold}
            fontVariant={["tabular-nums"]}
            numberOfLines={1}
          >
            {formatMoney(total, locale)}
          </Text>
        )}
        {occupied ? (
          <XStack gap={6} flexWrap="wrap" items="center">
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color={elapsedColors[elapsedSeverity(elapsedMs)]}
            >
              {formatElapsed(elapsedMs, locale)}
            </Text>
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color="muted-foreground"
            >
              {t("tables.tile.itemCount", { value: itemCount })}
            </Text>
            {paymentState !== undefined && (
              <Text
                rounded={radius.sm}
                bg="info-15"
                px={4}
                fontSize={fontSize.xs}
                lineHeight={fontSize.xs}
                fontWeight={fontWeight.semibold}
                color="info"
              >
                {t(`tables.tile.${paymentState}`)}
              </Text>
            )}
          </XStack>
        ) : (
          <XStack gap={6} items="center">
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color="muted-foreground"
            >
              {t("tables.tile.free")}
            </Text>
            {table.seatCount === null ? null : (
              <XStack
                gap={2}
                items="center"
                accessible
                aria-label={t("tables.seatCount", {
                  value: table.seatCount,
                })}
              >
                <Icon icon={Users} size={14} color="muted-foreground" />
                <Text
                  fontSize={fontSize.sm}
                  lineHeight={fontSize.sm}
                  color="muted-foreground"
                >
                  {table.seatCount}
                </Text>
              </XStack>
            )}
          </XStack>
        )}
        {reservationLine === null ? null : (
          <XStack gap={4} items="center">
            <Icon icon={CalendarClock} size={14} color={reservationColor} />
            <Text
              flex={1}
              minW={0}
              numberOfLines={1}
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color={reservationColor}
            >
              {reservationLine}
            </Text>
          </XStack>
        )}
      </YStack>
    </TableTileShell>
  )

  // A tile with several bills has no single target: its chips and "+" act.
  const onPress = !occupied
    ? newBill
    : onlyBill === undefined
      ? undefined
      : () => openBill(onlyBill.id)

  return (
    <View style={{ flexGrow: 1 }} testID="table-tile">
      {onPress === undefined ? (
        tile
      ) : (
        <Pressable
          role="button"
          aria-label={[
            onlyBill === undefined
              ? t("tables.tile.newBill")
              : billLabel(onlyBill, t),
            ...(reservationLine === null ? [] : [reservationLine]),
          ].join(", ")}
          onPress={onPress}
          style={{ flexGrow: 1 }}
        >
          {tile}
        </Pressable>
      )}
    </View>
  )
}

/**
 * One open bill as a chip: its total and, off a table, how long it has been
 * open, a dot while its payment is under way, and its label when it has one.
 */
function BillChip({
  bill,
  stats,
  now,
  showElapsed = true,
}: BillWithStats & {
  readonly now: number
  readonly showElapsed?: boolean
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const openBill = useOpenBill()
  const elapsedMs = now - new Date(bill.createdAt).getTime()
  const paymentState = billPaymentState(bill, now)

  return (
    <Pressable
      role="button"
      aria-label={billLabel(bill, t)}
      onPress={() => openBill(bill.id)}
      style={{ minHeight: control.md, justifyContent: "center" }}
    >
      <XStack
        items="center"
        gap={6}
        h={36}
        px={10}
        rounded={radius.lg}
        bg="background-70"
      >
        {paymentState !== undefined && (
          <YStack w={8} h={8} rounded={radius.full} bg="info-fill" />
        )}
        {bill.label !== null && (
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color="muted-foreground"
            numberOfLines={1}
            maxW={96}
          >
            {bill.label}
          </Text>
        )}
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          fontWeight={fontWeight.semibold}
          fontVariant={["tabular-nums"]}
        >
          {formatMoney(
            { value: stats.totalAmount, currency: bill.currency },
            locale
          )}
        </Text>
        {showElapsed && (
          <Text
            color={elapsedColors[elapsedSeverity(elapsedMs)]}
            fontSize={fontSize.xs}
            lineHeight={fontSize.xs}
            fontVariant={["tabular-nums"]}
          >
            {formatElapsed(elapsedMs, locale)}
          </Text>
        )}
      </XStack>
    </Pressable>
  )
}
