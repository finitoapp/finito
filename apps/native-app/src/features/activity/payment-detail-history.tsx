import type { InferRow } from "@evolu/common"
import { paymentMethodLabelKey } from "@payky/app-shared/activity-labels"
import { formatDateTime } from "@payky/app-shared/format-date"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import { devicesQuery } from "@payky/core/modules/device/device-queries"
import { eetSalesByPaymentIdQuery } from "@payky/core/modules/eet/eet-queries"
import {
  paymentCardSwitchioDetailQuery,
  type paymentDetailQuery,
  paymentQerkoTerminalByIdQuery,
  type paymentReconciliationsQuery,
} from "@payky/core/modules/payment/payment-queries"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import { cashCorrectedKind } from "@payky/core/modules/reconciliation-claim/reconciliation-claim-utils"
import { parseISO } from "date-fns"
import type { ReactNode } from "react"
import { Text, YStack } from "tamagui"
import { DetailRow } from "../../components/detail-row.tsx"
import { Section } from "../../components/section.tsx"
import { Badge } from "../../components/ui/badge.tsx"
import { Card, CardContent } from "../../components/ui/card.tsx"
import {
  Timeline,
  TimelineContent,
  TimelineDate,
  TimelineHeader,
  TimelineIndicator,
  TimelineItem,
  TimelineSeparator,
  TimelineTitle,
} from "../../components/ui/timeline.tsx"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"
import { OptionalRow, Technical } from "./detail-parts.tsx"
import { PaymentQerkoAttempts } from "./payment-qerko-attempts.tsx"

type PaymentRow = InferRow<ReturnType<typeof paymentDetailQuery>>
type ReconciliationRow = InferRow<
  ReturnType<typeof paymentReconciliationsQuery>
>

interface PaymentHistoryProps {
  readonly paymentId: PaymentId
  readonly payment: PaymentRow
  readonly reconciliations: ReadonlyArray<ReconciliationRow>
}

const claimSourceLabelKey = {
  auto: "paymentDetail.reconciliation.source.auto",
  manual: "paymentDetail.reconciliation.source.manual",
} as const satisfies Record<"auto" | "manual", TranslationKey>

interface HistoryEvent {
  readonly key: string
  readonly at: number
  /** `TimelineTitle`'s children: a string, or a string and a badge. */
  readonly title: ReactNode
  readonly lines?: ReadonlyArray<string>
}

/**
 * "Průběh": what happened to the payment, oldest first, as one timeline:
 * its creation, each claimed transaction with its source and its correction
 * to cash (payment/0044), its cancellation
 * and each sale EET confirmed, then its Qerko payments.
 */
export function PaymentHistory({
  paymentId,
  payment,
  reconciliations,
}: PaymentHistoryProps) {
  const { t } = useTranslation()
  const locale = useLocale()
  const sales = useEvoluQuery(eetSalesByPaymentIdQuery(paymentId)).data
  const devices = useEvoluQuery(devicesQuery).data

  const events: ReadonlyArray<HistoryEvent> = [
    {
      key: "created",
      at: new Date(payment.createdAt).getTime(),
      title: t("paymentDetail.history.created"),
    },
    ...reconciliations.flatMap((reconciliation): HistoryEvent[] => {
      const correctedAt =
        reconciliation.transactionKind === "cashRegister"
          ? reconciliation.correctedToCashAt
          : null
      const correctedBy = devices.find(
        ({ id }) => id === reconciliation.correctedToCashDeviceId
      )?.name
      return [
        {
          key: reconciliation.id,
          at: new Date(reconciliation.claimedAt).getTime(),
          title: [
            // What staff confirmed then, whatever it was corrected to.
            t(
              paymentMethodLabelKey[
                cashCorrectedKind(reconciliation) ??
                  reconciliation.transactionKind
              ]
            ),
            <Badge
              key="source"
              variant="secondary"
              label={t(claimSourceLabelKey[reconciliation.source])}
            />,
          ],
          lines: [
            formatMoney(
              {
                value: reconciliation.transactionAmount,
                currency: reconciliation.transactionCurrency,
              },
              locale
            ),
            reconciliation.variableSymbol === null
              ? null
              : t("paymentDetail.facts.variableSymbol", {
                  symbol: reconciliation.variableSymbol,
                }),
            reconciliation.transactionNote,
          ].filter((line) => line !== null),
        },
        ...(correctedAt === null
          ? []
          : [
              {
                key: `${reconciliation.id}-corrected`,
                at: correctedAt,
                title: [
                  t("paymentDetail.history.correctedToCash"),
                  correctedBy === null || correctedBy === undefined ? null : (
                    <Badge
                      key="device"
                      variant="secondary"
                      label={correctedBy}
                    />
                  ),
                ],
                lines: [t("paymentDetail.history.correctedToCash.note")],
              },
            ]),
      ]
    }),
    ...(payment.canceledAt === null
      ? []
      : [
          {
            key: "canceled",
            at: new Date(payment.canceledAt).getTime(),
            title: t(
              payment.replacedByPaymentId === null
                ? "paymentDetail.history.canceled"
                : "paymentDetail.history.replaced"
            ),
          },
        ]),
    ...sales.flatMap(
      (sale): ReadonlyArray<HistoryEvent> =>
        sale.receivedAt === null
          ? []
          : [
              {
                key: sale.id,
                at: parseISO(sale.receivedAt).getTime(),
                title: t("paymentDetail.history.eetConfirmed"),
                lines: [
                  formatMoney(
                    { value: sale.amount, currency: sale.currency },
                    locale
                  ),
                ],
              },
            ]
    ),
  ].toSorted((a, b) => a.at - b.at)

  return (
    <Section title={t("paymentDetail.history.title")}>
      <Card>
        <CardContent gap={16}>
          <Timeline value={events.length}>
            {events.map((event, index) => (
              <TimelineItem
                key={event.key}
                step={index + 1}
                last={index === events.length - 1}
              >
                <TimelineHeader>
                  <TimelineDate>
                    {formatDateTime(new Date(event.at), locale)}
                  </TimelineDate>
                  <TimelineTitle>{event.title}</TimelineTitle>
                </TimelineHeader>
                <TimelineIndicator />
                <TimelineSeparator />
                {event.lines === undefined ? null : (
                  <TimelineContent mt={4} gap={2}>
                    {event.lines.map((line) => (
                      <Text
                        key={line}
                        fontSize={fontSize.xs}
                        lineHeight={fontSize.xs}
                        color="muted-foreground"
                      >
                        {line}
                      </Text>
                    ))}
                  </TimelineContent>
                )}
              </TimelineItem>
            ))}
          </Timeline>
          <PaymentQerkoAttempts paymentId={paymentId} />
        </CardContent>
      </Card>
    </Section>
  )
}

/**
 * Technické údaje: every identifier of the payment in one collapsed block,
 * the payment's own (with its card's or Qerko terminal's), each EET sale's
 * and each claimed transaction's, headed by group once there is more than
 * one.
 */
export function PaymentTechnical({
  paymentId,
  payment,
  reconciliations,
}: PaymentHistoryProps) {
  const { t } = useTranslation()
  const locale = useLocale()
  const [card] = useEvoluQuery(paymentCardSwitchioDetailQuery(paymentId)).data
  const qerkoTerminalTid =
    useEvoluQuery(paymentQerkoTerminalByIdQuery(paymentId)).data[0]
      ?.terminalTid ?? null
  const sales = useEvoluQuery(eetSalesByPaymentIdQuery(paymentId)).data
  const showHeadings = sales.length + reconciliations.length > 0

  return (
    <Technical>
      <TechnicalGroup
        heading={
          showHeadings ? t("paymentDetail.history.technical.payment") : null
        }
      >
        <OptionalRow mono label={t("paymentDetail.id")} value={payment.id} />
        <OptionalRow
          mono
          label={t("paymentDetail.deviceId")}
          value={payment.deviceId}
        />
        {payment.updatedAt === null ? null : (
          <DetailRow
            label={t("paymentDetail.updatedAt")}
            value={formatDateTime(new Date(payment.updatedAt), locale)}
          />
        )}
        {card === undefined ? null : (
          <>
            <OptionalRow
              mono
              label={t("paymentDetail.card.maskedPan")}
              value={card.maskedPan}
            />
            <OptionalRow
              mono
              label={t("paymentDetail.card.authCode")}
              value={card.authCode}
            />
            <OptionalRow
              mono
              label={t("paymentDetail.card.transactionId")}
              value={card.transactionId}
            />
            <OptionalRow
              mono
              label={t("paymentDetail.card.terminalId")}
              value={card.terminalId}
            />
          </>
        )}
        <OptionalRow
          mono
          label={t("paymentDetail.card.terminalId")}
          value={qerkoTerminalTid}
        />
      </TechnicalGroup>

      {sales.map((sale) => (
        <TechnicalGroup
          key={sale.id}
          heading={
            sale.extraFrom === null
              ? t("paymentDetail.eet.title")
              : t("paymentDetail.eet.extra.title", {
                  amount: formatMoney(
                    { value: sale.amount, currency: sale.currency },
                    locale
                  ),
                })
          }
        >
          <OptionalRow
            mono
            label={t("paymentDetail.eet.pok")}
            value={sale.pok}
          />
          <DetailRow
            label={t("paymentDetail.eet.saleAt")}
            value={formatDateTime(parseISO(sale.saleAt), locale)}
          />
          <DetailRow label={t("paymentDetail.eet.eic")} value={sale.eic} />
          <DetailRow
            label={t("paymentDetail.eet.establishment")}
            value={sale.establishmentId}
          />
          <OptionalRow
            mono
            label={t("paymentDetail.eet.cashRegister")}
            value={sale.cashRegisterId}
          />
          <OptionalRow
            mono
            label={t("paymentDetail.eet.sequenceNumber")}
            value={sale.sequenceNumber}
          />
          <OptionalRow
            mono
            label={t("paymentDetail.eet.transactionId")}
            value={sale.globalTransactionId ?? sale.lastGlobalTransactionId}
          />
        </TechnicalGroup>
      ))}

      {reconciliations.map((reconciliation) => (
        <TechnicalGroup
          key={reconciliation.id}
          heading={`${t(paymentMethodLabelKey[reconciliation.transactionKind])} · ${formatDateTime(new Date(reconciliation.claimedAt), locale)}`}
        >
          <DetailRow
            label={t("paymentDetail.transaction.occurredAt")}
            value={formatDateTime(
              new Date(reconciliation.transactionOccurredAt),
              locale
            )}
          />
          {reconciliation.transactionRecordedAt === null ? null : (
            <DetailRow
              label={t("paymentDetail.transaction.recordedAt")}
              value={formatDateTime(
                new Date(reconciliation.transactionRecordedAt),
                locale
              )}
            />
          )}
          {reconciliation.transactionSource === null ? null : (
            <DetailRow
              label={t("paymentDetail.transaction.source")}
              value={t(claimSourceLabelKey[reconciliation.transactionSource])}
            />
          )}
          <OptionalRow
            mono
            label={t("paymentDetail.transaction.id")}
            value={reconciliation.accountTransactionId}
          />
          <OptionalRow
            mono
            label={t("paymentDetail.transaction.bankReference")}
            value={reconciliation.bankReference}
          />
          <OptionalRow
            mono
            label={t("paymentDetail.transaction.sparkTransferId")}
            value={reconciliation.sparkTransferId}
          />
          <OptionalRow
            mono
            label={t("paymentDetail.transaction.paymentHash")}
            value={reconciliation.paymentHash}
          />
          <OptionalRow
            mono
            label={t("paymentDetail.transaction.preimage")}
            value={reconciliation.preimage}
          />
          <OptionalRow
            mono
            label={t("paymentDetail.reconciliation.id")}
            value={reconciliation.id}
          />
        </TechnicalGroup>
      ))}
    </Technical>
  )
}

/** One set of rows in Technické údaje, under an xs muted heading unless `null`. */
function TechnicalGroup({
  heading,
  children,
}: {
  readonly heading: string | null
  readonly children: ReactNode
}) {
  return (
    <YStack gap={8}>
      {heading === null ? null : (
        <Text
          pt={8}
          fontSize={fontSize.xs}
          lineHeight={fontSize.xs}
          fontWeight={fontWeight.semibold}
          color="muted-foreground"
        >
          {heading}
        </Text>
      )}
      {children}
    </YStack>
  )
}
