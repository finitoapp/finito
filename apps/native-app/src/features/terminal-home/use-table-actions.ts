import {
  type BillId,
  createRandomBillId,
} from "@payky/core/modules/bill/bill-types"
import type { TableId } from "@payky/core/modules/table/table-types"
import { router, useFocusEffect } from "expo-router"
import { useCallback, useRef, useState } from "react"
import { usePreloadBill } from "../shared/use-preload-bill.ts"
import { type TableDisplay, tablePressAction } from "./table-display.ts"

export interface TableActions {
  /** The table a wide window shows in its side panel. */
  readonly selectedTableId: TableId | null
  /** The table whose sheet a phone shows. */
  readonly sheetTableId: TableId | null
  readonly closeSheet: () => void
  /** A press on a table (`tablePressAction`); on a wide window it selects. */
  readonly press: (table: TableDisplay) => void
  /** A long press: the table's sheet, or its panel on a wide window. */
  readonly longPress: (table: TableDisplay) => void
  /** Opens an open bill, its screen's data loading as the press lands. */
  readonly openBill: (billId: BillId) => void
  /**
   * Starts a bill on `tableId` (`null` for none), or opens `reuse`, a
   * table's empty bill (navigation/0017).
   */
  readonly newBill: (tableId: TableId | null, reuse?: BillId) => void
}

/**
 * What a press on a table does on home's Sales mode (navigation/0016), for
 * the tables grid and a plan alike. A new bill's id is minted once per visit
 * of home and table, as web's `NewBillLink` mints it once per mounted link,
 * so taps before leaving open one bill. Web's home unmounts behind the bill
 * and mints anew on return; native's stays mounted under the stack, so it
 * mints anew once home loses focus — otherwise the next "New bill" reopened
 * the bill just charged. A ref, not state: only a press reads it, and a
 * state update on blur rendered every tile again while the bill's screen
 * was mounting. The sheet does close on blur (a no-op while none is open):
 * it is portalled to the root, so a scan opening a bill from under it left
 * it over the bill.
 *
 * A table selected, or sheeted, is let go once `shown` (the tables the page
 * draws) no longer holds it, as after a chip picks another area, and both
 * are once the layout switches between phone and wide window, so neither
 * comes back after a resize.
 */
export function useTableActions(
  wide: boolean,
  shown: ReadonlySet<TableId>
): TableActions {
  const [selectedTableId, setSelectedTableId] = useState<TableId | null>(null)
  const [sheetTableId, setSheetTableId] = useState<TableId | null>(null)
  const [layoutWide, setLayoutWide] = useState(wide)
  // React's state adjusted while rendering, not in an effect.
  if (layoutWide !== wide) {
    setLayoutWide(wide)
    setSelectedTableId(null)
    setSheetTableId(null)
  }
  if (selectedTableId !== null && !shown.has(selectedTableId))
    setSelectedTableId(null)
  if (sheetTableId !== null && !shown.has(sheetTableId)) setSheetTableId(null)
  const mintedRef = useRef(new Map<TableId | null, BillId>())
  useFocusEffect(
    useCallback(
      () => () => {
        mintedRef.current = new Map()
        setSheetTableId(null)
      },
      []
    )
  )
  const preloadBill = usePreloadBill()

  const openBill = (billId: BillId) => {
    setSheetTableId(null)
    preloadBill(billId)
    router.push({ pathname: "/bill", params: { billId } })
  }

  const newBill = (tableId: TableId | null, reuse?: BillId) => {
    if (reuse !== undefined) return openBill(reuse)
    setSheetTableId(null)
    const billId = mintedRef.current.get(tableId) ?? createRandomBillId()
    mintedRef.current.set(tableId, billId)
    preloadBill(billId)
    router.push({
      pathname: "/bill",
      params: tableId === null ? { billId } : { billId, tableId },
    })
  }

  const showDetails = (tableId: TableId) =>
    wide ? setSelectedTableId(tableId) : setSheetTableId(tableId)

  return {
    selectedTableId: wide ? selectedTableId : null,
    sheetTableId: wide ? null : sheetTableId,
    closeSheet: () => setSheetTableId(null),
    press: (table) => {
      if (wide) return setSelectedTableId(table.tableId)
      const action = tablePressAction(table)
      switch (action.kind) {
        case "newBill":
          return newBill(action.tableId, action.billId)
        case "openBill":
          return openBill(action.billId)
        case "details":
          return showDetails(table.tableId)
      }
    },
    longPress: (table) => showDetails(table.tableId),
    openBill,
    newBill,
  }
}
