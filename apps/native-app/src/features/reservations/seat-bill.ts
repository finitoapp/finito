import type { OpenBillRow } from "@payky/core/modules/bill/bill-queries"
import type { BillId } from "@payky/core/modules/bill/bill-types"
import type { TableId } from "@payky/core/modules/table/table-types"

/**
 * The `/bill` params seating a booking opens (reservation/0005): none without
 * a table or when its table is gone, as Seat then only writes the visit; the
 * table's open bill opened first when it has one, which home's tile opens
 * too; else a new bill on the table, as the tile's "New bill" starts it. The
 * bill links nothing back to the reservation.
 */
export const seatBillParams = ({
  tableId,
  tables,
  openBills,
  newBillId,
}: {
  readonly tableId: TableId | null
  readonly tables: ReadonlyArray<{ readonly id: TableId }>
  readonly openBills: ReadonlyArray<
    Pick<OpenBillRow, "id" | "tableId" | "createdAt">
  >
  readonly newBillId: () => BillId
}):
  | { readonly billId: BillId }
  | { readonly billId: BillId; readonly tableId: TableId }
  | null => {
  if (tableId === null || !tables.some((table) => table.id === tableId))
    return null
  const [first] = openBills
    .filter((bill) => bill.tableId === tableId)
    .toSorted((a, b) => a.createdAt.localeCompare(b.createdAt))
  return first === undefined
    ? { billId: newBillId(), tableId }
    : { billId: first.id }
}
