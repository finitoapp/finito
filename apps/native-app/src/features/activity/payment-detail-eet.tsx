import type { InferRow } from "@evolu/common"
import { formatDateTime, formatTime } from "@payky/app-shared/format-date"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import type { EetDeliveryOutcome } from "@payky/core/integrations/eet/eet-client"
import {
  type DeliverEetSaleError,
  retryEetSale,
} from "@payky/core/modules/eet/eet-actions"
import { eetSalesByPaymentIdQuery } from "@payky/core/modules/eet/eet-queries"
import type {
  EetEnvironment,
  EetSaleStatus,
} from "@payky/core/modules/eet/eet-types"
import {
  parseEetDateTime,
  parseEetWarnings,
} from "@payky/core/modules/eet/eet-utils"
import type { PaymentId } from "@payky/core/modules/payment/payment-types"
import type { TimestampMs } from "@payky/core/modules/shared/schema"
import { parseISO } from "date-fns"
import { useAtomValue } from "jotai"
import RotateCw from "lucide-react-native/icons/rotate-cw"
import { useState } from "react"
import { Text } from "tamagui"
import { accountAtom } from "../../atoms/account.ts"
import { DetailRow } from "../../components/detail-row.tsx"
import { Button } from "../../components/ui/button.tsx"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "../../components/ui/card.tsx"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useRunToast } from "../../hooks/use-run-toast.ts"
import { useToast } from "../../hooks/use-toast.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { fontSize } from "../../theme/tokens.ts"
import {
  EetSaleStatusLabel,
  useEetRecordingDeviceWait,
  useEetSaleStatus,
} from "../shared/eet-sale-status.tsx"
import { OptionalRow } from "./detail-parts.tsx"

type PaymentEetSale = InferRow<ReturnType<typeof eetSalesByPaymentIdQuery>>

const retryErrorKeys = {
  EetSaleNotFoundError: "paymentDetail.eet.retry.failed",
  EetSaleAlreadyConfirmedError: "paymentDetail.eet.retry.alreadyConfirmed",
  EetSaleUnsupportedError: "paymentDetail.eet.retry.unsupported",
  EetSaleBusyError: "paymentDetail.eet.retry.busy",
  EetSigningCertificateMissingError: "paymentDetail.eet.retry.noCertificate",
} satisfies Record<DeliverEetSaleError["type"], TranslationKey>

const retryOutcomeKeys = {
  accepted: "paymentDetail.eet.retry.confirmed",
  verified: "paymentDetail.eet.retry.confirmed",
  retry: "paymentDetail.eet.retry.pending",
  rejected: "paymentDetail.eet.retry.rejected",
} satisfies Record<EetDeliveryOutcome["type"], TranslationKey>

/**
 * Whether a sale's card is drawn: while EET has not settled it for real
 * (pending, refused, overdue, unsupported, a test confirmation or the
 * playground), another device holds its priority, or EET confirmed it with
 * warnings. A plainly confirmed sale is the facts list's status row and its
 * POK sits in Technické údaje.
 */
export function eetSaleNeedsAttention({
  status,
  isOverdue,
  environment,
  waitEndsAt,
  warningCount,
}: {
  readonly status: EetSaleStatus
  readonly isOverdue: boolean
  readonly environment: EetEnvironment
  readonly waitEndsAt: TimestampMs | null
  readonly warningCount: number
}): boolean {
  return (
    status === "pending" ||
    status === "rejected" ||
    status === "unsupported" ||
    status === "testConfirmed" ||
    isOverdue ||
    environment === "playground" ||
    waitEndsAt !== null ||
    warningCount > 0
  )
}

/** Web's `PaymentDetailEetCards`: one card per EET sale that needs attention. */
export function PaymentEetCards({
  paymentId,
}: {
  readonly paymentId: PaymentId
}) {
  const sales = useEvoluQuery(eetSalesByPaymentIdQuery(paymentId)).data
  return sales.map((sale) => <PaymentEetSaleCard key={sale.id} sale={sale} />)
}

/**
 * Web's `PaymentDetailEetSaleCard`: the sale's status, POK, warnings and last
 * error, with a manual resend while it is pending or refused and no other
 * device holds its priority. Nothing once `eetSaleNeedsAttention` says no,
 * unless `always`: the sale's own detail (eet/0033) shows any state.
 */
export function PaymentEetSaleCard({
  sale,
  always = false,
}: {
  readonly sale: PaymentEetSale
  readonly always?: boolean
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const toast = useToast()
  const runToast = useRunToast()
  const [retrying, setRetrying] = useState(false)
  const deviceId = useAtomValue(accountAtom).device.id
  const { status, isOverdue } = useEetSaleStatus(sale)
  const isExtraMoney = sale.extraFrom !== null
  const waitEndsAt = useEetRecordingDeviceWait({
    attempts: sale,
    recordingDeviceId: sale.deviceId,
    deviceId,
    startsAt: parseEetDateTime(sale.saleAt),
  })
  const warnings =
    sale.warningsJson === null ? [] : parseEetWarnings(sale.warningsJson)

  if (
    !always &&
    !eetSaleNeedsAttention({
      status,
      isOverdue,
      environment: sale.environment,
      waitEndsAt,
      warningCount: warnings.length,
    })
  )
    return null

  const canRetry =
    (status === "pending" || status === "rejected") && waitEndsAt === null
  const lastError =
    sale.pok !== null || sale.lastErrorMessage === null
      ? null
      : sale.lastErrorCode === null
        ? sale.lastErrorMessage
        : t("paymentDetail.eet.errorCode", {
            code: String(sale.lastErrorCode),
            message: sale.lastErrorMessage,
          })

  const retry = async () => {
    setRetrying(true)
    await runToast(async (run) => {
      const result = await run(retryEetSale({ id: sale.id, deviceId }))
      if (!result.ok) return retryErrorKeys[result.error.type]
      const outcomeKey = retryOutcomeKeys[result.value.type]
      if (result.value.type === "rejected") return outcomeKey
      toast.success(t(outcomeKey))
      return undefined
    })
    setRetrying(false)
  }

  return (
    <Card
      testID={isExtraMoney ? "payment-detail-eet-extra" : "payment-detail-eet"}
    >
      <CardHeader>
        <CardTitle>
          {isExtraMoney
            ? t("paymentDetail.eet.extra.title", {
                amount: formatMoney(
                  { value: sale.amount, currency: sale.currency },
                  locale
                ),
              })
            : t("paymentDetail.eet.title")}
        </CardTitle>
        <CardAction>
          <EetSaleStatusLabel sale={sale} />
        </CardAction>
      </CardHeader>
      <CardContent gap={12}>
        {isExtraMoney ? (
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color="muted-foreground"
          >
            {t("paymentDetail.eet.extra.description")}
          </Text>
        ) : null}
        {status === "testConfirmed" || sale.environment === "playground" ? (
          <Text fontSize={fontSize.xs} lineHeight={fontSize.xs} color="info">
            {t("paymentDetail.eet.test")}
          </Text>
        ) : null}
        {isOverdue ? (
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color="destructive"
          >
            {t("paymentDetail.eet.overdue")}
          </Text>
        ) : null}
        {status === "unsupported" ? (
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color="destructive"
          >
            {t("paymentDetail.eet.unsupported")}
          </Text>
        ) : null}
        {status === "beforeProductionStart" ? (
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color="muted-foreground"
          >
            {t("paymentDetail.eet.unsupported.beforeProductionStart")}
          </Text>
        ) : null}
        {waitEndsAt === null ? null : (
          <Text
            fontSize={fontSize.sm}
            lineHeight={fontSize.sm}
            color="muted-foreground"
          >
            {t("paymentDetail.eet.waitingForDevice", {
              time: formatTime(new Date(waitEndsAt), locale),
            })}
          </Text>
        )}
        <DetailRow
          label={t("paymentDetail.eet.amount")}
          value={formatMoney(
            { value: sale.amount, currency: sale.currency },
            locale
          )}
        />
        <OptionalRow label={t("paymentDetail.eet.pok")} value={sale.pok} mono />
        {sale.receivedAt === null ? null : (
          <DetailRow
            label={t("paymentDetail.eet.receivedAt")}
            value={formatDateTime(parseISO(sale.receivedAt), locale)}
          />
        )}
        {warnings.map((warning) => (
          <DetailRow
            key={warning.code}
            label={t("paymentDetail.eet.warning", {
              code: String(warning.code),
            })}
            value={warning.message ?? ""}
          />
        ))}
        {lastError === null ? null : (
          <DetailRow
            label={t("paymentDetail.eet.lastError")}
            value={lastError}
          />
        )}
        {canRetry ? (
          <Button
            variant="outline"
            h={48}
            iconStart={RotateCw}
            label={t("paymentDetail.eet.retry")}
            pending={retrying}
            onPress={() => void retry()}
          />
        ) : null}
      </CardContent>
    </Card>
  )
}
