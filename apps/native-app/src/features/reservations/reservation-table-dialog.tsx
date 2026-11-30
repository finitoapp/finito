import type { TableRow } from "@payky/core/modules/table/table"
import type { TableId } from "@payky/core/modules/table/table-types"
import Ban from "lucide-react-native/icons/ban"
import type { ReactNode } from "react"
import { Pressable } from "react-native"
import { Text, View, YStack } from "tamagui"
import { TableTileShell } from "../../components/table-tile-shell.tsx"
import { Card } from "../../components/ui/card.tsx"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import { useTranslation } from "../../hooks/use-translation.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"

/**
 * The reservation's table, picked from tiles as the bill's
 * `AssignTableDialog` picks one: a two-column grid, each table with its
 * seats when known, and "No table" first for a booking (`allowNone`); a
 * block always holds one (reservation/0002).
 */
export function ReservationTableDialog({
  open,
  tables,
  selected,
  allowNone,
  onSelect,
  onClose,
}: {
  readonly open: boolean
  readonly tables: ReadonlyArray<TableRow>
  readonly selected: TableId | null
  readonly allowNone: boolean
  readonly onSelect: (tableId: TableId | null) => void
  readonly onClose: () => void
}) {
  const { t } = useTranslation()
  const pick = (tableId: TableId | null) => {
    onSelect(tableId)
    onClose()
  }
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
    ...tables.map((table) => (
      <Pressable
        key={table.id}
        role="button"
        aria-selected={selected === table.id}
        onPress={() => pick(table.id)}
        style={{ flex: 1 }}
      >
        <TableTileShell
          inDialog
          name={table.name}
          subtitle={
            table.seatCount === null
              ? undefined
              : t("tables.seatCount", { value: table.seatCount })
          }
          occupied={false}
          selected={selected === table.id}
        >
          {null}
        </TableTileShell>
      </Pressable>
    )),
  ]
  const rows = Array.from({ length: Math.ceil(tiles.length / 2) }, (_, row) =>
    tiles.slice(row * 2, row * 2 + 2)
  )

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
      </DialogContent>
    </Dialog>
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
