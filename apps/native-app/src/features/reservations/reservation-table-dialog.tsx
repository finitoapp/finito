import type { ShardOwner } from "@evolu/common"
import { formatTime } from "@payky/app-shared/format-date"
import { reservationsBetweenQuery } from "@payky/core/modules/reservation/reservation-queries"
import type {
  Reservation,
  ReservationId,
} from "@payky/core/modules/reservation/reservation-types"
import {
  decodeReservations,
  tablesTakenDuring,
} from "@payky/core/modules/reservation/reservation-utils"
import type { TimestampMs } from "@payky/core/modules/shared/schema"
import type { TableRow } from "@payky/core/modules/table/table"
import type { TableId } from "@payky/core/modules/table/table-types"
import Ban from "lucide-react-native/icons/ban"
import { type ReactNode, Suspense } from "react"
import { Pressable } from "react-native"
import { Text, View, YStack } from "tamagui"
import { ListSkeleton } from "../../components/list-skeleton.tsx"
import { TableTileShell } from "../../components/table-tile-shell.tsx"
import { Card } from "../../components/ui/card.tsx"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import { useOptionalEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"

/** When the reservation being edited holds its table. */
interface During {
  readonly startAt: TimestampMs
  readonly endAt: TimestampMs
}

/**
 * The reservation's table, picked from tiles as the bill's
 * `AssignTableDialog` picks one: a two-column grid, each table with its
 * seats when known, and "No table" first for a booking (`allowNone`); a
 * block always holds one (reservation/0002). A table another reservation
 * holds `during` the times on the form is tinted and names it, and stays
 * pickable (reservation/0007).
 */
export function ReservationTableDialog({
  open,
  owner,
  tables,
  during,
  exceptId,
  selected,
  allowNone,
  onSelect,
  onClose,
}: {
  readonly open: boolean
  readonly owner: ShardOwner
  readonly tables: ReadonlyArray<TableRow>
  /** The form's times, `null` while they do not parse. */
  readonly during: During | null
  /** The reservation being edited, which takes no table from itself. */
  readonly exceptId: ReservationId | null
  readonly selected: TableId | null
  readonly allowNone: boolean
  readonly onSelect: (tableId: TableId | null) => void
  readonly onClose: () => void
}) {
  const { t } = useTranslation()

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      <DialogContent closeLabel={t("dialog.close")}>
        <DialogHeader>
          <DialogTitle>{t("reservations.table.label")}</DialogTitle>
        </DialogHeader>
        {open ? (
          <Suspense fallback={<ListSkeleton rows={2} />}>
            <TableTiles
              owner={owner}
              tables={tables}
              during={during}
              exceptId={exceptId}
              selected={selected}
              allowNone={allowNone}
              onPick={(tableId) => {
                onSelect(tableId)
                onClose()
              }}
            />
          </Suspense>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function TableTiles({
  owner,
  tables,
  during,
  exceptId,
  selected,
  allowNone,
  onPick: pick,
}: {
  readonly owner: ShardOwner
  readonly tables: ReadonlyArray<TableRow>
  readonly during: During | null
  readonly exceptId: ReservationId | null
  readonly selected: TableId | null
  readonly allowNone: boolean
  readonly onPick: (tableId: TableId | null) => void
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const rowsDuring = useOptionalEvoluQuery(
    during === null
      ? null
      : reservationsBetweenQuery(owner.id, during.startAt, during.endAt)
  ).data
  const taken =
    during === null
      ? new Map<TableId, Reservation>()
      : tablesTakenDuring(decodeReservations(rowsDuring), during, exceptId)
  const takenLine = (reservation: Reservation) =>
    t("reservations.table.taken", {
      name: reservation.name,
      time: `${formatTime(new Date(reservation.startAt), locale)}–${formatTime(new Date(reservation.endAt), locale)}`,
    })
  const tiles: ReadonlyArray<ReactNode> = [
    ...(allowNone
      ? [
          <NoTableTile
            key="none"
            selected={selected === null}
            onSelect={() => pick(null)}
          />,
        ]
      : []),
    ...tables.map((table) => {
      const holder = taken.get(table.id)
      return (
        <Pressable
          key={table.id}
          role="button"
          aria-selected={selected === table.id}
          onPress={() => pick(table.id)}
          style={{ flex: 1 }}
        >
          <TableTileShell
            inDialog
            // Grows with a taken line rather than from nothing, which
            // left that line cut off at the tile's least height.
            flexBasis="auto"
            name={table.name}
            subtitle={
              table.seatCount === null
                ? undefined
                : t("tables.seatCount", { value: table.seatCount })
            }
            // Taken reads apart from the chosen tile: the tint of a table
            // that needs a look.
            occupied={holder !== undefined}
            attention={holder !== undefined}
            selected={selected === table.id}
          >
            {holder === undefined ? null : (
              <Text
                numberOfLines={2}
                fontSize={fontSize.xs}
                lineHeight={fontSize.xs}
                color="muted-foreground"
              >
                {takenLine(holder)}
              </Text>
            )}
          </TableTileShell>
        </Pressable>
      )
    }),
  ]
  const rows = Array.from({ length: Math.ceil(tiles.length / 2) }, (_, row) =>
    tiles.slice(row * 2, row * 2 + 2)
  )

  return (
    <YStack gap={8}>
      {rows.map((row, rowIndex) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: rows are positional
        <View key={rowIndex} flexDirection="row" gap={8}>
          {row.map((tile, cellIndex) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: cells are positional
            <View key={cellIndex} flex={1}>
              {tile}
            </View>
          ))}
          {row.length === 1 ? <View flex={1} /> : null}
        </View>
      ))}
    </YStack>
  )
}

function NoTableTile({
  selected,
  onSelect,
}: {
  readonly selected: boolean
  readonly onSelect: () => void
}) {
  const { t } = useTranslation()
  return (
    <Pressable
      role="button"
      aria-selected={selected}
      onPress={onSelect}
      style={{ flex: 1 }}
    >
      <Card
        flex={1}
        flexBasis="auto"
        items="center"
        gap={8}
        p={16}
        bg={selected ? "accent" : "neutral-soft"}
      >
        <Icon icon={Ban} size={20} color="muted-foreground" />
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          fontWeight={fontWeight.medium}
        >
          {t("reservations.table.none")}
        </Text>
      </Card>
    </Pressable>
  )
}
