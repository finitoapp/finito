import type { UpdateValues } from "@evolu/common"
import { NonEmptyString255 } from "../shared/schema.ts"
import type { Table } from "./table.ts"

// Excludes 0/O and 1/I so a printed code can't be misread.
const TABLE_CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"
const TABLE_CODE_LENGTH = 8

/**
 * Generates a table's `code`. Not consumed by any feature yet — reserved for
 * a future QR code sticker that will let a scan resolve straight to this
 * table.
 */
export function generateTableCode(): NonEmptyString255 {
  let code = ""
  for (let i = 0; i < TABLE_CODE_LENGTH; i++) {
    const char =
      TABLE_CODE_ALPHABET[
        Math.floor(Math.random() * TABLE_CODE_ALPHABET.length)
      ]
    if (char === undefined) {
      throw new Error("Unreachable: index is always within alphabet bounds")
    }
    code += char
  }

  return NonEmptyString255(code)
}

/**
 * A change to a table as it is written, with what it implies on the plan: a
 * table moved to another area, or out of any, leaves its place on the old
 * plan (`planX`/`planY` null, catalog/0013), and a table given another shape
 * takes the new shape's default size (`planW`/`planH` null, catalog/0014),
 * unless the same change places or sizes it. `updateTable` and
 * `updateTables` write every change through it; the plan editor completes a
 * change with it before keeping its undo, so an undo restores what it drops.
 */
export const completeTableUpdate = (
  values: UpdateValues<Table>
): UpdateValues<Table> => ({
  ...values,
  ...(values.areaId === undefined
    ? {}
    : { planX: values.planX ?? null, planY: values.planY ?? null }),
  ...(values.shape === undefined
    ? {}
    : { planW: values.planW ?? null, planH: values.planH ?? null }),
})
