import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { closingEntriesOfPaymentQuery } from "@payky/core/modules/closing/closing-queries"
import {
  type ClosingPlan,
  derivePaymentClosingState,
} from "@payky/core/modules/closing/closing-utils"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import Archive from "lucide-react-native/icons/archive"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import { closingHref, unclosedReasonLabelKey } from "./closing-view.ts"
import { LinkCard } from "./link-card.tsx"
import { usePaymentClosingPreview } from "./use-closing-preview.ts"

/** What `derivePaymentClosingState` reads of a plan while none is loaded: a closing holding the sale needs none. */
const noPlan: Pick<
  ClosingPlan,
  "opening" | "entries" | "heldBack" | "afterCutoff"
> = { opening: null, entries: [], heldBack: [], afterCutoff: [] }

const takenTwiceLabelKey = {
  none: "closing.payment.in",
  corrected: "closing.payment.inCorrected",
  uncorrected: "closing.payment.inUncorrected",
} as const satisfies Record<
  "none" | "corrected" | "uncorrected",
  TranslationKey
>

/**
 * The closing of a payment money came to (closing/0008), among the
 * payment's links (navigation/0020): the closing that holds its sale,
 * opening it, or why none does: before closings started, or not yet and
 * why — a dashed amber box, as what is still missing —, an underpaid or
 * canceled payment's money included (closing/0010). Only when no closing
 * holds the sale does it read the payment's part of the preview.
 */
export function PaymentClosingLink({
  paymentId,
  withMoney,
  admin,
}: {
  readonly paymentId: PaymentId
  /** Paid, or money came to it: underpaid or canceled after it came. */
  readonly withMoney: boolean
  /** Whether the device may open the closing, an Accounting screen. */
  readonly admin: boolean
}) {
  const { t } = useTranslation()
  const entries = useEvoluQuery(closingEntriesOfPaymentQuery(paymentId)).data
  const closed = entries.some((entry) => entry.kind === "sale")
  const { data: plan } = usePaymentClosingPreview({
    paymentId,
    enabled: withMoney && !closed,
  })
  if (!withMoney || (!closed && plan === undefined)) return null

  const state = derivePaymentClosingState({
    paymentId,
    entries,
    plan: plan ?? noPlan,
  })
  if (state.type === "closed" || state.type === "returned")
    return (
      <>
        {state.closings.map((closing) => (
          <LinkCard
            key={closing.closingId}
            icon={Archive}
            tone="neutral"
            href={admin ? closingHref(closing.closingId) : undefined}
            title={t("closing.payment.title")}
            subtitle={
              state.type === "returned"
                ? t("closing.payment.inReturned", {
                    number: closing.number ?? "",
                  })
                : t(
                    takenTwiceLabelKey[
                      ("takenTwice" in closing ? closing.takenTwice : null) ??
                        "none"
                    ],
                    { number: closing.number ?? "" }
                  )
            }
          />
        ))}
      </>
    )
  return (
    <LinkCard
      icon={Archive}
      tone="neutral"
      missing={state.type === "unclosed"}
      title={
        state.type === "unclosed"
          ? t("activity.links.unclosedRow")
          : t("closing.payment.title")
      }
      subtitle={
        state.type === "unclosed"
          ? t(unclosedReasonLabelKey[state.reason])
          : state.type === "beforeClosings"
            ? t("closing.opening.title")
            : t("closing.payment.noClosings")
      }
    />
  )
}
