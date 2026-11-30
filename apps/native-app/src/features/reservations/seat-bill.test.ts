import { DateIso } from "@evolu/common"
import { createRowId } from "@payky/core/modules/shared/evolu-utils"
import { describe, expect, test } from "vitest"
import { seatBillParams } from "./seat-bill.ts"

const terrace = createRowId<"Table">()
const bar = createRowId<"Table">()
const tables = [{ id: terrace }, { id: bar }]
const newBill = createRowId<"Bill">()

const openBill = (tableId: typeof terrace | null, createdAt: string) => ({
  id: createRowId<"Bill">(),
  tableId,
  createdAt: DateIso.orThrow(createdAt),
})

describe("seating a booking", () => {
  const seat = (
    tableId: typeof terrace | null,
    openBills: ReadonlyArray<ReturnType<typeof openBill>>
  ) => seatBillParams({ tableId, tables, openBills, newBillId: () => newBill })

  test("opens the table's open bill opened first, else a new bill on the table", () => {
    const first = openBill(terrace, "2026-12-01T17:00:00.000Z")
    const split = openBill(terrace, "2026-12-01T18:00:00.000Z")
    const elsewhere = openBill(bar, "2026-12-01T16:00:00.000Z")
    const quick = openBill(null, "2026-12-01T15:00:00.000Z")

    expect(seat(terrace, [split, elsewhere, first, quick])).toEqual({
      billId: first.id,
    })
    expect(seat(terrace, [elsewhere, quick])).toEqual({
      billId: newBill,
      tableId: terrace,
    })
  })

  test("opens no bill without a table, or when its table is gone", () => {
    expect(seat(null, [])).toBeNull()
    expect(seat(createRowId<"Table">(), [])).toBeNull()
  })
})
