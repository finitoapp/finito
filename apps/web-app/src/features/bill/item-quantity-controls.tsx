import { Minus, Plus } from "lucide-react"
import { motion } from "motion/react"
import { Button } from "@/components/ui/button.tsx"
import { useChangePulse } from "@/features/bill/use-change-pulse.ts"
import { useTranslation } from "@/hooks/use-translation.ts"
import { vibrateOnButtonPress } from "@/platform/haptics.ts"

/**
 * The scan-mode last-scanned panel's "-" / quantity / "+" cluster, its
 * quantity opening `SaleDialog`. The bill item grid's `ItemBrick`
 * lays the same controls out on its own.
 *
 * These controls deliberately have no "busy" disabled state: a button that
 * turns `disabled` between a tap's press and the browser dispatching its
 * click event receives no click at all, so gating them on the cart's pending
 * flag silently dropped the second of two rapid taps. `useCartBill` queues
 * the taps instead.
 */
export function ItemQuantityControls({
  name,
  quantity,
  inCart,
  onAdd,
  onAskQuantity,
  onRemove,
}: {
  readonly name: string
  readonly quantity: string
  readonly inCart: boolean
  readonly onAdd: () => void
  readonly onAskQuantity: () => void
  readonly onRemove: () => void
}) {
  const { t } = useTranslation()
  const quantityPulseControls = useChangePulse(quantity)

  return (
    <div className="flex items-center justify-end gap-1 self-end rounded-md bg-muted p-1">
      <Button
        variant="ghost"
        size="icon"
        className="size-10 rounded-full"
        aria-label={t("bill.brick.remove.aria", { name })}
        disabled={!inCart}
        onClick={() => {
          vibrateOnButtonPress()
          onRemove()
        }}
      >
        <Minus />
      </Button>
      <Button
        type="button"
        variant="ghost"
        className="h-10 min-w-10 rounded-full px-2 font-semibold tabular-nums"
        aria-label={t("bill.brick.quantity.trigger.aria", { name })}
        onClick={onAskQuantity}
      >
        <motion.span animate={quantityPulseControls}>
          {inCart ? quantity : "0"}
        </motion.span>
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="size-10 rounded-full"
        aria-label={t("bill.brick.add.aria", { name })}
        onClick={() => {
          vibrateOnButtonPress()
          onAdd()
        }}
      >
        <Plus />
      </Button>
    </div>
  )
}
