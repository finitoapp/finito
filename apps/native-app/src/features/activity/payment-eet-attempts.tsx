import type { InferRow, OwnerId } from "@evolu/common"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { eetAttemptsByPaymentIdQuery } from "@payky/core/modules/eet/eet-attempt-queries"
import type { EetAttemptKind } from "@payky/core/modules/eet/eet-types"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import {
  VerticalNav,
  type VerticalNavItem,
} from "../../components/vertical-nav.tsx"
import { useEetLogOwnerId } from "../../hooks/use-eet-log-owner-id.ts"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { eetAttemptNavItem } from "../shared/eet-attempt-display.tsx"

/** The newest requests the card lists; the rest are a tap away. */
const shownAttempts = 5

/**
 * Every request about one payment, for the card and its count.
 * ponytail: counts at most 100, which a payment's sale, extra money and
 * reversals, backing off between attempts, never come near; a count query
 * if one ever does.
 */
export const paymentEetAttemptsQuery = (
  eetLogOwnerId: OwnerId,
  paymentId: PaymentId
) => eetAttemptsByPaymentIdQuery(eetLogOwnerId, paymentId, 100)

/** A payment's own requests are sales and reversals, named with their amount. */
const titleKeys = {
  sale: "paymentDetail.eetLog.sale",
  reversal: "paymentDetail.eetLog.reversal",
  verification: "settings.eet.log.kind.verification",
  testSale: "settings.eet.log.kind.testSale",
} as const satisfies Record<EetAttemptKind, TranslationKey>

/** A payment's requests as rows, each opening its detail. */
export const paymentEetAttemptItems = (
  attempts: ReadonlyArray<InferRow<ReturnType<typeof paymentEetAttemptsQuery>>>,
  t: ReturnType<typeof useTranslation>["t"],
  locale: string
): ReadonlyArray<VerticalNavItem> =>
  attempts.map((row) =>
    eetAttemptNavItem({
      row,
      title: t(
        row.kind === "sale" && row.saleExtraFrom !== null
          ? "paymentDetail.eetLog.extra"
          : titleKeys[row.kind],
        {
          amount: formatMoney(
            { value: row.amount, currency: row.currency },
            locale
          ),
        }
      ),
      showAmount: false,
      t,
      locale,
    })
  )

/**
 * The payment's requests to EET from the EET log (eet/0017), newest first,
 * each opening its detail, and a row opening the log on this payment's
 * requests alone. Nothing while the device keeps none. The detail and the
 * log are owner-only, so another device is asked for the PIN on the way
 * (access/0001).
 */
export function PaymentEetAttempts({
  paymentId,
}: {
  readonly paymentId: PaymentId
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const eetLogOwnerId = useEetLogOwnerId()
  const attempts = useEvoluQuery(
    paymentEetAttemptsQuery(eetLogOwnerId, paymentId)
  ).data
  if (attempts.length === 0) return null

  return (
    <VerticalNav
      title={t("paymentDetail.eetLog.title")}
      testID="payment-detail-eet-log"
      items={[
        ...paymentEetAttemptItems(attempts.slice(0, shownAttempts), t, locale),
        {
          id: "all",
          kind: "link",
          href: { pathname: "/settings/eet/log", params: { paymentId } },
          label: t("paymentDetail.eetLog.showAll", {
            count: attempts.length,
          }),
        },
      ]}
    />
  )
}
