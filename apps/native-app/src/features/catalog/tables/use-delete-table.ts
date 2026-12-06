import { deleteTable } from "@payky/core/modules/table/table-actions"
import type { TableId } from "@payky/core/modules/table/table-types"
import { useConfirm } from "../../../hooks/use-confirm.ts"
import { useRunToast } from "../../../hooks/use-run-toast.ts"
import { useToast } from "../../../hooks/use-toast.ts"
import { useTranslation } from "../../../hooks/use-translation.ts"

/**
 * Deletes a table once confirmed, as its form and the plan editor both do;
 * resolves `true` once it is deleted. Not `useConfirmedRun`: `deleteTable`
 * returns a domain Result, refusing while an open bill still sits on the
 * table (which would strand that bill with no tile in the POS floor view).
 */
export function useDeleteTable(): (table: {
  readonly id: TableId
  readonly name: string
}) => Promise<boolean> {
  const { t } = useTranslation()
  const runToast = useRunToast()
  const confirm = useConfirm()
  const toast = useToast()

  return async (table) => {
    const confirmed = await confirm({
      title: t("catalog.tables.delete.confirm.title", { name: table.name }),
      description: t("catalog.tables.delete.confirm.description", {
        name: table.name,
      }),
      confirmLabel: t("catalog.tables.delete.confirm.confirm"),
      cancelLabel: t("catalog.tables.delete.confirm.cancel"),
      variant: "destructive",
    })
    if (!confirmed) return false

    let deleted = false
    const ran = await runToast(async (run) => {
      const result = await run(deleteTable(table.id))
      if (!result.ok) {
        // Toasted here: the message needs the table's name, and `runToast`
        // takes a bare key.
        toast.error(
          t("catalog.tables.delete.hasOpenBills", { name: table.name })
        )
        return
      }
      deleted = true
    })
    return ran && deleted
  }
}
