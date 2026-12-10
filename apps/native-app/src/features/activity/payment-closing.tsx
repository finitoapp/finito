import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { closingEntriesOfPaymentQuery } from "@payky/core/modules/closing/closing-queries"
import {
  type ClosingPlan,
  derivePaymentClosingState,
} from "@payky/core/modules/closing/closing-utils"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import {
  VerticalNav,
  type VerticalNavItem,
} from "../../components/vertical-nav.tsx"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useTranslation } from "../../hooks/use-translation.ts"
import { closingHref, unclosedReasonLabelKey } from "./closing-view.ts"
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
 * The closing of a payment money came to (closing/0008): the closing that
 * holds its sale, opening it, or why none does: before closings started,
 * or not yet and why, an underpaid or canceled payment's money included
 * (closing/0010). Only when no closing holds the sale does it read the
 * payment's part of the preview.
 */
export function PaymentClosing({
  paymentId,
  withMoney,
}: {
  readonly paymentId: PaymentId
  /** Paid, or money came to it: underpaid or canceled after it came. */
  readonly withMoney: boolean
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
  const items: ReadonlyArray<VerticalNavItem> =
    state.type === "closed"
      ? state.closings.map(({ closingId, number, takenTwice }) => ({
          id: closingId,
          kind: "link",
          href: closingHref(closingId),
          label: t(takenTwiceLabelKey[takenTwice ?? "none"], {
            number: number ?? "",
          }),
        }))
      : state.type === "returned"
        ? state.closings.map(({ closingId, number }) => ({
            id: closingId,
            kind: "link",
            href: closingHref(closingId),
            label: t("closing.payment.inReturned", { number: number ?? "" }),
          }))
        : [
            {
              kind: "static",
              disableAction: true,
              label:
                state.type === "unclosed"
                  ? t("closing.payment.unclosed", {
                      reason: t(unclosedReasonLabelKey[state.reason]),
                    })
                  : state.type === "beforeClosings"
                    ? t("closing.opening.title")
                    : t("closing.payment.noClosings"),
            },
          ]

  return <VerticalNav title={t("closing.payment.title")} items={items} />
}
