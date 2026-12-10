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
import { useClosingPreview } from "./use-closing-preview.ts"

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
 * A settled payment's closing (closing/0008): the closing that holds its
 * sale, opening it, or why none does: before closings started, or not yet
 * and why. Only when no closing holds the sale does it read the preview.
 */
export function PaymentClosing({
  paymentId,
  settled,
}: {
  readonly paymentId: PaymentId
  readonly settled: boolean
}) {
  const { t } = useTranslation()
  const entries = useEvoluQuery(closingEntriesOfPaymentQuery(paymentId)).data
  const closed = entries.some((entry) => entry.kind === "sale")
  const { data: plan } = useClosingPreview({ enabled: settled && !closed })
  if (!settled || (!closed && plan === undefined)) return null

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
