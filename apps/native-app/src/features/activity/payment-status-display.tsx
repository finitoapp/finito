import type { PaymentStatus } from "@payky/core/modules/payment/payment-types"
import { Badge } from "../../components/ui/badge.tsx"
import type { ThemeColor } from "../../theme/themes.ts"

/**
 * Web's status badge (`paymentStatusBadgeClassName`): a secondary badge
 * tinted by status; a canceled payment gets the plain destructive badge.
 */
const paymentBadgeTints = {
  canceled: null,
  paid: { bg: "success-10", color: "success" },
  expired: { bg: "neutral-soft", color: "muted-foreground" },
  pending: { bg: "neutral-soft", color: "muted-foreground" },
} as const satisfies Record<
  PaymentStatus,
  { readonly bg: ThemeColor; readonly color: ThemeColor } | null
>

export function PaymentStatusBadge({
  status,
  label,
}: {
  readonly status: PaymentStatus
  /** Already translated. */
  readonly label: string
}) {
  const tint = paymentBadgeTints[status]
  return tint === null ? (
    <Badge variant="destructive" label={label} />
  ) : (
    <Badge
      variant="secondary"
      bg={tint.bg}
      labelColor={tint.color}
      label={label}
    />
  )
}
