import { catalogItemPrice } from "@payky/app-shared/catalog-item-price"
import { linesQuantity } from "@payky/app-shared/unit-labels"
import type { BillLineSummary } from "@payky/core/modules/bill-line/bill-line-summary"
import { getLatestCatalogItemSummary } from "@payky/core/modules/bill-line/bill-line-utils"
import type { CatalogItemRow } from "@payky/core/modules/catalog-item/catalog-item"
import { getStaffDisplayName } from "@payky/core/modules/catalog-item/catalog-item-utils"
import { useMemo } from "react"
import { ScanCodeScanner } from "@/components/scan-code-scanner.tsx"
import { Card } from "@/components/ui/card.tsx"
import { ItemQuantityControls } from "@/features/bill/item-quantity-controls.tsx"
import { useTranslation } from "@/hooks/use-translation.ts"
import { formatMoney } from "@/lib/format-utils.ts"
import { cn } from "@/lib/utils.ts"

/**
 * Replaces the item grid on `/bill` while scan mode is on: a live camera
 * scanner on top, and a panel below showing only the most recently scanned
 * item (its running quantity in the cart plus the usual +/- controls) — the
 * full cart contents stay in the bottom summary, same as in the regular
 * grid view. What a scan does, and its dialogs, live in
 * `useBillScanHandler`, which the hardware scanner shares.
 */
export function BillScanView({
  lastScanned,
  paused,
  summaries,
  locale,
  onScan,
  onAdd,
  onAskQuantity,
  onRemove,
}: {
  readonly lastScanned: CatalogItemRow | null
  readonly paused: boolean
  readonly summaries: ReadonlyArray<BillLineSummary>
  readonly locale: string
  readonly onScan: (rawValue: string) => void
  readonly onAdd: (catalogItem: CatalogItemRow) => void
  readonly onAskQuantity: (catalogItem: CatalogItemRow) => void
  readonly onRemove: (summary: BillLineSummary) => void
}) {
  const { t } = useTranslation()

  const matchingSummaries = useMemo(
    () =>
      lastScanned === null
        ? []
        : summaries.filter(
            (summary) => summary.catalogItemId === lastScanned.id
          ),
    [summaries, lastScanned]
  )
  const quantity = linesQuantity(matchingSummaries, t, locale)
  const latestSummary =
    lastScanned === null
      ? undefined
      : getLatestCatalogItemSummary(matchingSummaries, lastScanned.id)
  const inCart = latestSummary !== undefined

  return (
    <div className="flex h-full flex-col">
      <div className="relative h-96 shrink-0 overflow-hidden rounded-lg bg-black sm:h-[28rem]">
        <ScanCodeScanner onScan={onScan} paused={paused} />
      </div>

      <div className="mt-2 flex-1 overflow-y-auto pb-4">
        {lastScanned === null ? (
          <p className="mt-10 text-center text-muted-foreground">
            {t("bill.scan.lastScanned.empty")}
          </p>
        ) : (
          <Card
            className={cn(
              "gap-3 p-3",
              inCart && "border-l-4 border-l-primary pl-2"
            )}
          >
            <div className="min-w-0">
              <p className="font-medium">{getStaffDisplayName(lastScanned)}</p>
              <p className="text-sm text-muted-foreground">
                {catalogItemPrice(lastScanned, t, (money) =>
                  formatMoney(money, locale)
                )}
              </p>
            </div>
            <ItemQuantityControls
              name={getStaffDisplayName(lastScanned)}
              quantity={quantity}
              inCart={inCart}
              onAdd={() => onAdd(lastScanned)}
              onAskQuantity={() => onAskQuantity(lastScanned)}
              onRemove={() => {
                if (latestSummary === undefined) return
                onRemove(latestSummary)
              }}
            />
          </Card>
        )}
      </div>
    </div>
  )
}
