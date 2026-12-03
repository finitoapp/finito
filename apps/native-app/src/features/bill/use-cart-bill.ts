import { cartWriteErrorKeys } from "@payky/app-shared/bill-checkout"
import {
  type CartLine,
  cartWriteDiscardAction,
  type DiscardCheckedLine,
  invertLine,
} from "@payky/app-shared/cart-lines"
import { askTaxRateAtom } from "@payky/app-shared/tax-rate-prompt"
import {
  type AddBillLineError,
  addCatalogItemToBill,
  appendGuardedBillLines,
  appendRemoveBillLine,
  assignBillToTable,
  createBillAtEnd,
  removeTableFromBill,
} from "@payky/core/modules/bill/bill-actions"
import { billByIdQuery } from "@payky/core/modules/bill/bill-queries"
import type { BillId } from "@payky/core/modules/bill/bill-types"
import type { BillLineSummary } from "@payky/core/modules/bill-line/bill-line-summary"
import { getBillLineSummaryUnitAmount } from "@payky/core/modules/bill-line/bill-line-utils"
import type { CatalogItemRow } from "@payky/core/modules/catalog-item/catalog-item"
import {
  getStaffDisplayName,
  isDiscountPrice,
  lacksVatRate,
} from "@payky/core/modules/catalog-item/catalog-item-utils"
import { itemsByBillIdQuery } from "@payky/core/modules/item/item-queries"
import { rateCatalogItemSellsAtOnBill } from "@payky/core/modules/item/item-utils"
import {
  type FiatCurrency,
  type Integer,
  PositiveNumber,
} from "@payky/core/modules/shared/schema"
import type { TableId } from "@payky/core/modules/table/table-types"
import { atom, useAtomValue, useSetAtom } from "jotai"
import { useRef, useState } from "react"
import { accountAtom } from "../../atoms/account.ts"
import { evoluAtom } from "../../atoms/evolu.ts"
import { nativeConsole } from "../../core/native-runtime.ts"
import { useRequirePermission } from "../../core/use-access.ts"
import { useAppRun } from "../../hooks/use-app-run.ts"
import { useLoadRatesAskedAtTheTill } from "../../hooks/use-asks-for-vat-rates.ts"
import { useToast } from "../../hooks/use-toast.ts"
import { useTranslation } from "../../hooks/use-translation.ts"

type CartHistoryEntry = ReadonlyArray<CartLine>

/**
 * Native counterpart of web's `useCartBill`, with its undo/redo stack over
 * the lines actually appended and its clear. It only issues mutations; the
 * visible cart is always the live line query.
 *
 * Every mutation runs through one promise chain so taps apply in tap order
 * (the bill-line ledger is append-only, so out-of-order appends are wrong) and
 * the item bricks never need to disable themselves mid-write: a button that
 * turns `disabled` between press and release swallows the tap.
 *
 * Whether a write is in flight is `isPending()` for a handler and
 * `pendingAtom` for the one control that shows it: as state it rendered the
 * whole cart twice more on every tap, once as the write started and once as
 * it ended.
 */
export function useCartBill({
  billId,
  currency,
  tableId,
  onTableSeedChange,
}: {
  readonly billId: BillId
  readonly currency: FiatCurrency
  /** Table to assign when the bill row is lazily created on the first line. */
  readonly tableId: TableId | null
  /**
   * Records a table picked before the bill row exists, so it still seeds the
   * row the first line creates.
   */
  readonly onTableSeedChange: (tableId: TableId | null) => void
}) {
  const appRun = useAppRun()
  const evolu = useAtomValue(evoluAtom)
  const { device } = useAtomValue(accountAtom)
  const toast = useToast()
  const { t } = useTranslation()
  const { require } = useRequirePermission()
  const loadRatesAsked = useLoadRatesAskedAtTheTill()
  const askTaxRate = useSetAtom(askTaxRateAtom)
  const findOrAskLineRate = async (catalogItem: CatalogItemRow) =>
    rateCatalogItemSellsAtOnBill(
      await evolu.loadQuery(itemsByBillIdQuery(billId)),
      catalogItem.id
    ) ??
    (await askTaxRate({
      title: t("taxRatePrompt.line.title"),
      description: t("taxRatePrompt.line.description", {
        name: getStaffDisplayName(catalogItem),
      }),
    }))
  const [pendingAtom] = useState(() => atom(false))
  const setPending = useSetAtom(pendingAtom)
  /**
   * The one place the cart checks `discard`, on the lines about to be written
   * (access/0012): a `remove` line or a discount.
   */
  const mayWrite = async (lines: ReadonlyArray<DiscardCheckedLine>) => {
    const action = cartWriteDiscardAction(lines)
    return action === null || (await require("discard", action))
  }
  // Refs, as web: an undo toast's action runs long after the render that
  // raised it, and a state snapshot there would pop the wrong entry. Every
  // write runs inside `runQueued`, so they change one operation at a time.
  const undoStackRef = useRef<ReadonlyArray<CartHistoryEntry>>([])
  const redoStackRef = useRef<ReadonlyArray<CartHistoryEntry>>([])
  const [canUndo, setCanUndo] = useState(false)
  const [canRedo, setCanRedo] = useState(false)
  const setStacks = (
    undoStack: ReadonlyArray<CartHistoryEntry>,
    redoStack: ReadonlyArray<CartHistoryEntry>
  ) => {
    undoStackRef.current = undoStack
    redoStackRef.current = redoStack
    setCanUndo(undoStack.length > 0)
    setCanRedo(redoStack.length > 0)
  }
  const record = (entry: CartHistoryEntry) =>
    setStacks([...undoStackRef.current, entry], [])
  /** As web's `showCartMutationErrorToast`, through `cartWriteErrorKeys`. */
  const reportFailure = (what: string, error: AddBillLineError) => {
    nativeConsole.error(what, error)
    toast.error(t(cartWriteErrorKeys[error.type]))
  }
  const queueRef = useRef<Promise<unknown>>(Promise.resolve())
  const pendingCountRef = useRef(0)
  // Several taps before the new bill's row is visible must create it once.
  const billCreationRef = useRef<Promise<void> | null>(null)

  /** Resolves `true` only when the operation applied; failures are reported here. */
  const runQueued = async (
    operation: () => Promise<boolean>
  ): Promise<boolean> => {
    pendingCountRef.current += 1
    setPending(true)

    // A throw is a defect (e.g. the bill row cannot be created): report it
    // like a failed Result instead of leaving a tap that silently did nothing.
    const guarded = async (): Promise<boolean> => {
      try {
        return await operation()
      } catch (error) {
        nativeConsole.error("Cart mutation failed", error)
        toast.error(t("app.saveFailed"))
        return false
      }
    }

    // A failed predecessor must not cancel the taps queued behind it.
    const queued = queueRef.current.then(guarded, guarded)
    queueRef.current = queued
    try {
      return await queued
    } finally {
      pendingCountRef.current -= 1
      if (pendingCountRef.current === 0) setPending(false)
    }
  }

  // The row is read now, not taken from a render: the live query lags the write.
  const ensureBillExists = async (): Promise<void> => {
    if (billCreationRef.current !== null) return billCreationRef.current
    if ((await evolu.loadQuery(billByIdQuery(billId))).length > 0) return

    const creation = (async () => {
      await using run = appRun()
      await run.ok(
        createBillAtEnd({
          id: billId,
          deviceId: device.id,
          label: null,
          tableId,
          currency,
        })
      )
    })()
    billCreationRef.current = creation
    try {
      await creation
    } catch (error) {
      billCreationRef.current = null
      throw error
    }
  }

  /**
   * A tap on an item, or a scan, as web: a discount is checked before the bill
   * row is created, and the core refuses the add when the reloaded row's sign
   * no longer matches this one (`expectedDiscount`).
   */
  const addQuantity = (catalogItem: CatalogItemRow, quantity: PositiveNumber) =>
    runQueued(async () => {
      // The unit price carries the line's sign; `quantity` is positive.
      if (
        !(await mayWrite([
          { kind: "add", totalAmount: catalogItem.unitAmount },
        ]))
      ) {
        return false
      }
      const needsRate =
        lacksVatRate(catalogItem) && (await loadRatesAsked()).ofItems
      const fallbackTaxRateId = needsRate
        ? await findOrAskLineRate(catalogItem)
        : null
      if (needsRate && fallbackTaxRateId === null) return false
      await ensureBillExists()
      await using run = appRun()
      const result = await run(
        addCatalogItemToBill({
          billId,
          deviceId: device.id,
          catalogItemId: catalogItem.id,
          quantity,
          expectedDiscount: isDiscountPrice(catalogItem.unitAmount),
          fallbackTaxRateId,
        })
      )
      if (!result.ok) {
        reportFailure("Failed to add catalog item to cart", result.error)
        return false
      }
      // What the core wrote, not this render's catalog row times `quantity`:
      // the core reloads the row, which may carry a new price by now, and
      // rounds a fractional quantity. Undo then takes off exactly that.
      record([result.value.line])
      return true
    })

  const addOne = (catalogItem: CatalogItemRow) =>
    addQuantity(catalogItem, PositiveNumber(1))

  /**
   * Appends a remove line covering part or all of `summary` (the ledger has no
   * notion of "one" versus "all"). It takes `discard` (access/0012), checked
   * on the lines about to be written, at action time: the prompt may be
   * dismissed, and the queue keeps later taps waiting behind it.
   */
  const removeFromCart = (
    summary: BillLineSummary,
    quantity: PositiveNumber,
    totalAmount: Integer
  ) =>
    runQueued(async () => {
      if (!(await mayWrite([{ kind: "remove", totalAmount }]))) return false
      await using run = appRun()
      const result = await run(
        appendRemoveBillLine({
          billId,
          deviceId: device.id,
          quantity,
          totalAmount,
          lineSummary: summary,
        })
      )
      if (!result.ok) {
        reportFailure("Failed to remove from cart", result.error)
        return false
      }
      record([
        {
          billId,
          deviceId: device.id,
          catalogItemId: summary.catalogItemId,
          itemId: summary.itemId,
          type: summary.type,
          kind: "remove",
          quantity,
          totalAmount,
        },
      ])
      return true
    })

  const removeOne = (summary: BillLineSummary) =>
    removeFromCart(
      summary,
      PositiveNumber(1),
      getBillLineSummaryUnitAmount(summary)
    )

  const removeLine = (summary: BillLineSummary) =>
    removeFromCart(summary, summary.quantity, summary.totalAmount)

  const clear = (summaries: ReadonlyArray<BillLineSummary>) => {
    if (summaries.length === 0) return Promise.resolve(false)
    return runQueued(async () => {
      const lines: CartHistoryEntry = summaries.map((summary) => ({
        billId,
        deviceId: device.id,
        catalogItemId: summary.catalogItemId,
        itemId: summary.itemId,
        type: summary.type,
        kind: "remove" as const,
        quantity: summary.quantity,
        totalAmount: summary.totalAmount,
      }))
      if (!(await mayWrite(lines))) return false
      await using run = appRun()
      const result = await run(appendGuardedBillLines(billId, lines))
      if (!result.ok) {
        reportFailure("Failed to clear cart", result.error)
        return false
      }
      record(lines)
      return true
    })
  }

  // The top of a stack is read inside `runQueued`, so two rapid taps pop two
  // different entries instead of replaying one twice.
  const undo = () =>
    runQueued(async () => {
      const entry = undoStackRef.current.at(-1)
      if (entry === undefined) return false
      const lines = entry.map(invertLine)
      if (!(await mayWrite(lines))) return false
      await using run = appRun()
      const result = await run(appendGuardedBillLines(billId, lines))
      if (!result.ok) {
        reportFailure("Failed to undo cart change", result.error)
        return false
      }
      setStacks(undoStackRef.current.slice(0, -1), [
        ...redoStackRef.current,
        entry,
      ])
      return true
    })

  const redo = () =>
    runQueued(async () => {
      const entry = redoStackRef.current.at(-1)
      if (entry === undefined) return false
      if (!(await mayWrite(entry))) return false
      await using run = appRun()
      const result = await run(appendGuardedBillLines(billId, entry))
      if (!result.ok) {
        reportFailure("Failed to redo cart change", result.error)
        return false
      }
      setStacks(
        [...undoStackRef.current, entry],
        redoStackRef.current.slice(0, -1)
      )
      return true
    })

  /**
   * Assigns (or clears) the bill's table on the same queue as every other
   * mutation, so it cannot race the lazy bill creation. Whether the row
   * exists is read here, as the live query lags the write: a table picked
   * between the first tap creating the row and the query catching up would
   * otherwise only reach the seed, which nothing reads once the row exists.
   */
  const assignTable = (nextTableId: TableId | null) =>
    runQueued(async () => {
      if ((await evolu.loadQuery(billByIdQuery(billId))).length === 0) {
        onTableSeedChange(nextTableId)
        return true
      }
      await using run = appRun()
      await run.ok(
        nextTableId === null
          ? removeTableFromBill(billId)
          : assignBillToTable({ id: billId, tableId: nextTableId })
      )
      return true
    })

  return {
    pendingAtom,
    isPending: () => pendingCountRef.current > 0,
    canUndo,
    canRedo,
    assignTable,
    addOne,
    addQuantity,
    removeOne,
    removeLine,
    clear,
    undo,
    redo,
  }
}
