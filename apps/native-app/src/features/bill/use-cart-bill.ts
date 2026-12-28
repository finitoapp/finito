import { cartWriteErrorKeys } from "@payky/app-shared/bill-checkout"
import {
  type CartLine,
  cartWriteDiscardAction,
  type DiscardCheckedLine,
  discountAmount,
  invertLine,
} from "@payky/app-shared/cart-lines"
import type { Sale } from "@payky/app-shared/sale-question"
import { askTaxRateAtom } from "@payky/app-shared/tax-rate-prompt"
import {
  type AddBillLineError,
  addCatalogItemToBill,
  appendGuardedBillLines,
  appendRemoveBillLine,
  assignBillToTable,
  createBillAtEnd,
  loadTapQuantity,
  removeTableFromBill,
  repeatBillLine,
} from "@payky/core/modules/bill/bill-actions"
import { billByIdQuery } from "@payky/core/modules/bill/bill-queries"
import type { BillId } from "@payky/core/modules/bill/bill-types"
import type { BillLineSummary } from "@payky/core/modules/bill-line/bill-line-summary"
import type { CatalogItemRow } from "@payky/core/modules/catalog-item/catalog-item"
import {
  getStaffDisplayName,
  isDiscountPrice,
  lacksVatRate,
  quantityPerTap,
} from "@payky/core/modules/catalog-item/catalog-item-utils"
import { itemsByBillIdQuery } from "@payky/core/modules/item/item-queries"
import { rateCatalogItemSellsAtOnBill } from "@payky/core/modules/item/item-utils"
import { priceOfQuantity } from "@payky/core/modules/shared/quantity"
import {
  type FiatCurrency,
  Integer,
  type PositiveNumber,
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
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"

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
  const locale = useLocale()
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
  const mayWrite = async (
    lines: ReadonlyArray<DiscardCheckedLine>,
    discount = discountAmount(lines)
  ) => {
    const action = cartWriteDiscardAction(lines)
    if (action === null) return true
    const detail =
      action === "access.action.addDiscount"
        ? formatMoney({ value: discount, currency }, locale)
        : undefined
    return await require("discard", action, detail)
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
  const addQuantity = (
    catalogItem: CatalogItemRow,
    {
      quantity,
      typedName,
      typedUnitAmount,
    }: Pick<Sale, "quantity"> & Partial<Sale>
  ) =>
    runQueued(async () => {
      const unitAmount = typedUnitAmount ?? catalogItem.unitAmount ?? Integer(0)
      // The unit price carries the line's sign; `quantity` is positive.
      if (
        !(await mayWrite(
          [{ kind: "add", totalAmount: unitAmount }],
          priceOfQuantity(unitAmount, quantity)
        ))
      ) {
        return false
      }
      const asked = lacksVatRate(catalogItem) ? await loadRatesAsked() : null
      const needsRate =
        asked !== null &&
        (asked.ofItems || (typedUnitAmount === 0 && asked.ofItemsAtTypedZero))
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
          typedUnitAmount,
          typedName,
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

  const addTapQuantity = (catalogItem: CatalogItemRow) =>
    addQuantity(catalogItem, { quantity: quantityPerTap(catalogItem) })

  /**
   * Appends a line that repeats `summary` or takes part or all of it off (the
   * ledger has no notion of "one" versus "all"). `discard` (access/0012) is checked
   * on the lines about to be written, at action time: the prompt may be
   * dismissed, and the queue keeps later taps waiting behind it.
   */
  const changeLine = (
    kind: "add" | "remove",
    summary: BillLineSummary,
    quantity?: PositiveNumber
  ) =>
    runQueued(async () => {
      await using run = appRun()
      const perTap = await run.ok(loadTapQuantity(summary, kind))
      if (
        !(await mayWrite(
          [{ kind, totalAmount: summary.unitAmount }],
          priceOfQuantity(summary.unitAmount, quantity ?? perTap)
        ))
      ) {
        return false
      }
      const change = kind === "add" ? repeatBillLine : appendRemoveBillLine
      const result = await run(
        change({
          billId,
          deviceId: device.id,
          lineSummary: summary,
          quantity,
        })
      )
      if (!result.ok) {
        reportFailure("Failed to change a cart line", result.error)
        return false
      }
      record([result.value.line])
      return true
    })

  const repeatLine = (summary: BillLineSummary) => changeLine("add", summary)

  const removeTapQuantity = (summary: BillLineSummary) =>
    changeLine("remove", summary)

  const removeLine = (summary: BillLineSummary) =>
    changeLine("remove", summary, summary.quantity)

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
    addTapQuantity,
    addQuantity,
    repeatLine,
    removeTapQuantity,
    removeLine,
    clear,
    undo,
    redo,
  }
}
