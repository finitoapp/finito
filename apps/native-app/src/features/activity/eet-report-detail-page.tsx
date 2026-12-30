import type { InferRow } from "@evolu/common"
import { resolvePaymentTitle } from "@payky/app-shared/activity-history"
import { useNow } from "@payky/app-shared/use-now"
import { eetAttemptByIdQuery } from "@payky/core/modules/eet/eet-attempt-queries"
import {
  eetReversalByIdQuery,
  eetSaleByIdQuery,
} from "@payky/core/modules/eet/eet-queries"
import {
  type EetAttemptId,
  EetReversalId,
  EetSaleId,
} from "@payky/core/modules/eet/eet-types"
import { paymentsOfSalesQuery } from "@payky/core/modules/payment/payment-queries"
import { parseISO } from "date-fns"
import { useLocalSearchParams } from "expo-router"
import { type ReactNode, Suspense } from "react"
import { Text, YStack } from "tamagui"
import { DetailRow } from "../../components/detail-row.tsx"
import { ListSkeleton } from "../../components/list-skeleton.tsx"
import { NotFoundCard } from "../../components/not-found-card.tsx"
import { Section } from "../../components/section.tsx"
import { Card, CardContent } from "../../components/ui/card.tsx"
import { VerticalNav } from "../../components/vertical-nav.tsx"
import { useEetLogOwnerId } from "../../hooks/use-eet-log-owner-id.ts"
import {
  useEvoluQuery,
  usePreloadEvoluQueries,
} from "../../hooks/use-evolu-query.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { fontSize } from "../../theme/tokens.ts"
import { eetEnvironmentLabelKey } from "../shared/eet-attempt-display.tsx"
import { EetMessages } from "../shared/eet-xml-section.tsx"
import { DetailScreen, OptionalRow } from "./detail-parts.tsx"
import { eetRequestLoggedBy, isLastEetRequestUnlogged } from "./eet-reports.ts"
import { PaymentEetSaleCard } from "./payment-detail-eet.tsx"
import {
  paymentEetAttemptItems,
  paymentEetAttemptsQuery,
} from "./payment-eet-attempts.tsx"
import { RefundEetReversal } from "./refund-eet-reversal.tsx"

/**
 * `/settings/eet/sales/[recordId]`: one sale or reversal for EET
 * (eet/0033), Finito only: its state with the POK, what was sent, every
 * request that carried it, and the last one's request and response as they
 * went. A panel beside the sales on a wide window.
 */
export function EetReportDetailPage() {
  const { t } = useTranslation()
  const { recordId } = useLocalSearchParams<{ recordId: string }>()
  const saleId = EetSaleId.safeParse(recordId)
  const reversalId = EetReversalId.safeParse(recordId)

  return (
    <DetailScreen title={t("settings.eet.saleDetail.title")}>
      {saleId.success && reversalId.success ? (
        <Suspense fallback={<ListSkeleton rows={4} />}>
          <EetReport
            key={recordId}
            saleId={saleId.data}
            reversalId={reversalId.data}
          />
        </Suspense>
      ) : (
        <NotFoundCard messageKey="settings.eet.saleDetail.notFound" />
      )}
    </DetailScreen>
  )
}

/** The address does not say which of the two the id is; one of them has it. */
function EetReport({
  saleId,
  reversalId,
}: {
  readonly saleId: EetSaleId
  readonly reversalId: EetReversalId
}) {
  const saleQuery = eetSaleByIdQuery(saleId)
  const reversalQuery = eetReversalByIdQuery(reversalId)
  usePreloadEvoluQueries([saleQuery, reversalQuery])
  const [sale] = useEvoluQuery(saleQuery).data
  const [reversal] = useEvoluQuery(reversalQuery).data

  if (sale !== undefined)
    return (
      <Report row={sale}>
        <PaymentEetSaleCard sale={sale} always />
      </Report>
    )
  if (reversal !== undefined)
    return (
      <Report row={reversal}>
        <Card>
          <CardContent>
            <RefundEetReversal reversal={reversal} />
          </CardContent>
        </Card>
      </Report>
    )
  return <NotFoundCard messageKey="settings.eet.saleDetail.notFound" />
}

function Report({
  row,
  children,
}: {
  readonly row: InferRow<
    ReturnType<typeof eetSaleByIdQuery | typeof eetReversalByIdQuery>
  >
  /** The card of its state. */
  readonly children: ReactNode
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const ownerId = useEetLogOwnerId()
  const paymentQuery = paymentsOfSalesQuery([row.paymentId], [])
  const attemptsQuery = paymentEetAttemptsQuery(ownerId, row.paymentId)
  usePreloadEvoluQueries([paymentQuery, attemptsQuery])
  const [payment] = useEvoluQuery(paymentQuery).data
  // A reversal's request names the sale it negates too.
  const attempts = useEvoluQuery(attemptsQuery).data.filter(
    (attempt) => (attempt.reversalId ?? attempt.saleId) === row.id
  )
  const [latest] = attempts
  const now = useNow([
    row.attemptStartedAt === null
      ? null
      : eetRequestLoggedBy(row.attemptStartedAt),
  ])

  return (
    <YStack gap={16}>
      {children}

      {payment === undefined ? null : (
        <VerticalNav
          items={[
            {
              id: "payment",
              kind: "link",
              href: {
                pathname: "/activity/[paymentId]",
                params: { paymentId: row.paymentId },
              },
              label: resolvePaymentTitle(payment, t),
            },
          ]}
        />
      )}

      <Section title={t("settings.eet.saleDetail.data")}>
        <Card>
          <CardContent gap={12}>
            <DetailRow
              label={t("paymentDetail.eet.saleAt")}
              value={parseISO(row.saleAt).toLocaleString(locale, {
                dateStyle: "medium",
                timeStyle: "medium",
              })}
            />
            <DetailRow
              label={t("paymentDetail.eet.sequenceNumber")}
              value={String(row.sequenceNumber)}
              mono
            />
            <DetailRow label={t("paymentDetail.eet.eic")} value={row.eic} />
            <DetailRow
              label={t("paymentDetail.eet.establishment")}
              value={String(row.establishmentId)}
            />
            <DetailRow
              label={t("paymentDetail.eet.cashRegister")}
              value={row.cashRegisterId}
              mono
            />
            <DetailRow
              label={t("settings.eet.environment.title")}
              value={t(eetEnvironmentLabelKey[row.environment])}
            />
            <OptionalRow
              label={t("paymentDetail.eet.transactionId")}
              value={row.globalTransactionId ?? row.lastGlobalTransactionId}
              mono
            />
          </CardContent>
        </Card>
      </Section>

      {isLastEetRequestUnlogged(row, latest, now) ? (
        <Text
          fontSize={fontSize.sm}
          lineHeight={fontSize.sm}
          color="muted-foreground"
        >
          {t("settings.eet.saleDetail.notInLog")}
        </Text>
      ) : latest === undefined ? null : (
        <Suspense fallback={<ListSkeleton rows={2} />}>
          <LatestMessages id={latest.id} />
        </Suspense>
      )}
      {attempts.length === 0 ? null : (
        <VerticalNav
          title={t("paymentDetail.eetLog.title")}
          items={paymentEetAttemptItems(attempts, t, locale)}
        />
      )}
    </YStack>
  )
}

function LatestMessages({ id }: { readonly id: EetAttemptId }) {
  const ownerId = useEetLogOwnerId()
  const [attempt] = useEvoluQuery(eetAttemptByIdQuery(ownerId, id)).data
  return attempt === undefined ? null : <EetMessages attempt={attempt} />
}
