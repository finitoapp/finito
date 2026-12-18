import { formatTime } from "@payky/app-shared/format-date"
import { formatElapsed } from "@payky/app-shared/format-elapsed"
import { type BillWithStats, sumBillRows } from "@payky/app-shared/pos-overview"
import { lineQuantity } from "@payky/app-shared/unit-labels"
import { calculateBillLineSummaries } from "@payky/core/modules/bill-line/bill-line-utils"
import type { ReservationBooking } from "@payky/core/modules/reservation/reservation-types"
import CalendarClock from "lucide-react-native/icons/calendar-clock"
import Plus from "lucide-react-native/icons/plus"
import { ScrollView } from "react-native"
import { Text, XStack, YStack } from "tamagui"
import { EmptyState } from "../../components/empty-state.tsx"
import { Button } from "../../components/ui/button.tsx"
import { Card } from "../../components/ui/card.tsx"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { fontSize, fontWeight, rowRule } from "../../theme/tokens.ts"
import { OpenBillList } from "./open-bill-list.tsx"
import { reservationDetail, type TableDisplay } from "./table-display.ts"
import { detailColors } from "./table-tile.tsx"
import type { TableActions } from "./use-table-actions.ts"

/** One table and what it holds, for its sheet and its panel. */
export interface TableDetailsProps {
  readonly display: TableDisplay
  /** Its bills that occupy it (`display.billIds`), newest first. */
  readonly rows: ReadonlyArray<BillWithStats>
  readonly areaName: string | undefined
  readonly nextReservation: ReservationBooking | undefined
  readonly now: number
  readonly actions: Pick<TableActions, "openBill" | "newBill">
}

/** The panel's width beside the grid on a wide window (navigation/0016). */
export const tablePanelWidth = 360

/**
 * A phone's table sheet (navigation/0016), opened by a press on a table with
 * several bills or a long press on any: its bills as rows, their total, its
 * next reservation and a new bill at it.
 */
export function TableSheet({
  details,
  onClose,
}: {
  readonly details: TableDetailsProps | undefined
  readonly onClose: () => void
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  return (
    <Dialog
      open={details !== undefined}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      {details === undefined ? null : (
        <DialogContent closeLabel={t("dialog.close")}>
          <DialogHeader>
            <DialogTitle>{details.display.name}</DialogTitle>
            <DialogDescription>
              {subtitle(details, t, locale)}
            </DialogDescription>
          </DialogHeader>
          <TableDetailsBody {...details} preview={false} />
        </DialogContent>
      )}
    </Dialog>
  )
}

/**
 * A wide window's side panel (navigation/0016): the selected table, its
 * bills, a single bill's lines, and the buttons that open or start one.
 * Nothing is paid from here; the bill's screen pays.
 */
export function TablePanel({
  details,
}: {
  readonly details: TableDetailsProps | undefined
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  return (
    <Card w={tablePanelWidth} shrink={0} px={16} py={16} gap={12}>
      {details === undefined ? (
        <EmptyState
          title={t("home.sales.panel.emptyTitle")}
          description={t("home.sales.panel.emptyDescription")}
        />
      ) : (
        <>
          <YStack gap={2}>
            <Text
              role="heading"
              aria-level={2}
              numberOfLines={1}
              fontSize={fontSize.xl}
              lineHeight={fontSize.xl}
              fontWeight={fontWeight.bold}
            >
              {details.display.name}
            </Text>
            <Text
              fontSize={fontSize.sm}
              lineHeight={fontSize.sm}
              color="muted-foreground"
            >
              {subtitle(details, t, locale)}
            </Text>
          </YStack>
          <ScrollView style={{ flexGrow: 0, flexShrink: 1 }}>
            <TableDetailsBody {...details} preview />
          </ScrollView>
        </>
      )}
    </Card>
  )
}

type TFn = ReturnType<typeof useTranslation>["t"]

/**
 * Under the table's name: its area, then a free table's seats, a single
 * bill's name and when it opened, or how many pieces several bills hold and
 * since when the table is occupied.
 */
const subtitle = (
  { display, rows, areaName }: TableDetailsProps,
  t: TFn,
  locale: string
): string => {
  const [only, ...others] = rows
  // The earliest opened, as the tile's time open counts: bills numbered
  // offline on two devices need not be numbered in the order they opened.
  const since = (of: ReadonlyArray<BillWithStats>) =>
    formatTime(
      new Date(
        Math.min(...of.map(({ bill }) => new Date(bill.createdAt).getTime()))
      ),
      locale
    )
  const parts =
    only === undefined
      ? [
          t("tables.tile.free"),
          display.detailIcon === "seats" && display.detail !== undefined
            ? t("tables.seatCount", { value: display.detail })
            : undefined,
        ]
      : others.length === 0
        ? [
            only.bill.label ??
              t("bill.list.label", { number: only.bill.displayNumber }),
            t("home.sales.table.openedAt", { time: since([only]) }),
          ]
        : [
            t("tables.tile.itemCount", {
              value: rows.reduce((sum, { stats }) => sum + stats.itemCount, 0),
            }),
            t("home.sales.table.occupiedSince", { time: since(rows) }),
          ]
  return [areaName, ...parts].filter((part) => part !== undefined).join(" · ")
}

function TableDetailsBody({
  display,
  rows,
  nextReservation,
  now,
  actions,
  preview,
}: TableDetailsProps & {
  /** A single bill's lines, as the wide window's panel shows them. */
  readonly preview: boolean
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const [only, ...others] = rows
  const total = sumBillRows(rows)
  const reservation =
    nextReservation === undefined
      ? undefined
      : reservationDetail(nextReservation, now, t, locale)
  const newBill = () => actions.newBill(display.tableId, display.emptyBillId)
  return (
    <YStack gap={12}>
      {only !== undefined && others.length === 0 && preview ? (
        <BillPreview
          row={only}
          now={now}
          onOpen={() => actions.openBill(only.bill.id)}
        />
      ) : rows.length > 0 ? (
        <OpenBillList rows={rows} now={now} onOpen={actions.openBill} />
      ) : null}
      {rows.length > 1 && total !== undefined ? (
        <XStack items="baseline" justify="space-between" gap={12} px={4}>
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color="muted-foreground"
          >
            {t("home.sales.table.total")}
          </Text>
          <Text
            fontSize={fontSize.xl}
            lineHeight={fontSize.xl}
            fontWeight={fontWeight.bold}
            fontVariant={["tabular-nums"]}
          >
            {formatMoney(total, locale)}
          </Text>
        </XStack>
      ) : null}
      {reservation === undefined ? null : (
        <XStack items="center" gap={8} px={4}>
          <Icon
            icon={CalendarClock}
            size={16}
            color={detailColors[reservation.tone]}
          />
          <Text
            flex={1}
            minW={0}
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color={detailColors[reservation.tone]}
          >
            {reservation.accessibilityLabel}
          </Text>
        </XStack>
      )}
      <Button
        variant={rows.length === 0 ? "default" : "secondary"}
        size="lg"
        iconStart={Plus}
        label={t("home.sales.table.newBill")}
        onPress={newBill}
      />
    </YStack>
  )
}

/** A single bill's lines, pieces, time open and total, and the button that opens it. */
function BillPreview({
  row,
  now,
  onOpen,
}: {
  readonly row: BillWithStats
  readonly now: number
  readonly onOpen: () => void
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const lines = calculateBillLineSummaries(row.bill.lines, row.bill.items)
  const elapsed = formatElapsed(
    now - new Date(row.bill.createdAt).getTime(),
    locale
  )
  return (
    <YStack gap={12}>
      {lines.length === 0 ? null : (
        <Card py={0} gap={0}>
          {lines.map((line, index) => (
            <XStack
              key={line.id}
              gap={8}
              px={12}
              py={8}
              items="baseline"
              {...rowRule(index === 0)}
            >
              <Text
                minW={36}
                fontSize={fontSize.sm}
                lineHeight={fontSize.sm}
                color="muted-foreground"
                fontVariant={["tabular-nums"]}
              >
                {`${lineQuantity(line, t, locale)}${line.unit === null ? "×" : ""}`}
              </Text>
              <Text
                flex={1}
                minW={0}
                numberOfLines={1}
                fontSize={fontSize.sm}
                lineHeight={fontSize.sm}
              >
                {line.name}
              </Text>
              <Text
                fontSize={fontSize.sm}
                lineHeight={fontSize.sm}
                fontWeight={fontWeight.semibold}
                fontVariant={["tabular-nums"]}
              >
                {formatMoney(
                  { value: line.totalAmount, currency: line.currency },
                  locale
                )}
              </Text>
            </XStack>
          ))}
        </Card>
      )}
      <XStack items="baseline" justify="space-between" gap={12} px={4}>
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          color="muted-foreground"
        >
          {`${t("tables.tile.itemCount", { value: row.stats.itemCount })} · ${elapsed}`}
        </Text>
        <Text
          fontSize={fontSize.xl}
          lineHeight={fontSize.xl}
          fontWeight={fontWeight.bold}
          fontVariant={["tabular-nums"]}
        >
          {formatMoney(
            { value: row.stats.totalAmount, currency: row.bill.currency },
            locale
          )}
        </Text>
      </XStack>
      <Button
        size="lg"
        label={t("home.sales.table.openBill")}
        onPress={onOpen}
      />
    </YStack>
  )
}
