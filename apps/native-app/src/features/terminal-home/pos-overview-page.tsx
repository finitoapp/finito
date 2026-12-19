import {
  type BillWithStats,
  buildBillRows,
  groupBillRowsByTableId,
  isEmptyBill,
  sumBillRows,
} from "@payky/app-shared/pos-overview"
import type { AreaRow } from "@payky/core/modules/area/area"
import {
  areaElementsQuery,
  areasQuery,
} from "@payky/core/modules/area/area-queries"
import type { AreaId } from "@payky/core/modules/area/area-types"
import { openBillsQuery } from "@payky/core/modules/bill/bill-queries"
import { reservationsBetweenQuery } from "@payky/core/modules/reservation/reservation-queries"
import {
  decodeReservations,
  nextReservationByTable,
} from "@payky/core/modules/reservation/reservation-utils"
import { TimestampMsSchema } from "@payky/core/modules/shared/schema"
import type { TableRow } from "@payky/core/modules/table/table"
import { tablesQuery } from "@payky/core/modules/table/table-queries"
import type { TableId } from "@payky/core/modules/table/table-types"
import { addDays, startOfDay } from "date-fns"
import { router } from "expo-router"
import { atom, useAtom, useAtomValue } from "jotai"
import Plus from "lucide-react-native/icons/plus"
import Receipt from "lucide-react-native/icons/receipt"
import { type ReactNode, useEffect, useMemo, useState } from "react"
import { ScrollView, useWindowDimensions } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"
import { Text, View, XStack, YStack } from "tamagui"
import { reservationOwnerAtom } from "../../atoms/reservation.ts"
import { EmptyState } from "../../components/empty-state.tsx"
import {
  menuSidebarMinWidth,
  menuSidebarWidth,
} from "../../components/menu-nav.tsx"
import { screenPaddingX } from "../../components/screen.tsx"
import { Section } from "../../components/section.tsx"
import { Button } from "../../components/ui/button.tsx"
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
import { control, edgeWidth, fontSize, fontWeight } from "../../theme/tokens.ts"
import type { TableSection } from "../shared/table-sections.ts"
import { OpenBillList } from "./open-bill-list.tsx"
import {
  type AreaFilter,
  AreaFilterSchema,
  planSection,
  salesAreas,
  type TablesView,
  TablesViewSchema,
} from "./sales-areas.ts"
import { SalesPlan, TablesViewSwitch } from "./sales-plan.tsx"
import {
  type TableDetailsProps,
  TablePanel,
  TableSheet,
  tablePanelWidth,
} from "./table-details.tsx"
import {
  cachedTableDisplay,
  displayClock,
  SALES_CLOCK_MS,
  type TableDisplay,
} from "./table-display.ts"
import { TableTile } from "./table-tile.tsx"
import { type TableActions, useTableActions } from "./use-table-actions.ts"

/** Per-device view state, as the table filter it replaced (navigation/0016). */
const areaFilterAtom = viewStateAtom<AreaFilter>(
  "payky.posAreaFilter",
  AreaFilterSchema,
  "all"
)

/** Grid or plan, one choice of the device's for every area (navigation/0018). */
const tablesViewAtom = viewStateAtom<TablesView>(
  "payky.posTablesView",
  TablesViewSchema,
  "grid"
)

/** A table without open bills: one array, so its derivation stays cheap. */
const noRows: ReadonlyArray<BillWithStats> = []

/** Read while reservations are off, so their owner neither loads nor syncs. */
const noReservationOwnerAtom = atom(null)

/**
 * The space between tiles, and a tile's least width before a column goes: a
 * phone's three columns down to 360 dp, a wide window's a little roomier, so
 * longer names show (six beside the panel on a 1280 tablet).
 */
const tileGap = 8
const minTileWidth = { phone: 100, wide: 120 } as const

/** Columns of tiles that fit `width`: three on a phone, more on a wide window. */
const gridColumns = (width: number, wide: boolean) =>
  Math.max(
    1,
    Math.floor(
      (width + tileGap) / (minTileWidth[wide ? "wide" : "phone"] + tileGap)
    )
  )

type AreaSection = TableSection<AreaRow, TableRow>

/**
 * Home's Sales mode (navigation/0016): the venue's open bills and tables.
 * With areas, chips pick everything, the bills on no table or one area;
 * everything is those bills as rows, then each area's tables, then the
 * tables in none. An account without tables sells from the bill list alone.
 * A phone keeps its summary and New bill in a bar on the bottom edge; a
 * wide window puts them in the header and shows the table pressed in a
 * panel beside the grid. A tile names its table's next reservation today
 * while the account's reservations are on (reservation/0005). An area's
 * chip may show the area's plan instead of its grid (navigation/0018).
 */
export function PosOverviewPage() {
  const { t } = useTranslation()
  const locale = useLocale()
  const windowWidth = useWindowDimensions().width
  const wide = windowWidth >= menuSidebarMinWidth
  const insets = useSafeAreaInsets()
  // Home's SafeAreaView pads the screen's sides.
  const column = useColumnScroll(screenPaddingX)
  // ponytail: 30 s tick, as web — an expired invoice's "paying" state can
  // outlive `expiresAt` by up to that.
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), SALES_CLOCK_MS)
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
  const [storedFilter, setFilter] = useAtom(areaFilterAtom)
  const [tablesView, setTablesView] = useAtom(tablesViewAtom)
  // In numpad mode home has not read these: all in one round trip, with the
  // zones of the plan this device last showed.
  usePreloadEvoluQueries([
    tablesQuery,
    areasQuery,
    openBillsQuery,
    reservationsQuery,
    tablesView === "plan" &&
    storedFilter !== "all" &&
    storedFilter !== "noTable"
      ? areaElementsQuery(storedFilter)
      : null,
  ])
  const tables = useEvoluQuery(tablesQuery).data
  const areas = useEvoluQuery(areasQuery).data
  const openBills = useEvoluQuery(openBillsQuery).data
  const reservationRows = useOptionalEvoluQuery(reservationsQuery).data

  const reservations = useMemo(
    () => decodeReservations(reservationRows),
    [reservationRows]
  )
  const nextReservations = nextReservationByTable(reservations, now)
  const rows = useMemo(() => buildBillRows(openBills), [openBills])
  const rowsByTableId = useMemo(() => groupBillRowsByTableId(rows), [rows])
  const counted = rows.filter((row) => !isEmptyBill(row))
  const noTableRows = (rowsByTableId.get(null) ?? noRows).filter(
    (row) => !isEmptyBill(row)
  )
  // A table nothing on which moves with the clock keeps its display object,
  // so its memoised tile skips the tick, as web's free tiles did.
  const displays = new Map(
    tables.map((table) => {
      const tableRows = rowsByTableId.get(table.id) ?? noRows
      const nextReservation = nextReservations.get(table.id)
      return [
        table.id,
        cachedTableDisplay({
          table,
          rows: tableRows,
          now: displayClock(tableRows, nextReservation, now),
          nextReservation,
          t,
          locale,
        }),
      ]
    })
  )
  const occupiedOf = (of: ReadonlyArray<TableRow>) =>
    of.filter((table) => displays.get(table.id)?.tone !== "free").length
  const { sections, areaSections, filter, showChips } = salesAreas({
    areas,
    tables,
    stored: storedFilter,
  })
  // The tables drawn: a selection or a sheet of any other is let go.
  const actions = useTableActions(
    wide,
    new Set(sections.flatMap((section) => section.tables.map(({ id }) => id)))
  )
  const plan = planSection({ filter, sections })
  const showPlan = plan !== undefined && tablesView === "plan"
  const viewSwitch =
    plan === undefined ? null : (
      <TablesViewSwitch value={tablesView} onChange={setTablesView} />
    )
  const panel = wide && tables.length > 0

  const [gridWidth, setGridWidth] = useState(
    wide
      ? windowWidth -
          menuSidebarWidth -
          2 * screenPaddingX -
          (panel ? tablePanelWidth + 16 : 0)
      : windowWidth - 2 * screenPaddingX
  )
  const columns = gridColumns(gridWidth, wide)

  const detailsOf = (
    tableId: TableId | null
  ): TableDetailsProps | undefined => {
    const table = tables.find((each) => each.id === tableId)
    const display = tableId === null ? undefined : displays.get(tableId)
    if (table === undefined || display === undefined) return undefined
    return {
      display,
      rows: (rowsByTableId.get(table.id) ?? noRows).filter(
        (row) => !isEmptyBill(row)
      ),
      areaName: areas.find((area) => area.id === table.areaId)?.name,
      nextReservation: nextReservations.get(table.id),
      now,
      actions,
    }
  }

  const total = sumBillRows(counted)
  const summary =
    counted.length === 0
      ? t("home.pos.noTable.empty")
      : tables.length === 0
        ? t("home.sales.summary.bills", { bills: counted.length })
        : t("home.sales.summary.billsTables", {
            bills: counted.length,
            occupied: occupiedOf(tables),
            total: tables.length,
          })
  const totalLabel =
    total === undefined ? undefined : formatMoney(total, locale)
  const newBill = () => actions.newBill(null)

  const chips = showChips ? (
    <AreaChips
      value={filter}
      onChange={setFilter}
      noTableCount={noTableRows.length}
      areas={areaSections.flatMap((section) =>
        section.area === null
          ? []
          : [
              {
                id: section.area.id,
                name: section.area.name,
                occupied: occupiedOf(section.tables),
                total: section.tables.length,
              },
            ]
      )}
    />
  ) : null

  /**
   * An area's tables as a grid; its plan takes the whole space instead
   * (`showPlan`).
   */
  const areaContent = (section: AreaSection) => (
    <TableGrid
      tables={section.tables}
      displays={displays}
      columns={columns}
      selectedTableId={actions.selectedTableId}
      actions={actions}
    />
  )

  const billList = (title: string | undefined) => (
    <OpenBillList
      title={title}
      rows={noTableRows}
      now={now}
      avatars={title === undefined}
      onOpen={actions.openBill}
    />
  )

  const content: ReactNode =
    tables.length === 0 ? (
      <YStack gap={8}>
        {noTableRows.length > 0 ? (
          billList(undefined)
        ) : (
          <EmptyState
            icon={Receipt}
            title={t("home.sales.empty.title")}
            description={t("home.sales.empty.description")}
          />
        )}
        <AddTablesLink />
      </YStack>
    ) : filter === "noTable" ? (
      noTableRows.length > 0 ? (
        billList(undefined)
      ) : (
        <EmptyState
          icon={Receipt}
          title={t("home.sales.noTable.emptyTitle")}
          description={t("home.sales.noTable.emptyDescription")}
        />
      )
    ) : (
      <>
        {filter === "all" && noTableRows.length > 0
          ? billList(t("bill.table.dialog.none"))
          : null}
        {sections.map((section) => (
          <Section
            key={section.area?.id ?? "none"}
            title={
              section.area?.name ??
              (showChips ? t("home.sales.area.noArea") : undefined)
            }
            action={
              <Text
                fontSize={fontSize.xs}
                lineHeight={fontSize.xs}
                color="muted-foreground"
              >
                {t("home.sales.area.occupancy", {
                  occupied: occupiedOf(section.tables),
                  total: section.tables.length,
                })}
              </Text>
            }
          >
            {areaContent(section)}
          </Section>
        ))}
      </>
    )

  return (
    <YStack flex={1}>
      {wide ? (
        <XStack items="center" gap={12} mb={12}>
          <View flex={1} minW={0}>
            {chips}
          </View>
          {viewSwitch}
          <YStack items="flex-end" shrink={0}>
            <Text
              fontSize={fontSize.xs}
              lineHeight={fontSize.xs}
              color="muted-foreground"
            >
              {summary}
            </Text>
            {totalLabel === undefined ? null : (
              <Text
                fontSize={fontSize.base}
                lineHeight={fontSize.base}
                fontWeight={fontWeight.bold}
                fontVariant={["tabular-nums"]}
              >
                {totalLabel}
              </Text>
            )}
          </YStack>
          <Button
            size="lg"
            iconStart={Plus}
            label={t("tables.tile.newBill")}
            onPress={newBill}
          />
        </XStack>
      ) : chips === null ? null : (
        <XStack items="center" gap={8} mb={12}>
          <View flex={1} minW={0}>
            {chips}
          </View>
          {viewSwitch}
        </XStack>
      )}
      <XStack flex={1} gap={16} pb={wide ? 16 + insets.bottom : 0}>
        {showPlan ? (
          <SalesPlan
            area={plan.area}
            tables={plan.tables}
            displays={displays}
            selectedTableId={actions.selectedTableId}
            actions={actions}
            wide={wide}
          />
        ) : (
          <ScrollView
            style={[{ flex: 1 }, panel ? null : column.style]}
            contentContainerStyle={{
              paddingHorizontal: panel ? 0 : column.padding,
              paddingBottom: 16,
            }}
          >
            <YStack
              gap={16}
              onLayout={(event) => setGridWidth(event.nativeEvent.layout.width)}
            >
              {content}
            </YStack>
          </ScrollView>
        )}
        {panel ? (
          <TablePanel details={detailsOf(actions.selectedTableId)} />
        ) : null}
      </XStack>
      {wide ? null : (
        <SalesBar
          summary={summary}
          total={totalLabel}
          bottomInset={insets.bottom}
          onNewBill={newBill}
        />
      )}
      <TableSheet
        details={detailsOf(actions.sheetTableId)}
        onClose={actions.closeSheet}
      />
    </YStack>
  )
}

/**
 * The area chips (navigation/0016): everything, the bills on no table with
 * how many there are, and each area with its occupied and all tables.
 */
function AreaChips({
  value,
  onChange,
  noTableCount,
  areas,
}: {
  readonly value: AreaFilter
  readonly onChange: (value: AreaFilter) => void
  readonly noTableCount: number
  readonly areas: ReadonlyArray<{
    readonly id: AreaId
    readonly name: string
    readonly occupied: number
    readonly total: number
  }>
}) {
  const { t } = useTranslation()
  const chips: ReadonlyArray<{
    readonly value: AreaFilter
    readonly label: string
    readonly count?: string
  }> = [
    { value: "all", label: t("home.pos.filter.all") },
    {
      value: "noTable",
      label: t("bill.table.dialog.none"),
      count: String(noTableCount),
    },
    ...areas.map((area) => ({
      value: area.id,
      label: area.name,
      count: `${area.occupied}/${area.total}`,
    })),
  ]
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0 }}
    >
      <ToggleGroup
        value={value}
        onValueChange={onChange}
        variant="outline"
        aria-label={t("home.sales.areas")}
      >
        {chips.map((chip) => (
          <ToggleGroupItem
            key={chip.value}
            value={chip.value}
            minH={control.md}
            px={16}
            aria-label={
              chip.count === undefined
                ? chip.label
                : `${chip.label} ${chip.count}`
            }
          >
            <XStack items="baseline" gap={6}>
              <Text
                numberOfLines={1}
                fontSize={fontSize.sm}
                lineHeight={fontSize.sm}
                fontWeight={
                  value === chip.value ? fontWeight.bold : fontWeight.medium
                }
                color={value === chip.value ? "background" : "color"}
              >
                {chip.label}
              </Text>
              {chip.count === undefined ? null : (
                <Text
                  fontSize={fontSize.xs}
                  lineHeight={fontSize.xs}
                  fontWeight={fontWeight.medium}
                  fontVariant={["tabular-nums"]}
                  color={
                    value === chip.value ? "background" : "muted-foreground"
                  }
                >
                  {chip.count}
                </Text>
              )}
            </XStack>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </ScrollView>
  )
}

/** Tables as tiles, `columns` to a row, each row as high as its tallest. */
function TableGrid({
  tables,
  displays,
  columns,
  selectedTableId,
  actions,
}: {
  readonly tables: ReadonlyArray<TableRow>
  readonly displays: ReadonlyMap<TableId, TableDisplay>
  readonly columns: number
  readonly selectedTableId: TableId | null
  readonly actions: Pick<TableActions, "press" | "longPress">
}) {
  return (
    <XStack flexWrap="wrap" mx={-tileGap / 2} my={-tileGap / 2}>
      {tables.map((table) => {
        const display = displays.get(table.id)
        if (display === undefined) return null
        return (
          <View key={table.id} w={`${100 / columns}%`} p={tileGap / 2}>
            <TableTile
              display={display}
              selected={selectedTableId === table.id}
              onPress={actions.press}
              onLongPress={actions.longPress}
            />
          </View>
        )
      })}
    </XStack>
  )
}

/**
 * A phone's foot (navigation/0016): how many bills are open on how many of
 * the tables and their total (none across currencies), and New bill, a
 * bill on no table, on the bottom edge as the menu's bar would be.
 */
function SalesBar({
  summary,
  total,
  bottomInset,
  onNewBill,
}: {
  readonly summary: string
  readonly total: string | undefined
  readonly bottomInset: number
  readonly onNewBill: () => void
}) {
  const { t } = useTranslation()
  return (
    <XStack
      items="center"
      justify="space-between"
      gap={12}
      mx={-screenPaddingX}
      px={16}
      pt={12}
      pb={12 + bottomInset}
      bg="nav-bar"
      borderTopWidth={edgeWidth}
      borderTopColor="border-subtle"
    >
      <YStack flex={1} minW={0}>
        <Text
          numberOfLines={1}
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          color="muted-foreground"
        >
          {summary}
        </Text>
        {total === undefined ? null : (
          <Text
            fontSize={fontSize.lg}
            lineHeight={fontSize.lg}
            fontWeight={fontWeight.bold}
            fontVariant={["tabular-nums"]}
          >
            {total}
          </Text>
        )}
      </YStack>
      <Button
        size="lg"
        iconStart={Plus}
        label={t("tables.tile.newBill")}
        onPress={onNewBill}
      />
    </XStack>
  )
}

/** An account without tables: a quiet way to add some. */
function AddTablesLink() {
  const { t } = useTranslation()
  return (
    <Text
      self="center"
      py={8}
      fontSize={fontSize.sm}
      lineHeight={fontSize.sm}
      fontWeight={fontWeight.medium}
      color="muted-foreground"
      textDecorationLine="underline"
      role="link"
      cursor="web:pointer"
      onPress={() => router.push("/settings/tables")}
    >
      {t("home.sales.addTables")}
    </Text>
  )
}
