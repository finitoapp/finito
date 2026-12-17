import { resolvePaymentTitle } from "@payky/app-shared/activity-history"
import { paymentMethodLabelKey } from "@payky/app-shared/activity-labels"
import { formatMintLabel } from "@payky/app-shared/cashu-withdraw-flow"
import { formatDateTime } from "@payky/app-shared/format-date"
import type { TranslationKey } from "@payky/app-shared/i18n/resources"
import type { AccountKind } from "@payky/core/modules/account/account-types"
import { accountTransactionDetailQuery } from "@payky/core/modules/account-transaction/account-transaction-queries"
import { AccountTransactionId } from "@payky/core/modules/account-transaction/account-transaction-types"
import { deriveAccountTransactionFee } from "@payky/core/modules/account-transaction/account-transaction-utils"
import {
  FiatCurrencySchema,
  Integer,
  type SyncSource,
} from "@payky/core/modules/shared/schema"
import type { Href } from "expo-router"
import { useLocalSearchParams } from "expo-router"
import ArrowUpRight from "lucide-react-native/icons/arrow-up-right"
import Receipt from "lucide-react-native/icons/receipt"
import Undo2 from "lucide-react-native/icons/undo-2"
import { Suspense } from "react"
import { Text, XStack } from "tamagui"
import { DetailRow } from "../../components/detail-row.tsx"
import { FadeHeader } from "../../components/fade-header.tsx"
import { LoadingView } from "../../components/loading-view.tsx"
import { NotFoundCard } from "../../components/not-found-card.tsx"
import { Screen } from "../../components/screen.tsx"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card.tsx"
import {
  Collapsible,
  CollapsibleChevron,
  CollapsibleContent,
  CollapsibleTrigger,
} from "../../components/ui/collapsible.tsx"
import { Icon } from "../../components/ui/icon.tsx"
import { Separator } from "../../components/ui/separator.tsx"
import { VerticalNav } from "../../components/vertical-nav.tsx"
import { useEvoluQuery } from "../../hooks/use-evolu-query.ts"
import { useLocale, useTranslation } from "../../hooks/use-translation.ts"
import { formatMoney } from "../../lib/format-money.ts"
import { fontSize, fontWeight } from "../../theme/tokens.ts"
import { TransactionPairing } from "./transaction-pairing.tsx"
import { formatSignedMoney } from "./transactions-page.tsx"

const sourceLabelKeys = {
  auto: "paymentDetail.reconciliation.source.auto",
  manual: "paymentDetail.reconciliation.source.manual",
} as const satisfies Record<SyncSource, TranslationKey>

const exitSpeedKeys = {
  fast: "withdraw.review.speed.fast",
  medium: "withdraw.review.speed.medium",
  slow: "withdraw.review.speed.slow",
} as const satisfies Record<"fast" | "medium" | "slow", TranslationKey>

/** Where a withdrawal of this account's wallet is shown; the other accounts make none. */
const withdrawalHref = (
  kind: AccountKind,
  withdrawalId: string
): Href | null =>
  kind === "spark"
    ? `/withdraw/${withdrawalId}`
    : kind === "cashu"
      ? `/cashu-withdraw/${withdrawalId}`
      : null

/**
 * `/accounting/transactions/[transactionId]`: one movement on an account
 * (navigation/0020), with what its kind records (IBAN symbols, the
 * on-chain exit, the Lightning invoice, the Cashu mint), the payments it
 * pays, the refund that took it out (refund/0016) and the withdrawal it
 * made, each opening its own screen, and the identifiers under Technical
 * details, as the payment detail keeps them.
 */
export function TransactionDetailPage() {
  const { t } = useTranslation()
  const { transactionId } = useLocalSearchParams<{ transactionId: string }>()
  const parsed = AccountTransactionId.safeParse(transactionId)

  return (
    <Screen>
      {parsed.success ? (
        <Suspense
          fallback={
            <>
              <FadeHeader
                title={t("settings.accountTransactions.detail.title")}
              />
              <LoadingView />
            </>
          }
        >
          <AccountTransactionDetail transactionId={parsed.data} />
        </Suspense>
      ) : (
        <>
          <FadeHeader title={t("settings.accountTransactions.detail.title")} />
          <NotFoundCard messageKey="settings.accountTransactions.detail.notFound" />
        </>
      )}
    </Screen>
  )
}

function AccountTransactionDetail({
  transactionId,
}: {
  readonly transactionId: AccountTransactionId
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const [row] = useEvoluQuery(accountTransactionDetailQuery(transactionId)).data

  if (row === undefined) {
    return (
      <>
        <FadeHeader title={t("settings.accountTransactions.detail.title")} />
        <NotFoundCard messageKey="settings.accountTransactions.detail.notFound" />
      </>
    )
  }

  const incoming = row.amount > 0
  const sats = (value: number) =>
    formatMoney({ value: Integer(value), currency: "BTC" }, locale)
  const fee = deriveAccountTransactionFee({
    amount: row.amount,
    currency: row.currency,
    onchainFeeSats: row.feeSats,
    withdrawalAmountSats: row.withdrawalAmountSats,
    lnInvoice: row.lnInvoice,
  })
  // Incoming money nothing claims: staff mark it as no sale, or pair it by
  // hand when it is fiat (account/0014), as `isUnpaired` counts it.
  const unpaired =
    incoming &&
    row.payments.length === 0 &&
    row.withdrawalId === null &&
    row.internalTransferGroupId === null
  const pairableCurrency = FiatCurrencySchema.safeParse(row.currency)
  const withdrawal =
    row.withdrawalId === null
      ? null
      : withdrawalHref(row.accountKind, row.withdrawalId)

  return (
    <>
      <FadeHeader
        title={t("settings.accountTransactions.detail.title")}
        subtitle={row.accountName ?? undefined}
      />
      <Card>
        <CardHeader>
          <CardTitle
            fontVariant={["tabular-nums"]}
            color={incoming ? "success" : "color"}
          >
            {formatSignedMoney(row.amount, row.currency, locale)}
          </CardTitle>
          <CardDescription>
            {formatDateTime(new Date(row.occurredAt), locale)}
          </CardDescription>
        </CardHeader>
        <CardContent gap={12}>
          {fee === null ? null : (
            <>
              <DetailRow
                label={t(
                  incoming
                    ? "settings.accountTransactions.detail.paidByPayer"
                    : "settings.accountTransactions.detail.sentToRecipient"
                )}
                value={sats(fee.principalSats)}
              />
              <DetailRow
                label={t("withdraw.detail.fee")}
                value={sats(fee.feeSats)}
              />
              <Separator />
            </>
          )}
          <DetailRow
            label={t("settings.accountTransactions.detail.direction")}
            value={t(
              incoming
                ? "settings.accountTransactions.incoming"
                : "settings.accountTransactions.outgoing"
            )}
          />
          <DetailRow
            label={t("settings.accountTransactions.detail.kind")}
            value={t(paymentMethodLabelKey[row.kind])}
          />
          {row.accountName === null ? null : (
            <DetailRow
              label={t("paymentDetail.transaction.account")}
              value={row.accountName}
            />
          )}
          {row.note === null ? null : (
            <DetailRow
              label={t("paymentDetail.transaction.note")}
              value={row.note}
              stacked
            />
          )}
          {row.variableSymbol === null ? null : (
            <DetailRow
              label={t("paymentDetail.transaction.variableSymbol")}
              value={row.variableSymbol}
            />
          )}
          {row.constantSymbol === null ? null : (
            <DetailRow
              label={t("settings.accountTransactions.detail.constantSymbol")}
              value={row.constantSymbol}
            />
          )}
          {row.specificSymbol === null ? null : (
            <DetailRow
              label={t("settings.accountTransactions.detail.specificSymbol")}
              value={row.specificSymbol}
            />
          )}
          {row.onchainAddress === null ? null : (
            <DetailRow
              label={t("withdraw.detail.destination")}
              value={row.onchainAddress}
              mono
            />
          )}
          {row.txid === null ? null : (
            <DetailRow
              label={t("withdraw.detail.txid")}
              value={row.txid}
              mono
            />
          )}
          {row.exitSpeed === null ? null : (
            <DetailRow
              label={t("settings.accountTransactions.detail.exitSpeed")}
              value={t(exitSpeedKeys[row.exitSpeed])}
            />
          )}
          {row.lnInvoice === null ? null : (
            <DetailRow
              label={t("withdraw.detail.invoice")}
              value={row.lnInvoice}
              mono
            />
          )}
          {row.paymentHash === null ? null : (
            <DetailRow
              label={t("paymentDetail.transaction.paymentHash")}
              value={row.paymentHash}
              mono
            />
          )}
          {row.preImage === null ? null : (
            <DetailRow
              label={t("paymentDetail.transaction.preimage")}
              value={row.preImage}
              mono
            />
          )}
          {row.sparkInvoice === null ? null : (
            <DetailRow
              label={t("settings.accountTransactions.detail.sparkInvoice")}
              value={row.sparkInvoice}
              mono
            />
          )}
          {row.cashuMintUrl === null ? null : (
            <DetailRow
              label={t("withdraw.detail.mint")}
              value={formatMintLabel(row.cashuMintUrl)}
            />
          )}
        </CardContent>
      </Card>

      {unpaired ? (
        <TransactionPairing
          transactionId={row.id}
          amount={row.amount}
          currency={pairableCurrency.success ? pairableCurrency.data : null}
          occurredAt={row.occurredAt}
          purpose={row.purpose}
        />
      ) : null}

      {row.payments.length === 0 &&
      row.refunds.length === 0 &&
      withdrawal === null ? null : (
        <VerticalNav
          title={t("settings.accountTransactions.detail.linked")}
          items={[
            ...row.payments.map((payment) => {
              const title = resolvePaymentTitle(payment, t)
              const amount = formatMoney(
                { value: payment.amount, currency: payment.currency },
                locale
              )
              return {
                id: payment.paymentId,
                kind: "link" as const,
                href: `/activity/${payment.paymentId}` as Href,
                accessibilityLabel: `${title}, ${amount}`,
                icon: <Icon icon={Receipt} color="muted-foreground" />,
                label: title,
                action: <LinkedAmount amount={amount} />,
              }
            }),
            ...row.refunds.map((refund) => {
              const label = t("activity.transactions.pairing.refund", {
                payment: resolvePaymentTitle(refund, t),
              })
              const amount = formatMoney(
                { value: refund.amount, currency: refund.currency },
                locale
              )
              return {
                id: refund.refundId,
                kind: "link" as const,
                href: {
                  pathname: "/activity/[paymentId]/refunds/[refundId]",
                  params: {
                    paymentId: refund.paymentId,
                    refundId: refund.refundId,
                  },
                } satisfies Href,
                accessibilityLabel: `${label}, ${amount}`,
                icon: <Icon icon={Undo2} color="muted-foreground" />,
                label,
                action: <LinkedAmount amount={amount} />,
              }
            }),
            ...(withdrawal === null || row.withdrawalId === null
              ? []
              : [
                  {
                    id: row.withdrawalId,
                    kind: "link" as const,
                    href: withdrawal,
                    icon: <Icon icon={ArrowUpRight} color="muted-foreground" />,
                    label: t("settings.accountTransactions.linked.withdrawal"),
                  },
                ]),
          ]}
        />
      )}

      <Collapsible>
        <CollapsibleTrigger self="flex-start">
          <XStack items="center" gap={4}>
            <Text
              fontSize={fontSize.xs}
              lineHeight={fontSize.xs}
              fontWeight={fontWeight.medium}
              color="muted-foreground"
            >
              {t("paymentDetail.technical")}
            </Text>
            <CollapsibleChevron size={14} color="muted-foreground" />
          </XStack>
        </CollapsibleTrigger>
        <CollapsibleContent gap={8} pt={8}>
          <DetailRow
            label={t("paymentDetail.transaction.id")}
            value={row.id}
            mono
          />
          {(
            [
              ["paymentDetail.transaction.bankReference", row.bankReference],
              [
                "paymentDetail.transaction.sparkTransferId",
                row.sparkTransferId,
              ],
              [
                "settings.accountTransactions.detail.coopExitRequestId",
                row.coopExitRequestId,
              ],
              [
                "settings.accountTransactions.detail.cashuOperationId",
                row.cashuOperationId,
              ],
              [
                "settings.accountTransactions.detail.cashuQuoteId",
                row.cashuQuoteId,
              ],
              [
                "settings.accountTransactions.detail.internalTransfer",
                row.internalTransferGroupId,
              ],
            ] as const satisfies ReadonlyArray<
              readonly [TranslationKey, string | null]
            >
          ).map(([label, value]) =>
            value === null ? null : (
              <DetailRow key={label} label={t(label)} value={value} mono />
            )
          )}
          {row.sources.map((source) => (
            <SourceRows
              key={source.id}
              source={source.source}
              recordedAt={source.recordedAt}
              deviceName={source.deviceName}
            />
          ))}
        </CollapsibleContent>
      </Collapsible>
    </>
  )
}

function LinkedAmount({ amount }: { readonly amount: string }) {
  return (
    <Text
      fontSize={fontSize.sm}
      lineHeight={fontSize.sm}
      fontWeight={fontWeight.semibold}
      fontVariant={["tabular-nums"]}
    >
      {amount}
    </Text>
  )
}

/** Who recorded the movement and when: the sync job (`auto`) or a person. */
function SourceRows({
  source,
  recordedAt,
  deviceName,
}: {
  readonly source: SyncSource | null
  readonly recordedAt: number | null
  readonly deviceName: string | null
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  return (
    <>
      <Separator />
      {source === null ? null : (
        <DetailRow
          label={t("paymentDetail.transaction.source")}
          value={t(sourceLabelKeys[source])}
        />
      )}
      {recordedAt === null ? null : (
        <DetailRow
          label={t("paymentDetail.transaction.recordedAt")}
          value={formatDateTime(new Date(recordedAt), locale)}
        />
      )}
      {deviceName === null ? null : (
        <DetailRow label={t("withdraw.detail.device")} value={deviceName} />
      )}
    </>
  )
}
